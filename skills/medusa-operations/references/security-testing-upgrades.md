# Security, testing and upgrades

## When to load this reference

Load when hardening a Medusa deployment, writing integration tests, measuring performance, managing plugins, or planning an upgrade and rollback.

## Security hardening checklist

- **Secrets**: strong `JWT_SECRET` and `COOKIE_SECRET` from a secret manager; the app throws in production when they are missing. Rotate on exposure.
- **CORS**: exact `STORE_CORS`, `ADMIN_CORS`, `AUTH_CORS` origins. A permissive regex lets any matching site call the API with a user's credentials.
- **Transport**: TLS everywhere, including database and Redis (`rediss://`).
- **Admin exposure**: keep the admin on the server instance only; set `DISABLE_MEDUSA_ADMIN=true` on workers. Restrict who can reach `/app` if it is not public.
- **Auth providers**: `http.authMethodsPerActor` and `requireActorAssociation`. Never let public social providers authenticate the `user` actor; anyone with such an account could become an admin.
- **Authorization**: RBAC (shipped in v2.22.3) plus route-level checks. Admin UI guards are display-only.
- **Query surface**: `http.restrictedFields.store` for sensitive fields; `http.storeRelationsLimit` (default 3) to bound relation expansion.
- **Headers**: default `nosniff`, `SAMEORIGIN`, `frame-ancestors 'self'` since v2.22.7; adjust when embedding legitimately.
- **Rate limiting and WAF**: put them at the proxy or API gateway; Medusa is not a rate limiter.
- **Database**: least-privilege app role, separate migration role, no public network access.
- **Dependencies**: `npm audit` and a lockfile review; Medusa patches security issues in minor releases (for example signed S3 upload sizes in 2.23.1 and constant-time login refusal in 2.23.2).
- **Logging**: do not log tokens, cookies, publishable/secret keys or full request bodies with personal data.

## Testing strategy

| Level | Tool | Scope |
|---|---|---|
| Unit | Jest | Pure functions, small helpers |
| Module integration | `@medusajs/test-utils` + `TEST_TYPE=integration:modules` | Module services against a real database |
| HTTP integration | `TEST_TYPE=integration:http` | API routes and workflows through `medusaIntegrationTestRunner` |
| Storefront/admin | The frontend's own tools | UI behaviour; not covered by Medusa's backend test framework |
| Upgrade smoke | Manual or E2E | Admin login, storefront browse/cart/checkout, custom routes and jobs after an upgrade |

Setup (summary):

```bash
npm install --save-dev @medusajs/test-utils jest @types/jest @swc/jest
```

```js
// jest.config.js
const { loadEnv } = require("@medusajs/framework/utils")
loadEnv("test", process.cwd())
module.exports = {
  transform: { "^.+\\.[jt]s$": ["@swc/jest", {
    jsc: { parser: { syntax: "typescript", decorators: true }, target: "es2021" },
  }] },
  testEnvironment: "node",
  moduleFileExtensions: ["js", "ts", "json"],
  modulePathIgnorePatterns: ["dist/"],
  setupFiles: ["./integration-tests/setup.js"],
}
```

```js
// integration-tests/setup.js (v2.11.0+)
const { MetadataStorage } = require("@medusajs/framework/mikro-orm/core")
MetadataStorage.clear()
```

Scripts commonly set `NODE_OPTIONS=--experimental-vm-modules jest --runInBand --forceExit`. Integration tests need a database; use a disposable one and never point them at production. Report only tests that actually ran.

## Performance

Measure first, then change one thing:

- **Database**: pool size (`databaseDriverOptions.pool`) matched to the database's connection limit across all replicas; indexes driven by real query plans (see `postgresql-queries`).
- **Caching**: enable the Caching Module for repeated reads; verify hit ratio and invalidation.
- **Process split**: move long jobs to the worker so the server stays responsive.
- **Redis**: sessions and events off the API process; monitor latency.
- **HTTP**: compression via `http.compression` or the proxy.
- **Tracing**: use OpenTelemetry spans to find the slow layer (route, workflow, step, query, database) before optimizing.
- **Load test** against a staging environment with production-like data, and record the numbers. Do not invent benchmarks.

## Upgrades

Medusa releases every package in lockstep (except `@medusajs/ui*`), and **minor releases may include breaking changes**. Pin versions and read the release notes.

Procedure:

1. Read the release notes and the update guide for the target version.
2. Branch; bump all `@medusajs/*` dependencies.
3. `npm install`.
4. `npx medusa db:migrate` (and handle any link-change prompt).
5. Run `npx medusa codemod` when the release provides one.
6. Start locally; check admin widgets/routes, custom API routes, workflows, subscribers and jobs; run integration tests; test the storefront.
7. Deploy to staging/preview; verify `/health`, admin login, a Store request and a worker job.
8. Promote to production.
9. Record the old and new versions and the migration set.

Rollback:

- Redeploying old code does **not** revert database changes.
- Locally: `npx medusa db:rollback <modules that migrated>`, pin the previous versions, install, then `npx medusa db:migrate` to sync links.
- In a managed environment, follow its documented restore/redeploy path; contact support if database rollback is needed.

Because docs can lag npm (2.23.1 versus 2.23.2 on the check date), trust the installed version and release notes over a remembered docs statement.

## Plugins and CLI

- Register plugins in `medusa-config.ts`:

```ts
plugins: [
  "medusa-my-plugin-1",
  { resolve: "medusa-my-plugin", options: { apiKey: process.env.MY_API_KEY } },
],
```

- Plugin modules are registered automatically; module **providers** from a plugin must be added to `modules` manually.
- `defineConfig` registers `@medusajs/draft-order` and `@medusajs/cloud` by default. An entry with the same `resolve` replaces the default; disable the Cloud plugin with `{ resolve: "@medusajs/cloud", options: { disabled: true } }`.
- Update a plugin project by bumping its `@medusajs/*` dependencies and reinstalling.
- Useful CLI: `medusa develop`, `build`, `start`, `db:*`, `user`, `plugin`, `codemod`, `exec`, `lint`, `telemetry`.

## Sources

- Update guide and versioning: https://docs.medusajs.com/learn/update (checked 2026-12-09).
- Testing tools: https://docs.medusajs.com/learn/debugging-and-testing/testing-tools (checked 2026-12-09).
- Instrumentation: https://docs.medusajs.com/learn/debugging-and-testing/instrumentation (checked 2026-12-09).
- Configuration (security, CORS): https://docs.medusajs.com/learn/configurations/medusa-config (checked 2026-12-09).
- Releases: https://github.com/medusajs/medusa/releases (checked 2026-12-09).
