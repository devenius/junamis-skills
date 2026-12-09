# Operations sources

## When to load this reference

Load when checking the exact page, version or date behind a configuration, deployment, caching, testing or upgrade claim, or when recording production-readiness evidence.

## Source register

All pages accessed **2026-12-09**. The deployed application's installed versions outrank every entry.

| Source | Supports | Version/date |
|---|---|---|
| [npm `@medusajs/medusa` latest](https://registry.npmjs.org/@medusajs/medusa/latest) | 2.23.2, MIT, Node >=22.22.0, Express ^5.3.0, react-dom peer ^19.3.1 | Checked 2026-12-09 |
| [Medusa releases](https://github.com/medusajs/medusa/releases) | Release history; security fixes; Express 5 / React 19 / Vite 8 / Tailwind 4 in 2.23.0 | Checked 2026-12-09 |
| [Updating Medusa](https://docs.medusajs.com/learn/update) | Versioning policy (minors may break), update and rollback procedure, codemods; docs said 2.23.1 | Living; checked 2026-12-09 |
| [Architecture](https://docs.medusajs.com/learn/introduction/architecture) | PostgreSQL only; infrastructure modules; Caching Module since 2.11.0 | Living; checked 2026-12-09 |
| [Medusa configuration](https://docs.medusajs.com/learn/configurations/medusa-config) | `defineConfig` keys, env vars, secrets, CORS, security headers (2.22.7), relation limit (2.20.0), pool options | Living; checked 2026-12-09 |
| [Worker mode](https://docs.medusajs.com/learn/production/worker-mode) | `shared`/`server`/`worker`; disable admin on worker; `--servers`/`--workers` since 2.11.0 | Living; checked 2026-12-09 |
| [Deployment guide](https://docs.medusajs.com/learn/deployment/general) | Self-host steps, env vars, `/health`, 2 GB RAM, production Redis modules, `.medusa/server` | Living; checked 2026-12-09 |
| [Caching Module](https://docs.medusajs.com/resources/infrastructure-modules/caching) | Since 2.11.0, feature flag, provider required, TTL 3600, cached cart reads | Living; checked 2026-12-09 |
| [Event Module](https://docs.medusajs.com/resources/infrastructure-modules/event) | Local EventEmitter default versus Redis in production | Living; checked 2026-12-09 |
| [Workflow Engine Module](https://docs.medusajs.com/resources/infrastructure-modules/workflow-engine) | In-memory default versus Redis in production | Living; checked 2026-12-09 |
| [db Commands](https://docs.medusajs.com/resources/medusa-cli/commands/db) | `db:setup`, `db:create`, `db:generate`, `db:migrate`, `db:rollback`, `db:sync-links` | Living; checked 2026-12-09 |
| [Testing Tools](https://docs.medusajs.com/learn/debugging-and-testing/testing-tools) | `@medusajs/test-utils`, Jest setup, `TEST_TYPE`, MikroORM metadata reset | Living; checked 2026-12-09 |
| [Instrumentation](https://docs.medusajs.com/learn/debugging-and-testing/instrumentation) | `registerOtel`, instrument flags, redaction, span names | Living; checked 2026-12-09 |

## Version statements used in this skill

- `@medusajs/medusa` 2.23.2 is the npm latest on the check date; the docs update page said 2.23.1, so documentation lags.
- Node >=22.22.0; Express 5; MIT.
- PostgreSQL is the only supported core database.
- Caching Module since v2.11.0; `--servers`/`--workers` since v2.11.0; RBAC in v2.22.3; security headers and `corsOptions` in v2.22.7.
- Worker modes are `shared`, `server`, `worker`.
- Minor releases may contain breaking changes; all packages release in lockstep except `@medusajs/ui*`.

## How to use sources

1. Prefer the deployed environment: installed versions, config, health output and logs.
2. Cite the page and its date; state when the docs lag the npm version.
3. Separate documented fact, observed behavior and assumption.
4. Never claim a migration, test or health check passed without output.
5. Record the access date.

## Maintenance note

Re-check when a Medusa minor ships, when Node/PostgreSQL/Redis majors change, or when a managed platform changes its injected variables.
