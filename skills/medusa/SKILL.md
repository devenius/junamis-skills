---
name: medusa
description: "Navigate a Medusa v2 commerce project: identify the installed version, process model and database, map a request through the API route → workflow → module → PostgreSQL layers, and choose the narrowest Medusa capability or cross-domain skill for the task. Use when a project depends on @medusajs/medusa or @medusajs/framework, contains medusa-config.ts, or the user names Medusa and asks an architecture, build or 'where does this go' question. Discovers the real version and configuration before advising."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: medusa
  category: product-integrations
  kind: framework
---

# Medusa

## Purpose and activation

Navigate and scope work in a Medusa v2 application. This family entry establishes the version, the process model and the request path, then routes the task to the smallest useful child instead of loading the whole family.

Activate when:

- The project depends on `@medusajs/medusa` or `@medusajs/framework`, or has `medusa-config.ts`.
- The user names Medusa and asks what to build, where a piece belongs, or why something behaves unexpectedly.
- A task spans more than one Medusa surface, such as a new module plus an admin page, and the child is not yet chosen.
- You must decide whether a concern is Medusa-specific or belongs to a platform-neutral family.

Deactivate once the task resolves to one child, and load that child directly.

## When not to use

- **Shopify, WooCommerce, BigCommerce, Saleor, Shopware, Sylius or another commerce platform.** Use the matching platform skill or `ecommerce`.
- **A plain Next.js, Express or PostgreSQL application without Medusa dependencies.** Use `nextjs-*`, `backend-*` or `postgresql-*`.
- **Platform-neutral commerce rules.** Use `ecommerce`, `ecommerce-*`, `payments` and `payments-*`; this family adds Medusa mechanics, not a second copy of them.
- **Medusa Cloud account, billing or deployment administration.** Not covered here; the docs own that product surface.
- **A pure payment-gateway question.** Use `payments-providers` or `payments-checkout`.
- **A live outage.** Stabilize first with `reliability-incident-response`; return here for design after recovery.

## Project discovery

Record evidence from the project, not from memory. Medusa ships frequently and minor releases may include breaking changes.

| Area | Evidence to collect |
|---|---|
| Version | `npx medusa -v`, `package.json` for every `@medusajs/*` dependency, and the lockfile. Packages version in lockstep except `@medusajs/ui`, `@medusajs/ui-presets` and `@medusajs/ui-icons`. |
| Runtime | `node --version`. The published `@medusajs/medusa` package declares Node `>=22.22.0` at the check date. |
| HTTP layer | Express major version. Medusa's server is Express 5 from v2.23.0; earlier projects use Express 4. |
| Database | `projectConfig.databaseUrl` / `DATABASE_URL`. PostgreSQL is the only supported core database. |
| Process model | `projectConfig.workerMode` (`shared`, `server` or `worker`), how many replicas run, and whether `admin.disable` is set on workers. |
| Redis | `projectConfig.redisUrl` for sessions, and the providers configured for Event, Locking, Workflow Engine and Caching modules. |
| Structure | Directories actually present: `src/api`, `src/modules`, `src/workflows`, `src/links`, `src/subscribers`, `src/jobs`, `src/admin`. |
| Configuration | `medusa-config.ts`: modules, plugins, CORS origins, JWT and cookie secrets, feature flags. |
| Constraints | Deploy target, upgrade window, supported payment and fulfillment providers, and whether the admin is embedded or separate. |

If the version or process model cannot be established where the answer depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** One or two sentences: what should be true for the merchant, customer or operator, and how it will be observed.
2. **Establish the baseline.** Run the version command, read `medusa-config.ts` and list the directories that exist. Do not assume the latest release.
3. **Trace one request.** Follow a representative write from `src/api` through the workflow it calls, into the module service, and to PostgreSQL. Note validation, authentication, transaction scope and error mapping.
4. **Classify the concern.** Decide whether it is Medusa-specific (this family), commerce semantics (`ecommerce*`, `payments*`), or general engineering (`backend*`, `postgresql*`, `security*`).
5. **Select children.** Use the table below. Name what you deliberately do not load.
6. **Define acceptance.** One observable check per change: a failing test, a request/response pair, a migration that applies and rolls back, or a worker/server behavior.
7. **Bound the change.** Prefer a custom module, route, workflow or link over editing core. State the upgrade risk of anything that overrides core.

### Child selection

| Child | Select when | Do not select when |
|---|---|---|
| `medusa-modules` | Data model, custom module, service factory, loader, module link or migration. | The work is only workflow orchestration or only HTTP. |
| `medusa-workflows` | Business logic, steps, compensation, events, subscribers or scheduled jobs. | The question is schema design or route validation. |
| `medusa-api` | Custom route, middleware, Zod validation, Store/Admin surface, authentication, API keys or RBAC. | The change lives below the route. |
| `medusa-admin` | Admin widget, UI route, injection zone, admin SDK or form. | The task is storefront or backend only. |
| `medusa-storefront` | JS SDK, Next.js starter, React Query caching, checkout UI integration. | The task is admin or backend. |
| `medusa-commerce` | Products, variants, categories, collections, tags, pricing, regions, currencies, sales channels, promotions or tax. | The task is cart, checkout or order state. |
| `medusa-order-lifecycle` | Cart, checkout, order, fulfillment, returns, refunds, inventory reservations or provider interfaces. | The task is catalog or pricing authoring. |
| `medusa-operations` | Config, PostgreSQL, Redis-backed infrastructure, caching, worker/server split, deployment, testing, upgrades or plugins. | The task is a feature inside modules, workflows or routes. |

Load at most the children the task needs. A "where does this go?" question often needs only this entry plus one child.

## Correctness, security and operations

- **Respect the layers.** An API route validates input and calls a workflow; a workflow orchestrates module services; a module owns its data. Do not put business logic in a route or reach into another module's tables.
- **Keep modules isolated.** Cross-module access goes through module links and Query, or through a workflow that resolves both services.
- **PostgreSQL is the core store.** Do not propose MySQL or MongoDB as the core database. A custom module may integrate another store through a loader.
- **Treat worker mode as a deployment decision.** `shared` runs server and worker in one process and is the default. Production should split `server` and `worker`, and disable the admin on the worker.
- **Never commit secrets.** JWT and cookie secrets, database URLs and provider keys come from the environment. Development defaults such as `supersecret` must not reach production.
- **Version-dependent advice.** Express 5 matcher syntax, Zod import path, MikroORM import path and provider APIs changed across releases. Name the version and the discovery command instead of presenting one release as universal.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Assuming the latest version | Advice uses an API the project does not have. | Run `npx medusa -v`; read the installed `@medusajs/*` versions first. |
| Express 4 matcher in Express 5 | The app throws at startup on `(a|b)`, `?` or `+` patterns. | Use a `RegExp` matcher or `{*splat}` named wildcard. |
| Wrong layer | Logic in a route cannot be reused or compensated. | Move it into a workflow; keep the route thin. |
| Cross-module reach | A module imports another module's model or table. | Create a module link and query it, or orchestrate in a workflow. |
| Non-Postgres core proposal | The plan cannot run on the supported store. | Keep PostgreSQL as core; isolate an external store in a custom module. |
| Worker runs the admin | The worker compiles or serves the dashboard and wastes resources. | Set `admin.disable` on the worker instance. |
| Shared mode in production | A long background task blocks API requests. | Split `server` and `worker`; scale with `--servers`/`--workers` where used. |
| Hidden version-breaking upgrade | A minor release changes behavior. | Read the release notes, run migrations on a branch, and test customizations before production. |

Recovery principle: establish the version and process model before changing code, and prefer a custom extension over patching core.

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
node --version
npx medusa -v
npx medusa db:migrate
# plus the project's dev, build, start and test commands
```

Task-specific evidence:

- The version and Express major are recorded from the project, not assumed.
- One request is traced end to end through route, workflow, module and database.
- A selected child is named for each part of the change, with at least one child deliberately excluded and the reason stated.
- Any migration applies and rolls back.
- If worker mode is touched, server and worker behavior is observed separately.

Complete when the baseline is recorded, the concern is classified, the child set and exclusions are justified, and every proposed change has one measurable acceptance check. Mark unrun checks explicitly; never claim a Medusa command, migration or deployment ran unless it was observed.

## Related first-party skills

Family children, all independently selectable: `medusa-modules`, `medusa-workflows`, `medusa-api`, `medusa-admin`, `medusa-storefront`, `medusa-commerce`, `medusa-order-lifecycle`, `medusa-operations`. Select with the table above; never require the whole family.

Cross-domain skills:

- `ecommerce`, `ecommerce-*` and `payments`, `payments-*` for platform-neutral commerce and payment invariants.
- `backend`, `backend-architecture`, `backend-http-api` for server structure and HTTP mechanics.
- `postgresql`, `postgresql-schema`, `database-migrations` for the core database.
- `redis`, `redis-caching` for Redis-backed infrastructure.
- `authentication`, `authentication-authorization`, `security` for identity and access policy.
- `nextjs`, `nextjs-*`, `frontend-*` for storefront rendering.
- `testing`, `observability`, `devops-deployment`, `docker` for quality and operations.

## External recommendations

`medusajs-agent-skills` (repository `medusajs/medusa-agent-skills`): the official Medusa agent skills for backend, admin, storefront and Cloud CLI work. It is a link-only reference because the repository declares no license, so its content must not be copied or adapted. Applicable only when a user explicitly wants Medusa's own conventions; the first-party fallback is this family plus the official documentation at `https://docs.medusajs.com`.

## Sources

Checked 2026-12-09:

- Medusa, *Architecture*: https://docs.medusajs.com/learn/introduction/architecture
- Medusa, *Worker Mode*: https://docs.medusajs.com/learn/production/worker-mode
- Medusa, *Application Configuration*: https://docs.medusajs.com/learn/configurations/medusa-config
- Medusa, *Updating Medusa*: https://docs.medusajs.com/learn/update
- Medusa, *Modules*: https://docs.medusajs.com/learn/fundamentals/modules
- npm registry, `@medusajs/medusa` latest: https://registry.npmjs.org/@medusajs/medusa/latest
- Medusa releases: https://github.com/medusajs/medusa/releases

Version note: the npm package was 2.23.2 while the documentation update page stated v2.23.1 at the check date. Always prefer the installed version.

## Reference map

| File | Load when |
|---|---|
| [Architecture](references/architecture.md) | Mapping the layers, request path, modules or project structure. |
| [Process model](references/process-model.md) | Deciding worker mode, server/worker split, Redis use or deployment shape. |
| [Child selection](references/child-selection.md) | Routing a mixed task to the fewest Medusa and cross-domain skills. |
| [Failure modes](references/failure-modes.md) | Diagnosing a startup, layering, upgrade or isolation problem. |
| [Sources](references/sources.md) | Checking the exact page, version or date behind a Medusa claim. |
