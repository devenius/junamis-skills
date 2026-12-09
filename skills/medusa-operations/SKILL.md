---
name: medusa-operations
description: "Use when configuring, deploying, scaling, securing, testing, upgrading or troubleshooting a Medusa 2.x application: medusa-config and environment variables, PostgreSQL setup and migrations, Redis-backed caching/events/workflows/locking, server versus worker mode (including --servers/--workers), Docker and production deployment, health checks, observability, integration tests, performance, plugin management and version upgrades."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: medusa
  category: product-integrations
  kind: capability
---

# Medusa operations

## Purpose and activation

Run a Medusa application safely: choose a deployment shape, configure infrastructure and secrets, migrate the database, separate server and worker responsibilities, observe the result, and upgrade without losing data. The outcome is a documented, reproducible environment with an explicit topology, a migration and rollback path, and evidence from health checks and logs.

Activate when:

- configuring `medusa-config.ts`, environment variables or secrets;
- setting up PostgreSQL, running or rolling back migrations, syncing links, or enabling Redis-backed caching, events, workflow engine or locking;
- splitting server and worker processes, or using cluster `--servers`/`--workers`;
- deploying with Docker or a PaaS, or adding health checks and observability;
- hardening a Medusa deployment, writing integration tests, tuning performance, managing plugins, or planning an upgrade.

## When not to use

- Building a module, data model or migration file: use `medusa-modules`.
- Writing workflows, subscribers or scheduled jobs: use `medusa-workflows`.
- Implementing API routes, validation, auth or RBAC: use `medusa-api`.
- Admin or storefront UI: use `medusa-admin` and `medusa-storefront`.
- Commerce semantics: use `medusa-commerce` or `medusa-order-lifecycle`.
- Generic PostgreSQL or Redis work with no Medusa involvement: use `postgresql` or `redis`.
- Generic container, CI/CD, Kubernetes or observability setup: use `docker`, `devops-deployment`, `observability`.
- Medusa Cloud account, billing or CLI administration: out of scope (deferred family surface).

## Project discovery

Record evidence; the deployed environment outranks documentation.

| Area | Evidence |
|---|---|
| Version | `npx medusa -v`, `@medusajs/*` versions, lockfile. npm latest was 2.23.2 on 2026-12-09 while the docs update page said 2.23.1. |
| Runtime | Node version (`engines` requires >=22.22.0), package manager, Express major (5 at this version). |
| Config | `medusa-config.ts`: `projectConfig`, `admin`, `modules`, `plugins`, `featureFlags`, `logger`, `bundle`. |
| Database | `DATABASE_URL` target, PostgreSQL version, connection pool, TLS, backup/PITR, migration state. PostgreSQL is the only supported core database. |
| Redis | `REDIS_URL` for sessions; separate URLs for caching, event bus, workflow engine and locking if configured. |
| Topology | How many server and worker instances, `MEDUSA_WORKER_MODE`, `DISABLE_MEDUSA_ADMIN`, cluster options, autoscaling, shared storage. |
| Secrets | Source of `JWT_SECRET`, `COOKIE_SECRET`, database and provider credentials; rotation policy. Never print their values. |
| CORS | `STORE_CORS`, `ADMIN_CORS`, `AUTH_CORS` against the real storefront and admin origins. |
| Observability | Logs, `/health`, OpenTelemetry instrumentation, metrics, error reporting, alerting. |
| Acceptance | `/health` returns OK, an admin login works, a storefront request succeeds, a background job runs. |

## Workflow

1. **State the target environment.** Local, staging or production; single process or split.
2. **Discover versions and config.** Complete the table above.
3. **Choose the topology.** `shared` for development; `server` plus `worker` for production; cluster options only when one host runs multiple processes.
4. **Configure secrets and CORS.** Real origins, strong `JWT_SECRET` and `COOKIE_SECRET`, no defaults in production.
5. **Select infrastructure providers.** Redis for session; Caching, Event, Workflow Engine and Locking as the load requires.
6. **Prepare the database.** Backup, `npx medusa db:migrate` (migrations, links, data scripts), and a rollback plan per module.
7. **Build and deploy.** `medusa build`, then install and start from `.medusa/server`; deploy server and worker separately.
8. **Verify and record.** `/health`, admin login, storefront request, worker job, logs and traces; pin versions and keep the codemod/rollback path.

## Configuration and secrets

`medusa-config.ts` exports `defineConfig({...})` from `@medusajs/framework/utils`, after `loadEnv(...)`. Key environment variables:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection URL |
| `REDIS_URL` | Redis for the server session store |
| `JWT_SECRET` | Signs auth tokens. **Required in production**; the app throws and crashes if missing. |
| `COOKIE_SECRET` | Signs cookies. **Required in production**; the app throws and crashes if missing. |
| `STORE_CORS`, `ADMIN_CORS`, `AUTH_CORS` | Allowed origins per API surface |
| `MEDUSA_WORKER_MODE` | `shared`, `server` or `worker` |
| `DISABLE_MEDUSA_ADMIN` | Disable the admin build on workers |
| `MEDUSA_BACKEND_URL` | Admin backend URL when the admin is hosted separately |
| `PORT` | HTTP port |

- Variables referenced in `medusa-config.ts` are read at build time. In managed environments, a runtime-only variable is `undefined` during build.
- `admin.path` defaults to `/app` and cannot be `/admin`, `/store` or `/auth`; never commit `.env` files or print secret values, and rotate a leaked secret.

## Worker and server modes

| Mode | Runs | Use |
|---|---|---|
| `shared` (default) | server + worker in one process | Development, small deployments |
| `server` | API routes and the admin | Production server instance |
| `worker` | Scheduled jobs and subscribers | Production worker instance |

Set `projectConfig.workerMode: process.env.MEDUSA_WORKER_MODE`. In production deploy two instances from the same build. On the worker set `DISABLE_MEDUSA_ADMIN=true`; keep it `false` on the server.

Cluster mode (`npx medusa start --cluster N`) supports `--servers` and `--workers` as counts or percentages since **v2.11.0**. Instances not assigned run in `shared` mode. Example: `--cluster 4 --servers 1 --workers 3`.

## PostgreSQL and migrations

PostgreSQL is the only supported core database. Other stores require a custom module loader and are not a supported core configuration.

| Command | Effect |
|---|---|
| `npx medusa db:setup --db <name>` | Create the database, migrate, sync links |
| `npx medusa db:generate <module...>` | Generate a migration for module changes |
| `npx medusa db:migrate` | Run pending migrations, sync links, run data scripts |
| `npx medusa db:rollback <module...>` | Revert the last migrations for the named modules |
| `npx medusa db:sync-links` | Sync link definitions without a full migration |

- Back up before migrating; a migration is not a backup.
- `db:migrate` can prompt about removed links locally. In CI, decide explicitly with the `--execute-safe-links` / `--execute-all-links` options.
- Rollback is per module and only reverses the last migrations; it is not a general time machine. Use a separate migration role from the application role when the provider allows it, and see `postgresql` for DDL lock and pooling risks.

## Redis-backed infrastructure

Redis is optional per module but expected in production. Local defaults are development-oriented: the Local Event Module (Node `EventEmitter`) and the In-Memory Workflow Engine.

| Concern | Package / provider | Notes |
|---|---|---|
| Session store | `projectConfig.redisUrl` | Distinct from module Redis connections |
| Caching | `@medusajs/medusa/caching` + `@medusajs/caching-redis` | Caching Module since **v2.11.0**; requires the `caching` feature flag and at least one provider or startup fails; default TTL 3600s |
| Event bus | `@medusajs/medusa/event-bus-redis` | Durable background events |
| Workflow engine | `@medusajs/medusa/workflow-engine-redis` | Persists workflow executions |
| Locking | `@medusajs/medusa/locking` + `@medusajs/medusa/locking-redis` | Prevents concurrent duplicate work |

Register these in the `modules` array. The Caching Module caches cart-related reads such as regions, promotion codes, variant price sets, variants, shipping options, sales channels and customers once enabled. Cache correctness depends on key scope and invalidation; see `redis-caching` for the generic layer.

## Deployment and observability

Production sequence:

1. `npx medusa build` → output in `.medusa/server`.
2. In the deployment, `cd .medusa/server && npm install`.
3. Run `npx medusa db:migrate` (a `predeploy` script is the documented pattern) before starting.
4. Start the server instance and the worker instance.
5. Create an admin user if needed (`npx medusa user -e <email> -p <password>`), then check `<APP_URL>/health` returns OK, the admin at `/app` and a Store API request.

- Use a managed PostgreSQL and Redis with TLS to both; the docs recommend at least 2 GB RAM for a self-hosted deployment.
- OpenTelemetry: `instrumentation.ts` with `registerOtel({ serviceName, exporter, instrument: { http, workflows, query, db, cache } })`. HTTP spans redact query values except `fields`, `expand`, `limit`, `offset`, `order`, `with_deleted` and redact sensitive headers.
- Log at the request, workflow and error level; alert on `/health` failure, worker lag, migration failure, database saturation and Redis errors.

## Security hardening

- Set strong `JWT_SECRET` and `COOKIE_SECRET`; never ship the `supersecret` default.
- Restrict `adminCors`, `storeCors` and `authCors` to real origins. Avoid wildcard patterns.
- Security headers (`X-Content-Type-Options`, `X-Frame-Options`, CSP `frame-ancestors`) are set by default since **v2.22.7**; configure `http.securityHeaders` when a proxy owns them.
- Use `http.restrictedFields` to stop sensitive fields from being selected in Store routes, and `http.storeRelationsLimit` (default `3`, since v2.20.0) to cap relation expansion.
- Restrict admin auth providers with `http.authMethodsPerActor` and `http.requireActorAssociation` (never a public social provider for the `user` actor); RBAC shipped in **v2.22.3**, and permissions must be enforced on admin routes, not just in the UI.
- Terminate TLS at a proxy or the platform, keep the database and Redis private, disable the admin on workers, and rotate credentials on exposure after checking logs.

## Testing, performance and upgrades

**Testing.** `@medusajs/test-utils` with Jest (`@swc/jest`) provides integration tests. `TEST_TYPE` selects `integration:http` (API routes, workflows under `integration-tests/http`), `integration:modules` (module tests under `src/modules/*/__tests__`) and `unit`. The setup file clears MikroORM metadata (`MetadataStorage.clear()`). Tests need a database; do not run destructive tests against production. Report only tests actually run.

**Performance.** Measure before tuning: database pool size via `databaseDriverOptions.pool`, indexes for real query shapes, the Caching Module for repeated reads, Redis for sessions and events, worker separation for long jobs, HTTP compression, and trace data from OpenTelemetry. Do not invent benchmark numbers.

**Upgrades.** Minor releases may include breaking changes. Procedure: read release notes, branch, bump all `@medusajs/*` packages, install, `npx medusa db:migrate`, test admin/storefront/custom routes/jobs, run integration tests, then deploy to staging before production. Codemods are available (`npx medusa codemod`). To revert locally, `db:rollback` the modules that migrated, pin the previous versions, install and `db:migrate`. Redeploying old code does not roll back database changes.

**Plugins.** Register in the `plugins` array of `medusa-config.ts`. Plugin modules are auto-registered; module *providers* from a plugin must be registered in `modules` manually. `defineConfig` registers `@medusajs/draft-order` and `@medusajs/cloud` by default; an entry with the same `resolve` replaces the default, and `@medusajs/cloud` can be disabled with `{ resolve: "@medusajs/cloud", options: { disabled: true } }`.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| `shared` mode in production | API latency during heavy jobs; one crash stops both | Split into `server` and `worker` instances |
| Missing secrets | App crashes at startup in production | Set `JWT_SECRET` and `COOKIE_SECRET` from the secret manager |
| Wrong CORS origin | Browser blocks admin/storefront requests | Add the exact origin, comma-separated, no trailing slash |
| Migrations skipped | Runtime errors about missing columns or links | Run `db:migrate` as a predeploy step; redeploy |
| Rollback attempted with code only | Old code against a new schema | `db:rollback` the migrated modules first, then pin versions |
| Worker not running | Subscribers and scheduled jobs never execute | Deploy and monitor the worker; check its logs |
| Secret committed | Credential exposure | Rotate, remove from history, check access logs |

If the topology, database state or secret source cannot be established, mark the work `blocked` and name the missing evidence.

## Verification and completion criteria

```bash
npx medusa -v && npx medusa build
npx medusa db:migrate
npx medusa start            # server, production build
MEDUSA_WORKER_MODE=worker npx medusa start   # worker
curl -fsS http://localhost:9000/health       # expect OK
npm run test:integration:http && npm run test:integration:modules
```

Evidence to record:

- versions of Medusa, Node, PostgreSQL, Redis and the providers, plus the topology (modes, instance counts, cluster options) and who runs each process;
- the configured infrastructure modules and their Redis endpoints (without secrets);
- the migration command output and the rollback plan;
- `/health` OK, an admin login, a Store API request, a worker job log, and CORS/security-header observations;
- test results, marked passed/failed/not run, and anything unverified with the next check.

Complete when the environment is reproducible from the recorded configuration, migrations have a rollback path, server and worker responsibilities are explicit, and no secret is exposed.

## Related first-party skills

- `medusa` — family entry.
- `medusa-workflows`, `medusa-modules`, `medusa-api` — the worker's jobs, module migrations and routes being operated.
- `medusa-admin`, `medusa-storefront` — the surfaces being served.
- `postgresql`, `postgresql-operations`, `database-migrations` — database method, backup/PITR and migration sequencing.
- `redis`, `redis-caching`, `redis-operations` — Redis role, cache policy and server operation.
- `docker`, `devops-deployment`, `observability`, `observability-tracing`, `performance`, `testing`, `testing-integration`, `security`, `security-secrets`, `authentication-authorization`.
- `reliability-incident-response`, `reliability-rollback` for an active incident.

## External recommendations

None from `catalog/external-skills.yaml`. The official `medusajs/medusa-agent-skills` repository is an unlicensed, reference-only link: do not copy or adapt its content. First-party fallback: this skill, its references, and the official Medusa documentation.

## Sources

Checked 2026-12-09. `@medusajs/medusa` 2.23.2 (MIT, Node >=22.22.0, Express ^5.3.0) is the npm latest; the docs update page lagged at 2.23.1.

- npm registry, `@medusajs/medusa` latest (2.23.2), and Medusa releases/versioning (minors may include breaking changes) — https://registry.npmjs.org/@medusajs/medusa/latest, https://github.com/medusajs/medusa/releases and https://docs.medusajs.com/learn/update
- Architecture (PostgreSQL only, infrastructure modules) — https://docs.medusajs.com/learn/introduction/architecture
- Configuration reference — https://docs.medusajs.com/learn/configurations/medusa-config
- Worker mode and cluster options, and the deployment guide (self-host steps, health check, 2 GB RAM, Redis modules) — https://docs.medusajs.com/learn/production/worker-mode and https://docs.medusajs.com/learn/deployment/general
- Caching, Event and Workflow Engine modules (since 2.11.0, feature flag, TTL, provider requirement; local defaults versus Redis) — https://docs.medusajs.com/resources/infrastructure-modules/caching, https://docs.medusajs.com/resources/infrastructure-modules/event and https://docs.medusajs.com/resources/infrastructure-modules/workflow-engine
- CLI `db:` commands — https://docs.medusajs.com/resources/medusa-cli/commands/db
- Testing tools and instrumentation — https://docs.medusajs.com/learn/debugging-and-testing/testing-tools and https://docs.medusajs.com/learn/debugging-and-testing/instrumentation

## Reference map

| File | Load when |
|---|---|
| [Configuration](references/configuration.md) | Working with medusa-config, env vars, secrets, CORS/security headers, PostgreSQL setup or migrations |
| [Data and cache](references/data-and-cache.md) | Choosing Redis-backed caching, event, workflow-engine or locking providers, or debugging session versus module Redis |
| [Worker, server and deployment](references/worker-server-deployment.md) | Splitting processes, cluster options, Docker/PaaS deployment, health checks and observability |
| [Security, testing and upgrades](references/security-testing-upgrades.md) | Hardening, integration tests, performance measurement, plugin management or an upgrade/rollback plan |
| [Sources](references/sources.md) | Checking the version gate, page date or exact URL behind an operations claim |
