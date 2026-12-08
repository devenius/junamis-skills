---
name: better-auth-setup
description: "Install and wire Better Auth: pin a compatible server, client, adapter and plugin set, create the server-only auth instance, choose and configure the database adapter, generate and safely migrate the auth schema, mount the framework handler, create the typed client, and verify the first end-to-end flow. Use for a new integration, an adapter change, a package-version alignment, or a structural upgrade."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: better-auth
  category: security-identity
  kind: capability
---

# Better Auth setup

Setup is the structural half of a Better Auth integration: the packages, the database adapter, the generated schema, the mounted handler and the client. Most production auth incidents attributed to "Better Auth" are really setup defects — a client built against another release, a plugin table that was never migrated, a handler behind middleware that rewrites it, or a secret injected in one environment and missing in another. This capability makes the structure explicit and verifiable before session or security policy is tuned.

Version anchor for authoring: Better Auth stable **1.7.30** (2026-12-07); 1.8.0 was at **beta.13**. The server package, official `@better-auth/*` packages, adapters, plugins and CLI do not all version together. Discover the resolved set first.

## Purpose and activation

Activate when the task is to:

- install Better Auth into an existing or new application;
- align server, client, adapter and plugin versions after a failed build or upgrade;
- initialise the server instance and keep the secret and adapter server-only;
- select the built-in Kysely adapter or a Drizzle, Prisma or MongoDB adapter;
- generate the auth schema, review the diff and migrate it safely;
- mount the request handler for the detected framework and runtime;
- create the framework client and connect it to the server;
- switch adapters or databases while preserving users and sessions;
- verify a fresh install before handing it to feature work.

Outcome: a pinned package set, a server/client module boundary, a reviewed schema migration, a reachable handler, a typed client, environment requirements and a first-flow test result.

## When not to use

- **Session lifetime, cookie cache, verification mail, password reset or revocation.** Use `better-auth-sessions`.
- **Trusted origins, CSRF, account linking, MFA or plugin authorization policy.** Use `better-auth-security`.
- **Password hashing, reset-token or passkey mechanics.** Use `authentication-credentials`.
- **Generic ORM modelling, migration tooling or query tuning.** Use `database`, `database-migrations` and the detected ORM or engine skill.
- **Hosted identity provider selection or user migration from another provider.** Use `identity-providers` and `identity-providers-migration`.
- **Application roles, tenancy and object authorization.** Use `authentication-authorization`.
- **Running the production migration or rotating the live secret.** The user executes those with a backup, a window and a rollback.
- **A UI-only change to a login form.** No structural auth change is involved.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Runtime | Node, Bun, Deno, Cloudflare Workers or another edge runtime; serverless versus long-running; engine floor in `package.json`. |
| Framework | Next.js (App or Pages Router), SvelteKit, Astro, Hono, Express, Fastify, TanStack Start, Expo; installed major and routing conventions. |
| Database | Engine and version, schema/namespace, connection string source, pooling, replicas and transaction support. |
| ORM | Drizzle, Prisma, Kysely or none; installed major; who owns migrations today. |
| Packages | Resolved `better-auth`, client entry point, `@better-auth/core`, adapter and plugin versions; duplicate copies in the workspace. |
| Existing auth | Custom user/session tables, legacy hashes, provider accounts, session cookies already in the wild. |
| Environments | Development, test, staging, production and preview; canonical URLs; secret injection path. |
| Deployment | Where the handler runs, what proxies or CDNs sit in front, whether the auth path is cached or rewritten. |
| Constraints | Data residency, connection limits, cold starts, migration window, rollback capability. |
| Tests | Disposable database, synthetic accounts and an origin where cookies can be inspected. |

If an existing custom `user` table is present, record column names, ID type, unique constraints and password hash format before generating anything. That mapping decides whether the migration preserves accounts.

## Workflow

1. **Pin a compatible set.** Choose one `better-auth` release line and match the client entry point, core, adapter and plugins. Review peer dependencies and deduplicate in a monorepo. Do not upgrade only the server package.
2. **Design the module boundary.** Plan a server-only `auth.ts` that owns the instance, secret and adapter. Plan a separate client module that imports only client entry points and public configuration. List every server entry point that will read a session later.
3. **Install and configure.** Add the packages, set `BETTER_AUTH_SECRET` (at least 32 high-entropy characters) and `BETTER_AUTH_URL` from validated environment variables, then call `betterAuth({...})` with the adapter and only the required providers.
4. **Choose the adapter.** Use the table below. Confirm the adapter supports the database version and runtime, and decide who runs migrations: the Better Auth CLI for built-in Kysely, or the ORM's migration tool for Drizzle and Prisma.
5. **Generate the schema.** Run `npx auth@latest generate` with the version-matched CLI. Review core tables, plugin tables, unique constraints, indexes and column types. Do not accept an unexplained drop or type change.
6. **Migrate a disposable database.** Apply the generated change to a copy first. Verify tables exist, constraints hold, and an existing user plus session row still resolve. Production migration is handed to the user with a backup and rollback.
7. **Mount the handler.** Add the catch-all route at `basePath` using the framework helper. Exclude the auth path from caching, unrelated body parsing, rewrites and redirect middleware.
8. **Create the client.** Instantiate the framework client with the correct base URL and matching client plugins. Keep server components, server actions and route handlers reading the session through the server API, not through browser state.
9. **Validate configuration at boot.** Fail fast on a missing secret, base URL or database URL. Do not let the process start with an empty or development fallback secret in production.
10. **Verify the boundary and the first flow.** Search the client bundle for the secret and database URL; then run sign-up, verification, login, server-side session retrieval, restart persistence, logout and one denied request on a test database.
11. **Record and hand over.** Write the versions, adapter, schema diff, routes, environment variables, migration command, rollback and the checks actually run.

### Adapter selection

| Adapter | Use when | Schema owner | Main constraint |
|---|---|---|---|
| Built-in Kysely | New project or direct SQL control | `auth generate` / `auth migrate` | `migrate` is the only path that applies schema directly. |
| Drizzle | The project already uses Drizzle and Drizzle Kit | Drizzle Kit | Provider string and relation definitions must match the database. |
| Prisma | The project already uses Prisma Migrate | Prisma Migrate | Prisma major and driver-adapter changes affect the client and relations. |
| MongoDB | The data model is already document-oriented | Adapter/index setup | No relational joins; transaction support depends on deployment. |
| Community adapter | The database is unsupported above | The adapter's own tooling | Maintenance and version compatibility need review. |

### Framework mounting

| Framework | Route | Export |
|---|---|---|
| Next.js App Router | `app/api/auth/[...all]/route.ts` | `toNextJsHandler(auth)` as `GET` and `POST` |
| Next.js Pages Router | `pages/api/auth/[...all].ts` | `toNodeHandler(auth.handler)` with body parsing disabled |
| Hono | `app.on(["POST","GET"], "/api/auth/*", ...)` | `auth.handler(c.req.raw)` |
| Express 5 | `app.all('/api/auth/{*any}', toNodeHandler(auth))` | Body parsing mounted after the handler |
| SvelteKit | `hooks.server.ts` | `svelteKitHandler({ event, resolve, auth, building })` |
| Astro | `pages/api/auth/[...all].ts` | `GET` and `POST` returning `auth.handler(ctx.request)` |
| Generic Fetch | Catch-all route | `auth.handler(request)` |

SvelteKit and Astro are planned in this catalog; follow the installed framework major when present.

### Environment separation

| Variable | Development | Staging | Production |
|---|---|---|---|
| `BETTER_AUTH_SECRET` | Local value, never committed | Separate value | Separate value from the secret manager |
| `BETTER_AUTH_URL` | `http://localhost:3000` | Staging HTTPS origin | Canonical production HTTPS origin |
| Database | Local or container | Isolated copy | Least-privilege role, backed up |
| Provider credentials | Test app | Test or staging app | Production app, exact callbacks |
| Trusted origins | Localhost only | Staging hosts | Exact production hosts, no localhost |

Never place the secret, database URL or provider client secret in a public variable. Preview deployments get their own secret and database, or no auth at all.

## Correctness, security and operations

**Correctness.** The client base URL, the server `baseURL`/`basePath` and the provider callback registration must agree exactly. The generated schema must include every loaded plugin's tables. A green build does not prove the route is reachable or that cookies are set on the deployed origin.

**Security.** The adapter, secret and provider secrets stay server-side. Exact trusted origins per environment; no shared preview wildcard. Do not disable CSRF or origin checks to make a route work. Verify the effective `Set-Cookie` through the real proxy. Migration credentials are separate from runtime credentials and are not shipped to the application.

**Performance.** Connection pooling is the main setup-time risk: serverless instances multiplied by pool size exhaust the database. Choose a pooler or HTTP driver and a bounded pool; keep the auth handler free of long transactions. Bundle size matters on edge runtimes — `better-auth/minimal` with an adapter reduces it where supported.

**Operations.** Migrations run outside request handlers, with a backup and a rollback or forward-fix. Add startup validation and an auth-route health check. Alert on adapter errors, schema-validation failures and auth-route 5xx. Keep the previous artifact deployable until the new schema and client are proven.

**Version-dependent advice.** CLI flags, adapter factories, framework helpers and generated schema change between releases. Verify against the installed package and the changelog, not a tutorial.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Version mismatch | Build errors, missing plugin methods, session incompatibility | Pin one line, rebuild the client, redeploy both sides together. |
| Duplicate package copy | Hooks or schema checks behave inconsistently | Deduplicate and pin; inspect the resolved tree. |
| Copied outdated config | Option ignored or rejected | Check installed types and the matching docs; remove or rename. |
| Secret in the client | Secret or database URL in a public variable or bundle | Treat as disclosed, rotate, move server-side, purge build artifacts. |
| Secret missing at boot | Production startup error, or a development fallback in use | Require the variable, fail fast, never ship the fallback. |
| Schema drift | Runtime schema check fails; plugin writes reject columns | Generate, diff and migrate for the installed plugin set. |
| Destructive migration | Drop or rewrite noticed after apply | Stop, restore backup, stage a reviewed forward fix. |
| Wrong base URL | Cookies on the wrong host; callbacks fail | Set the canonical URL; verify `Set-Cookie` and provider registration. |
| Handler shadowed | Auth path returns HTML, redirect or 404 | Exclude it from middleware, rewrites and static export; test a real request. |
| Body parser conflict | Empty body or hanging auth request | Mount parsing after the handler; disable it on the route. |
| Edge incompatibility | Runtime error despite a passing build | Change adapter, runtime or split the auth service. |
| Connection exhaustion | Intermittent failures under load or cold start | Pooler or HTTP driver; cap pool size; time out. |
| Preview origin trusted | Any preview can drive authenticated requests | Separate secrets and data, or explicit per-preview configuration. |
| Production data in a trial | Schema change tested against real users | Use a disposable copy and synthetic accounts. |

## Verification and completion criteria

- **Package record:** resolved server, client, core, adapter, CLI and plugin versions, with the command used.
- **Schema:** generated diff reviewed; core and plugin tables, unique constraints and indexes present; migration applied to a disposable database.
- **Handler:** a real request to the auth base path reaches the handler, is not cached, and returns an auth response rather than HTML.
- **Client:** framework client resolves the same release; no secret or database URL in the client bundle.
- **Configuration:** startup fails on a missing secret or base URL; environment values are separate and recorded.
- **Flow:** sign-up, verification (or the documented default), login, server-side session retrieval, a restart with the same secret, logout and one denied request pass on a test database.
- **Rollback:** migration and deploy rollback or forward-fix written down; the user is the executor.
- **Report:** unverified items and environment gaps stated explicitly, never claimed as tested.

Complete when the versions are pinned and consistent, the server/client boundary holds, the adapter and schema are generated and reviewed, the handler and client are mounted and observed working, environment separation is explicit, and the first flow plus a denied path were tested on a non-production database.

## Related first-party skills

- `better-auth` — parent; load when structural work interacts with sessions, security or plugin selection.
- `better-auth-sessions` — session cookies, expiry, cache, verification and revocation after setup.
- `better-auth-security` — origins, linking, MFA and plugin authorization policy.
- `authentication`, `authentication-credentials`, `authentication-sessions`, `authentication-oauth-oidc` — canonical behaviour the configuration must implement.
- `backend`, `backend-configuration`, `backend-http-api` — startup validation, route handlers and environment layering.
- `database`, `database-migrations`, `database-modeling`, `database-security`, `database-transactions` — schema review, migration safety, least privilege and transactional writes.
- `drizzle`, `prisma`, `postgresql`; `mysql`, `sqlite`, `mongodb` (planned) — the detected ORM and engine.
- `nextjs`, `nextjs-backend`, `nextjs-middleware`, `nextjs-authentication`, `react` — handler and client integration.
- `typescript`, `typescript-configuration` — server/client module boundaries and type inference.
- `monorepo`, `monorepo-workspaces` — one resolved package copy across workspaces.
- `security-secrets` — secret storage, injection and rotation.
- `security-web-security` — cookie, CSRF and redirect behaviour around the mounted route.
- `testing`, `testing-integration` — fresh-install and upgrade tests.
- `observability`, `observability-logging` — startup, migration and auth-route health.
- `devops-deployment`, `devops-environments` — environment parity and rollout.
- `email` (planned) — verification and reset delivery; `astro` (planned), `sveltekit` (planned) — framework mounting when detected.

## External recommendations

None. Better Auth's API and generated schema change faster than generic tutorials and starter templates, and external boilerplate may embed insecure defaults. Use the versioned official documentation, the installed package's types, the repository tag and the detected framework's integration guide. Treat any third-party starter or plugin as unreviewed code.

## Sources

- Better Auth, *Installation* — packages, environment variables, instance, database, schema CLI, handler and client, https://www.better-auth.com/docs/installation — accessed 2026-12-08.
- Better Auth, *Database* — adapter list, CLI generate/migrate, schema validation and secondary storage, https://www.better-auth.com/docs/concepts/database — accessed 2026-12-08.
- Better Auth, *CLI* — `generate`, `migrate`, `check schema`, `info` and options, https://www.better-auth.com/docs/concepts/cli — accessed 2026-12-08.
- Better Auth, *Options reference* — `baseURL`, `basePath`, `secret`, `database`, `advanced`, https://www.better-auth.com/docs/reference/options — accessed 2026-12-08.
- Better Auth, *Releases* — v1.7.30 stable and v1.8.0-beta.13 pre-release, both 2026-12-07, https://github.com/better-auth/better-auth/releases — accessed 2026-12-08.
- Better Auth, *Repository* — adapter and framework source for the installed tag, https://github.com/better-auth/better-auth — accessed 2026-12-08.

Version note: the anchors describe the ecosystem on 2026-12-08. Confirm the project's resolved versions and read the matching changelog before using an option, CLI flag or generated table.

## Reference map

| File | Load when |
|---|---|
| [Install](references/install.md) | Installing packages, creating the server instance, mounting the handler and creating the client. |
| [Adapters and schema](references/adapters-and-schema.md) | Choosing an adapter, generating schema, reviewing indexes and migrating safely. |
| [Upgrades](references/upgrades.md) | Aligning versions, reading the changelog and deploying a structural upgrade with rollback. |
| [Failure modes](references/failure-modes.md) | Diagnosing duplicate packages, schema drift, secret exposure, route conflicts and edge incompatibility. |
| [Sources](references/sources.md) | Checking a Better Auth or framework claim against a version and date. |
