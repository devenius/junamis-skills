---
name: better-auth
description: "Integrate Better Auth with the APIs, adapters, plugins and runtime that the installed release actually ships: discover the package and plugin versions, choose a database adapter and runtime, generate and migrate the schema, mount the handler, create the framework client, and route the work to setup, sessions or security. Use when adding Better Auth, reviewing an existing integration, or upgrading across a release boundary."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: better-auth
  category: security-identity
  kind: framework
---

# Better Auth

Better Auth is a TypeScript authentication library that owns the user, account, session and verification tables, exposes an HTTP handler at a base path, and ships a typed client plus opt-in plugins. The integration risk is almost never the happy-path login: it is a version mismatch between server, client and plugin packages, a schema that was hand-edited instead of generated, a handler mounted where middleware or a CDN rewrites it, or a plugin that changes authorization semantics while the application still trusts a stale session. This skill establishes the version-matched integration path and routes the depth to the right capability.

Version anchor: Better Auth stable **1.7.30** (released 2026-12-07); 1.8.0 was at **beta.13** on the same date. The `better-auth` package, official `@better-auth/*` packages, adapters and plugins do not all share one version. Discover what is installed before naming an export, option or default.

## Purpose and activation

Activate when the task is to:

- add Better Auth to an application, or review an integration that already exists;
- identify the installed `better-auth`, adapter, client and plugin versions before changing configuration;
- choose between the built-in Kysely adapter and a Drizzle, Prisma or MongoDB adapter;
- generate, review or migrate the auth schema and its indexes;
- mount the request handler and create the client for the detected framework and runtime;
- decide which of `better-auth-setup`, `better-auth-sessions` and `better-auth-security` owns the work;
- plan a version upgrade that can change config keys, schema, cookie format or plugin behaviour;
- explain why a Better Auth flow fails across environments, runtimes or deployment topologies.

Outcome: a recorded version set, a server/client boundary, a named adapter and schema change, a mounted handler and client, an explicit plugin list with its security consequences, and a test and rollout plan.

## When not to use

- **Password hashing, reset-token policy, TOTP or passkey credential mechanics.** Use `authentication-credentials`; Better Auth's plugins are the integration layer, not the theory.
- **Session model, cookie expiry, cache staleness or revocation design.** Use `better-auth-sessions`, with `authentication-sessions` for protocol-neutral theory.
- **Trusted origins, CSRF posture, account linking, MFA policy or plugin authorization.** Use `better-auth-security`.
- **OAuth/OIDC message validation on the relying-party side.** Use `authentication-oauth-oidc`; this family configures providers but does not re-teach the protocol.
- **Application roles, tenant policy or object-level checks.** Use `authentication-authorization`; installing an organization or admin plugin does not secure application resources.
- **A managed provider such as Clerk, Auth0, Firebase or Supabase Auth.** Use `identity-providers`; use `identity-providers-migration` to move users between providers.
- **Generic database design, migration tooling or query tuning.** Use `database`, `database-migrations` and the detected engine or ORM skill.
- **Secret storage, rotation and leak response.** Use `security-secrets`; this family names the auth secret, not the vault.
- **Running a production migration, rotating a live secret or changing provider configuration.** The user performs those with a backup and a rollback path.

## Project discovery

Record evidence before choosing an adapter or copying a snippet. Read the manifest and lockfile, not a tutorial.

| Area | Evidence to collect |
|---|---|
| Server package | Installed `better-auth` version, release channel, exact resolved copy, and whether the import is `better-auth` or `better-auth/minimal`. |
| Client package | Client entry point in use (`better-auth/client`, `/react`, `/vue`, `/svelte`, `/solid`), its version, and whether it resolves to the same release as the server. |
| Adapter | Built-in Kysely with `pg`, `mysql2` or `better-sqlite3`; `drizzleAdapter`, `prismaAdapter`, `mongodbAdapter`; or a community adapter. Record the adapter package and ORM/driver version. |
| Plugins | Each server plugin, its package and version, and the matching client plugin. Check whether the plugin adds schema, endpoints, cookies or session fields. |
| Runtime | Node, Bun, Deno, Cloudflare Workers or another edge runtime; serverless versus long-running; cold-start and connection limits; whether the adapter works there. |
| Framework | Next.js App or Pages Router, SvelteKit, Nuxt, Astro, Hono, Express, Fastify, TanStack Start, Expo; the installed major and its route/cookie conventions. |
| Database | Engine and version, schema or namespace, connection pooling, read replicas, transaction support, and the least-privilege role. |
| Configuration | `baseURL`/`BETTER_AUTH_URL`, `basePath`, `secret`/`BETTER_AUTH_SECRET`, `trustedOrigins`, cookie prefix and domain, rate-limit storage. |
| Deployment topology | Canonical origin, proxies and CDNs, forwarded headers, preview deployments, multi-region replicas and where migrations run. |
| Existing auth | Custom user tables, legacy password hashes, current provider IDs, session format and any code that already reads a session. |
| Verification | Test database, synthetic accounts, ability to inspect `Set-Cookie`, and whether a staging origin exists. |

If the installed version or resolved package set cannot be established, report the gap. Do not present a snippet from the current documentation site as compatible with an unknown install.

## Workflow

1. **Pin the version set.** Read the lockfile for `better-auth`, the client entry point, the adapter and every plugin. Compare the installed version to the documentation version selector, the changelog and migration notes. Do not mix a server and client across a major boundary, and deduplicate duplicate copies in a monorepo.
2. **Choose the runtime and adapter.** Use the tables below. Confirm the adapter actually supports the runtime and database version, and that its connection model fits serverless or long-running deployment.
3. **Write the boundary.** Put `betterAuth({...})` and the secret in a server-only module. Decide which values the client may import. The client holds a base URL and plugin clients, never the secret, the adapter or provider client secrets.
4. **Configure the server minimally.** Set `baseURL`, `basePath` and the secret from validated environment variables; add only the providers and plugins the product needs; set the trusted origins and cookie options that belong to the deployment. Leave the detailed session policy to `better-auth-sessions`.
5. **Generate the schema.** Use the version-matched CLI: `npx auth@latest generate` for ORM schema or SQL, and `npx auth@latest migrate` only for the built-in Kysely adapter. Review core tables, plugin tables, unique constraints and indexes. Do not hand-write a divergent schema without a migration plan.
6. **Migrate in a copy first.** Diff the generated change, apply it to a disposable database, verify existing users and sessions resolve, then hand the production migration to the user with a backup and rollback path.
7. **Mount the handler.** Add the catch-all route at the configured base path with the framework helper, and keep body parsing, caching and unrelated middleware from intercepting it. Verify with a real request, not only a TypeScript build.
8. **Create the client.** Instantiate the framework client with the correct base URL and plugin clients. Keep server-side session retrieval separate from browser state; a client-side `useSession` result is not an authorization decision.
9. **Select plugins and security settings deliberately.** For each plugin, record the tables, endpoints, cookies and session fields it adds, and whether it changes who can sign in or act. Escalate any authorization or account-linking change to `better-auth-security`.
10. **Verify and report.** Test sign-up, verification, login, logout, session retrieval on the server, a direct API call that bypasses the UI and a denied path. Record versions, adapter, schema diff, mounted routes, plugin list, tests run and anything that could not be verified.

### Version and runtime selection

| Constraint | Direction | Verify before use |
|---|---|---|
| New project, current Node LTS, no legacy constraint | Stable `better-auth` 1.7.x line with matching official packages | Installed version, peer requirements, changelog for the exact patch. |
| Project already on 1.8 beta | Stay on one beta line and upgrade server, client and plugins together | Beta release notes; schema additions named as "action required". |
| Edge or serverless runtime | Built-in adapter over an HTTP-capable driver, or the ORM adapter supported on that runtime | The adapter's documented runtime support; Node-only dependency in the import graph. |
| Large existing Drizzle or Prisma schema | `drizzleAdapter` or `prismaAdapter`, schema generated into the ORM | Adapter version compatibility, relation names, migration ownership. |
| MongoDB | `mongodbAdapter(client.db(), { client })` | Transactions and index creation behaviour for the deployment. |
| Smallest server bundle | `better-auth/minimal` import with an adapter | That the installed release exports it and that no plugin needs the full entry point. |

### Handler mounting by framework

| Framework | Mount | Notes |
|---|---|---|
| Next.js App Router | `toNextJsHandler(auth)` exported as `GET` and `POST` from `app/api/auth/[...all]/route.ts` | Keep the route dynamic; do not cache it. |
| Next.js Pages Router | `toNodeHandler(auth.handler)` with body parsing disabled | `export const config = { api: { bodyParser: false } }`. |
| Hono / Cloudflare Workers | `auth.handler(c.req.raw)` or `auth.handler(request)` on the auth path | Confirm the adapter works on the runtime and secrets come from bindings. |
| Express 5 | `app.all('/api/auth/{*any}', toNodeHandler(auth))` | Mount body parsing after the handler; the v5 wildcard syntax changed. |
| SvelteKit | `svelteKitHandler({ event, resolve, auth, building })` in `hooks.server.ts` | SvelteKit is planned in this catalog; follow the installed framework major. |
| Astro | Export `GET` and `POST` that return `auth.handler(ctx.request)` | Astro is planned in this catalog; verify the adapter for the rendering mode. |
| Generic Fetch API | `auth.handler(request)` on the base path | The handler accepts standard `Request` and returns `Response`. |

### Plugin selection and routing

| Need | Plugin or path | Owner and caution |
|---|---|---|
| Email/password, social providers, magic link, email OTP | Core config or `emailOTP`/`magicLink` plugins | Setup configures; credential policy stays in `authentication-credentials`. |
| Second factor | `twoFactor()` plus the client plugin | `better-auth-security` owns enforcement policy; adds user fields and a `twoFactor` table. |
| Organizations, roles, invitations | `organization()` plus the client plugin | Adds membership tables and active-organization session state; application authorization is still explicit. |
| Admin operations and impersonation | `admin()` plus the client plugin | Impersonation adds a session marker; audit and authorization are application concerns. |
| Passkeys | Passkey plugin | Version and runtime requirements change; credential mechanics belong to `authentication-credentials`. |
| Machine API keys | `apiKey()` plugin | Scope and rotation policy belong to `authentication-service-auth`. |
| JWT for external verifiers | `jwt()` plugin | Key management and audience validation cross into `security-secrets` and `authentication-oauth-oidc`. |
| Multiple accounts in one browser | `multiSession()` plus the client plugin | Session semantics belong to `better-auth-sessions`. |
| Custom session payload | `customSession()` plugin | Cached session data may omit custom fields; verify against the installed release. |

Routing rule: start with `better-auth-setup` for anything structural, add `better-auth-sessions` when the login lifecycle, cookies or revocation are in scope, and add `better-auth-security` for any change to who can sign in, link, elevate or call an API. Do not load all three by default.

### Child selection

| Child | Select when | Do not select when |
|---|---|---|
| `better-auth-setup` | Installing, aligning versions, choosing an adapter, generating or migrating schema, mounting the handler or client, switching databases. | The install is stable and the question is session behaviour or access policy. |
| `better-auth-sessions` | Lifetime, freshness, cookie cache, secondary storage, verification, reset, revocation, device lists or plugin session effects. | The failure is schema generation, package resolution or client mounting. |
| `better-auth-security` | Trusted origins, CSRF posture, account linking, MFA/passkey policy, admin or organization authorization, API-key scopes, secret handling for the auth instance. | The task is mechanical installation or a session-expiry tweak. |

## Correctness, security, performance and operations

**Correctness.** The handler path, `baseURL` and `basePath` must agree across server config, client and provider callback registration. The generated schema must match the plugins that are actually loaded. A build that type-checks is not proof that the route is reachable or that cookies are set on the deployed origin.

**Security.** Keep the secret and adapter server-only; a public environment prefix is a disclosure boundary. Set exact trusted origins per environment and never a shared wildcard for previews. Secure cookies are a production default, but verify the effective `Set-Cookie` behind the real proxy. Validate redirect and callback URLs your own routes accept, because a direct `auth.api` call does not run the handler's CSRF and origin checks. Do not disable `disableCSRFCheck` or `disableOriginCheck` to fix an integration bug.

**Performance.** Session lookup, password hashing and adapter round trips are the cost centres. Cookie caching trades database reads for a bounded revocation delay; secondary storage trades durability for latency. Choose from measured load and record the staleness window rather than enabling a cache because a page was slow.

**Operations.** Migrations are production changes: run them outside request handlers, with a backup and a rollback or forward-fix. Alert on auth-route error rate, adapter failures, rate-limit hits and schema-validation errors. Serverless cold starts and connection limits can turn a working local setup into a production outage.

**Version-dependent advice.** Option names, defaults, plugin packages and cookie formats change between releases. The installed package's types and the changelog outrank a documentation page, a blog post or an AI-generated snippet.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Version drift | A copied option or export does not exist, or behaves differently | Read the installed types and the changelog for the exact range; align packages. |
| Mixed client and server | Type errors, missing plugin methods, cookie/session mismatch | Pin one release line, deduplicate, rebuild the client. |
| Schema divergence | Plugin queries fail, or columns and indexes are missing | Regenerate, diff, migrate through the ORM; never patch production tables ad hoc. |
| Secret in the client | Auth secret or database URL in a bundle or public variable | Treat as disclosed, rotate, move server-side, purge artifacts. |
| Wrong base URL | Cookies set on the wrong origin; callbacks fail | Set the canonical URL, verify `Set-Cookie` on the deployed host. |
| Handler shadowed or cached | Auth requests return HTML, 404 or a stale response | Exclude the auth path from middleware, rewrites and caching; test with a real request. |
| Runtime incompatibility | Adapter or Node-only dependency fails on the edge | Move the auth service to a supported runtime or change adapter. |
| Plugin schema not migrated | Runtime schema check fails, or writes reject unknown columns | Run generate/migrate for the installed plugin set. |
| Trusted origins too broad | Any preview or parent domain can drive authenticated requests | List exact origins; separate preview secrets and data. |
| Authorization assumed from a plugin | A role or organization exists but resources are unprotected | Add explicit server-side checks and denied tests; route to `better-auth-security`. |
| Unverified snippet | A tutorial targets another major | Mark it unverified until checked against the installed package. |

## Verification and completion criteria

- **Version record:** installed `better-auth`, client, adapter and plugin versions are written down, with the documentation or changelog used for each.
- **Schema:** generated output is reviewed for core and plugin tables, unique constraints and indexes; the migration was applied to a disposable database.
- **Handler:** a real request to the auth base path reaches `auth.handler`, is not cached, and sets the expected cookies on the deployed origin.
- **Client:** the framework client resolves the same server release; the client bundle contains no secret or database URL.
- **Boundary:** every protected server entry point retrieves and validates the session itself; a direct API call that bypasses the UI is denied without one.
- **Security settings:** exact trusted origins, secure cookies and rate limiting are configured for each environment; CSRF and origin checks are not disabled.
- **Flow test:** sign-up, verification, login, logout, one provider callback and one denied path pass on a test database with synthetic accounts.
- **Rollout:** migration, deploy order, monitoring and rollback are written down; the user, not the agent, executes production changes.

Complete when the version set is recorded and consistent, the adapter and schema are generated and reviewed, the handler and client are mounted and observed working, the server/client boundary holds, plugin side effects are listed, and the tests above were actually run. State explicitly which checks were not run.

## Related first-party skills

- Children: `better-auth-setup` (install, adapter, schema, handler, client), `better-auth-sessions` (cookies, cache, expiry, revocation), `better-auth-security` (origins, linking, MFA, plugin authorization). Select by task, never all at once.
- `authentication` — identity model and lifecycle; load when the task spans mechanisms.
- `authentication-credentials`, `authentication-sessions`, `authentication-oauth-oidc`, `authentication-authorization`, `authentication-service-auth` — canonical depth that Better Auth configures but does not replace.
- `backend`, `backend-configuration`, `backend-http-api`, `backend-validation` — route handlers, startup validation and enforcement.
- `database`, `database-migrations`, `database-modeling`, `database-security`, `database-transactions` — adapter semantics, schema review, least privilege and transactional writes.
- `drizzle`, `prisma`, `postgresql`; `mysql`, `sqlite`, `mongodb` (planned) — the detected ORM and engine.
- `nextjs`, `nextjs-backend`, `nextjs-middleware`, `nextjs-authentication`, `react` — mounting, middleware and client integration.
- `typescript`, `typescript-configuration` — module boundaries and type inference.
- `security`, `security-secrets`, `security-web-security`, `security-privacy` — threat framing, secret lifecycle, cookie/CSRF depth and user data.
- `testing`, `testing-integration`, `testing-end-to-end` — flow and denial tests.
- `observability`, `observability-logging` — auth events and redaction.
- `api-design` — auth route contracts and error semantics.
- `identity-providers`, `identity-providers-integration`, `identity-providers-migration` — hosted-provider selection, SDK integration and migration.
- `email` (planned) — delivery for verification and reset mail; `astro` (planned), `sveltekit` (planned) — framework integration when detected.

## External recommendations

None. Better Auth changes quickly, and external starters, tutorials and plugins frequently target a different major or embed insecure defaults. Use the official versioned documentation, the installed package's types and changelog, and the detected framework's integration guide. Any third-party plugin or boilerplate is an unreviewed dependency, not a recommendation.

## Sources

- Better Auth, *Installation* (documentation site, current at retrieval; version selector applies), https://www.better-auth.com/docs/installation — accessed 2026-12-08.
- Better Auth, *Options reference* (`baseURL`, `secret`, `secrets`, `trustedOrigins`, `advanced`), https://www.better-auth.com/docs/reference/options — accessed 2026-12-08.
- Better Auth, *Database* (adapters, CLI, core schema, secondary storage), https://www.better-auth.com/docs/concepts/database — accessed 2026-12-08.
- Better Auth, *CLI* (`generate`, `migrate`, `check schema`, `info`, `upgrade`), https://www.better-auth.com/docs/concepts/cli — accessed 2026-12-08.
- Better Auth, *Plugins* (server/client plugin model, schema and hooks), https://www.better-auth.com/docs/concepts/plugins — accessed 2026-12-08.
- Better Auth, *Security reference* (secret rotation, CSRF, cookies, trusted origins), https://www.better-auth.com/docs/reference/security — accessed 2026-12-08.
- Better Auth, *Releases* — v1.7.30 released 2026-12-07 (latest stable) and v1.8.0-beta.13 released 2026-12-07 (pre-release), https://github.com/better-auth/better-auth/releases — accessed 2026-12-08.
- Better Auth, *Repository* — installed-tag source and types, https://github.com/better-auth/better-auth — accessed 2026-12-08.

Version note: the anchors above describe the ecosystem on 2026-12-08 and are not a claim about the project's installed packages. Confirm the resolved version and read the matching changelog before using an API.

## Reference map

| File | Load when |
|---|---|
| [Versioning](references/versioning.md) | Discovering the installed set, reading the changelog and planning a coordinated upgrade. |
| [Configuration](references/configuration.md) | Choosing an adapter and runtime, generating schema, mounting the handler and creating the client. |
| [Security baseline](references/security-baseline.md) | Setting secrets, origins, cookies, rate limits and plugin guardrails for a new integration. |
| [Failure modes](references/failure-modes.md) | Diagnosing version drift, schema divergence, secret exposure, origin mistakes and migration lockout. |
| [Sources](references/sources.md) | Checking which Better Auth page or release supports a claim and recording the review date. |
