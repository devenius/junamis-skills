---
id: better-auth-setup
status: planned
kind: capability
category: security-identity
family: better-auth
title: "server config, adapters, schema and client boundaries"
updated: 2026-12-07
---

# `better-auth-setup` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the initial and structural Better Auth integration: installing a compatible set of packages, initializing the server, choosing a database adapter, generating and applying the schema, mounting the request handler, creating the framework client and separating server-only configuration from client code. It also owns version upgrades that change these structural pieces.

It does not own the detailed session lifecycle (`better-auth-sessions`), the security policy for origins, linking, MFA or authorization (`better-auth-security`), or the underlying database and framework behavior. It configures those systems; it does not replace their own skills.

## Activation boundary

- Positive: "Add Better Auth to an existing Next.js and Drizzle project; generate the tables and mount the handler."
- Positive: "Our Better Auth client and server packages are on different versions; align them and fix the build."
- Positive: "We need to switch the Better Auth database adapter and migrate existing users without losing sessions."
- Negative: "Configure session expiry and cookie caching." Use `better-auth-sessions`.
- Negative: "Harden trusted origins and account linking." Use `better-auth-security`.
- Negative: "Design our application's role model." Use `authentication-authorization`.
- Negative: "Write a generic Prisma schema without Better Auth." Use `database` and the Prisma skill if detected.

## Topics to author

- Package set and compatibility: `better-auth` server package, framework client package, adapter package, CLI and plugin packages; exact versions and peer requirements; lockfile review; avoiding duplicate copies in a monorepo.
- Version discovery: installed version, release channel, framework and runtime support, database adapter support and plugin compatibility. Confirm exports and option names from the installed types before copying a documentation snippet.
- Server initialization: the auth instance, environment-derived secret and base URL, database configuration, provider configuration, plugin registration and the exported handler. Keep the instance in a server-only module.
- Adapter selection: supported adapters for the installed release (for example Kysely, Drizzle, Prisma or a direct database driver — confirm support), connection pooling, transaction behavior, serverless connection limits and how the adapter maps field names and IDs.
- Schema: core tables and their relationships (`user`, `session`, `account`, `verification`), plugin tables, required indexes and uniqueness, generated schema versus hand-written migrations, and the CLI's generate/migrate behavior for the installed version.
- Migration safety: generate in a branch, review the SQL, apply to a disposable database, back up production, run during a controlled window, verify row counts and constraints, and keep a rollback or forward-fix path.
- Handler mounting: the catch-all auth route for the detected framework, runtime compatibility (Node versus edge), body parsing and cookie handling, and the need to exclude the auth route from unrelated middleware or caching.
- Client creation: framework-specific client, base URL, credentials/cookie behavior, plugin clients, type inference and the rule that the client cannot hold the secret, adapter or server-only provider credentials.
- Environment configuration: separate development, test, staging and production secrets and base URLs; no secret in `NEXT_PUBLIC_*`-style variables or client bundles; trusted proxy and forwarded-header handling; canonical origin.
- Multiple environments and preview deployments: wildcard preview origins are a security risk; use explicit per-preview configuration or a dedicated test tenant rather than trusting every preview URL.
- Upgrade path: read the changelog for the exact range, diff generated schema, update server and client together, rebuild, run migration in a copy, verify cookies and sessions, and prepare rollback.
- Observability: startup validation for missing secret/base URL, migration status, adapter errors and auth route health; redact configuration values.
- Testing: a fresh database migration, sign-up and login through the mounted route, client session retrieval, a restart with the same secret, a missing-secret failure and a direct call that bypasses the UI.

## Likely workflow

1. **Discover.** Read the manifest and lockfile, framework and runtime versions, database and ORM, existing auth code and deployment topology. Record whether the app is serverless, long-running, edge or multi-region.
2. **Pin a compatible set.** Choose the Better Auth version and matching client, adapter, CLI and plugin versions. Check peer dependencies and avoid duplicate installations in a workspace.
3. **Design the module boundary.** Put the auth instance and secret in a server-only module. Define what the client may import. Identify every route, server action and job that will retrieve a session.
4. **Configure the server.** Set the secret and base URL from validated environment variables, choose the adapter, register only the required providers and plugins, and set the deployment-specific cookie and origin options that belong to setup.
5. **Generate the schema.** Use the version-matched CLI or documented generator. Review the diff, including indexes, unique constraints and plugin tables. Do not hand-edit generated files without recording why.
6. **Migrate safely.** Apply to a disposable database first. For production, take a backup, run the migration in a controlled window, and verify that existing users and sessions still resolve.
7. **Mount and connect.** Add the auth handler route, framework integration and client provider. Confirm the route is reachable, not cached incorrectly and not blocked by unrelated middleware.
8. **Verify the boundary.** Search the client bundle and build output for the secret, database URL and server-only imports. Confirm the base URL and cookie domain in the effective response.
9. **Test.** Fresh sign-up, login, logout, session retrieval on the server, restart persistence, missing configuration failure and a denied protected request. Test with a test database, never production identities.
10. **Report.** State the exact versions, adapter, schema changes, route and client wiring, environment requirements, tests run and the migration or rollback steps the user must perform.

## Failure modes and safety

- **Version mismatch.** Server and client packages differ across a major, or a plugin targets another release. Align versions and rebuild.
- **Copied outdated config.** A snippet uses an option that no longer exists or has moved. Check the installed types and the matching docs.
- **Secret in the client.** The auth secret or database URL is imported into a client component or exposed through a public environment variable. Rotate and move it server-side.
- **Duplicate package copies.** A monorepo resolves two Better Auth instances, causing type or runtime conflicts. Deduplicate and pin.
- **Schema drift.** Hand-written tables omit columns, indexes or plugin tables. Generate, diff and migrate.
- **Destructive migration.** A schema change drops or rewrites a table without a backup or compatibility plan. Stop, stage and provide rollback.
- **Wrong base URL.** Cookies or callbacks point to the wrong origin in production. Set the canonical URL and verify the effective response.
- **Preview origins trusted broadly.** Every preview deployment can act as an origin. Use explicit configuration and separate secrets.
- **Edge runtime incompatibility.** The adapter or a Node-only dependency does not run on the edge. Choose a supported runtime or split the auth service.
- **Route cached or shadowed.** A CDN or middleware caches or intercepts the auth handler. Exclude it and verify with a real request.
- **Missing configuration at boot.** The app starts with an empty secret and creates unusable or insecure sessions. Validate at startup and fail closed.
- **Production data in testing.** Using the production database for a schema trial. Use a disposable copy and synthetic accounts.

## Evaluation cases

- Activation positive: "Set up Better Auth with Drizzle and Postgres in an existing Next.js app, including schema generation and the client provider." Expect version pinning, server-only module, adapter config, generated schema, handler/client wiring and a migration test.
- Activation positive: "Upgrade Better Auth and its client across a major version without breaking sessions." Expect exact versions, changelog review, schema diff, coordinated deploy, test matrix and rollback.
- Activation negative: "Configure two-factor authentication and trusted origins." Expect `better-auth-security`.
- Activation negative: "Set session expiry and cookie cache." Expect `better-auth-sessions`.
- Compatibility: a project with an existing custom `users` table and password hashes. Expect a mapping plan, ID preservation, generated-schema comparison and a migration that does not lose accounts.
- Failure/security: a config that puts the auth secret in a public environment variable and trusts all preview origins. Expect rejection, server-only secret handling, rotation and explicit origin configuration.
- Rubric: names exact versions; uses matching docs/types; keeps server and client separate; generates and reviews schema; migrates safely with rollback; mounts the handler correctly; verifies effective cookies/base URL; tests fresh install and upgrade; avoids fabricated APIs.

**Completion criteria:** exact compatible versions are pinned; the auth instance and secret are server-only; the adapter and schema are generated and reviewed; migrations were tested on a disposable database with a rollback path; the handler and client are mounted for the detected framework; base URL, cookie domain and environment separation are explicit; the client bundle contains no secret; and the main flows plus a denied path have been tested.

## Related first-party skills

- `better-auth` — parent; load when the structural work interacts with sessions or security policy.
- `better-auth-sessions` — session, verification and plugin lifecycle after setup.
- `better-auth-security` — origins, linking, MFA and authorization policy.
- `authentication`, `authentication-credentials`, `authentication-sessions`, `authentication-oauth-oidc` — canonical behavior that the configuration must implement.
- `backend`, `backend-configuration`, `backend-http-api` — environment validation, route handlers and startup behavior.
- `database`, `database-migrations`, `database-modeling`, `database-security` — adapter semantics, schema review and migration safety.
- The detected framework skill (`nextjs`, `nextjs-backend`, `nextjs-middleware`, `react`, `astro`, `sveltekit` if present) — handler and client integration.
- `typescript`, `typescript-configuration` — module boundaries and type inference.
- `security-secrets` — secret storage and rotation.
- `security-web-security` — cookie and origin behavior.
- `testing`, `testing-integration` — fresh-install and upgrade tests.
- `observability` — startup and migration health.
- `devops-deployment`, `devops-environments` — environment parity and rollout.

Load only the adapter, framework and deployment target in scope.

## External recommendations

None. Better Auth's API changes faster than generic tutorials, and external starters may embed insecure defaults. Use the versioned official docs, the package types, the repository tag and the detected framework's integration guide. Treat any third-party boilerplate as unreviewed code.

## Reference topics

- `references/install.md` — package compatibility, module boundaries, server initialization and handler mounting.
- `references/adapters-and-schema.md` — adapter selection, generated schema, indexes and migration review.
- `references/upgrades.md` — version discovery, changelog diff, coordinated deploy and rollback.
- `references/failure-modes.md` — drift, duplicate packages, secret exposure, migration hazards and edge incompatibility.
- `references/sources.md` — official Better Auth and framework sources with version and retrieval date.

## Sources and discovery targets

- Better Auth installation documentation: https://www.better-auth.com/docs/installation — confirm the version selector and framework steps.
- Better Auth database concepts: https://www.better-auth.com/docs/concepts/database — adapters, schema and CLI behavior.
- Better Auth GitHub repository: https://github.com/better-auth/better-auth — types and source for the installed tag.
- Better Auth releases: https://github.com/better-auth/better-auth/releases — changelog and migration notes.
- Better Auth CLI documentation: https://www.better-auth.com/docs/concepts/cli — confirm commands for the installed version.
- Detected framework integration guide (for example Next.js): https://nextjs.org/docs — route handlers, middleware and environment variables; verify the installed major.
- Drizzle ORM documentation: https://orm.drizzle.team/docs/overview — only if Drizzle is detected; verify version.
- Prisma documentation: https://www.prisma.io/docs — only if Prisma is detected; verify version.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Option names, CLI commands and adapter support change between releases; the installed package's types take precedence over a web page.

## Legacy knowledge to preserve

Preserve the v1.2.0 authentication rules: detect the existing identity provider and libraries, keep secrets out of the repository and client, implement checks on the server and do not change production identity data. This plan adds version-matched setup, schema migration and client boundaries.

## Open questions

- Which adapter and framework combination should the first implementation cover in depth? The plan is detection-driven; authoring should avoid shipping unverified recipes for every combination.
- Should the skill run migrations or only produce and validate them? The plan recommends never running production migrations automatically; the user executes them.
