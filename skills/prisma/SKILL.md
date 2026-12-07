---
name: prisma
description: "Use when adopting, reviewing or debugging Prisma ORM in a TypeScript/Node service and the task spans schema, client queries, migrations or deployment. Establishes the installed Prisma and database versions, the engine and driver-adapter model, schema ownership, query transparency, migration safety and pool lifecycle, then routes to the smallest correct child skill."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: prisma
  category: data-persistence
  kind: framework
---

# Prisma

## Purpose and activation

Own the end-to-end operating model of Prisma ORM: what the schema declares, how Prisma Client is generated, how queries become SQL, how schema changes reach the database, and how the client behaves in a deployed process. The family frames the problem, states the shared rules, and selects the narrowest child instead of re-teaching schema, query, migration or runtime depth.

Activate when:

- a project is adopting Prisma or reviewing an existing Prisma data layer;
- the task spans more than one Prisma area, so the correct child is not obvious;
- a Prisma service shows slow queries, pool exhaustion, drift or a risky migration and the cause is not yet localized;
- an upgrade, preview feature, engine change or driver adapter may alter behavior;
- an agent or developer needs to know which Prisma command is safe in the current environment.

Deactivate once the task resolves to one concern; load that child directly.

## When not to use

| Concern | Use instead |
|---|---|
| SQL semantics, indexes, query plans, isolation, backup | `database`; engine depth in `postgresql` |
| A specific model, relation or index change | `prisma-schema` |
| `select`/`include`, pagination, N+1, raw SQL, transactions | `prisma-queries` |
| Dev/prod migration flow, drift, baselining, backfills | `prisma-migrations` |
| Pool sizing, serverless lifecycle, upgrades, error codes | `prisma-operations` |
| Framework wiring and dependency injection | `nestjs-persistence` or the detected framework skill |
| Authorization policy and tenant access control | `security`, `authentication-authorization` |
| A Drizzle, TypeORM or SQLAlchemy project | That ORM's family |

## Project discovery

Record evidence before advising. Prisma has no single "current" behavior: versions, generators, engine type and config location differ by major.

| Area | Evidence to collect |
|---|---|
| Packages | Exact `prisma` and `@prisma/client` versions; whether the generated client is a workspace package. |
| Schema | `schema.prisma` location, multi-file schema or folder, datasource provider, `relationMode`, generator `provider`/`output`/`previewFeatures`. |
| Config | `prisma.config.ts` or `prisma7.config.ts`, schema path, migrations path, datasource URL source, `.env` loading. |
| Engine | Driver adapter package and version, `engineType`, runtime target (`nodejs`, `serverless`, `edge`, `workerd`). |
| Migrations | Migration directory, `migration_lock.toml`, whether `migrate deploy` or `db push` is used per environment, who applies them. |
| Database | Provider and server version, connection limit, pooler, replicas, extensions, actual catalog. |
| Runtime | Long-lived process, container, serverless or edge; instance count, autoscaling, graceful-shutdown behavior. |
| Queries | Query logging, top read/write paths, relation loading, raw SQL, transaction placement. |
| Acceptance | What "done" means: query count, p95 latency, zero drift, pool saturation bound, migration proven. |

```bash
node -p "require('prisma/package.json').version" 2>/dev/null
node -p "require('@prisma/client/package.json').version" 2>/dev/null
pnpm list prisma @prisma/client @prisma/adapter-pg @prisma/adapter-mariadb --depth 0
rg -n "generator |datasource |relationMode|previewFeatures|engineType|adapter" --glob '*.prisma'
rg -n "prisma.config|PrismaClient|\\$transaction|\\$queryRaw|migrate deploy|db push" . --glob '!node_modules'
```

Version anchor observed 2026-12-07: npm dist-tags were `latest: 8.0.0-rc.40` and `prev: 7.10.1`. The `latest` tag pointed at a release candidate; it is not evidence of stability. **7.x is the stable line to reason from unless the project has deliberately adopted 8.0 RC.** Never present Prisma 8 as stable or apply 8-only commands to a 7 project.

### Architecture

| Layer | Role | Consequence |
|---|---|---|
| `schema.prisma` | Declarative models, relations, indexes, datasource and generator | Source for generation and migration planning, not the database itself |
| `prisma.config.ts` | CLI configuration: schema path, migrations path, datasource URL, seed | v7 moved the URL here; `.env` is not loaded implicitly |
| Generated client | TypeScript code produced by `prisma generate` into an explicit `output` | Stale output causes type/runtime skew; location is part of the build |
| Migration history | Ordered SQL plus `migration_lock.toml` | History is the deploy contract; never hand-edit applied migrations |
| Driver adapter / engine | Owns connections and executes SQL | v7 relational clients use driver adapters by default; pool defaults come from the driver |
| Database | Constraints, indexes, plans, locks, durability | Prisma cannot substitute for DBA review |

Major-version deltas that change advice:

- **6.x:** Rust query engine by default, `prisma-client-js` into `node_modules`, datasource URL in the schema, `.env` loaded by the CLI.
- **7.x:** driver adapters default for relational databases, `prisma-client` generator with required `output`, `prisma.config.ts` holds `datasource.url`, no implicit `.env` loading, `directUrl` and config `engine` removed.
- **8.0 RC:** contract-first schema/client, renamed CLI commands and a different client surface. Treat every 8 claim as preview until 8.0 is stable and the project has upgraded.

## Workflow

1. **Discover.** Complete the table above. Name the installed Prisma major, generator, engine/adapter, database provider and migration mode. If the database provider or migration owner cannot be established, report `blocked`.
2. **Establish ownership.** Identify the system of record, who may change schema, and whether each environment uses reviewed migrations or `db push`. Production must use reviewed migrations.
3. **Reproduce.** Capture the failing query, migration or process behavior. Enable query logging only in a safe environment and redact parameters and personal data.
4. **Classify and route.** Use the matrix below; load the minimum set. Do not load all children for a family-level question.
5. **Change minimally.** Prefer a schema, index or query-shape fix over raw SQL. Prefer a reviewed migration over an ad-hoc push. Never run a destructive migration or `db push --accept-data-loss` against production without explicit approval and a restore plan.
6. **Verify.** Run the project's typecheck plus `prisma validate`, `prisma generate`, migration status and targeted tests. For query changes, record query count and inspect SQL or a plan.
7. **Report.** State versions, commands, evidence, remaining risk, and what was not exercised (production-scale locking, failover, provider-specific behavior).

### Child selection

| Child | Select when | Do not select when |
|---|---|---|
| `prisma-schema` | Modeling, types, IDs, relations, referential actions, constraints, indexes, mappings, generation. | The schema is fixed and only query shape is in question. |
| `prisma-queries` | Projection, relation loading, filters, pagination, transactions, raw SQL, N+1. | The problem is migration history, pooling or client lifecycle. |
| `prisma-migrations` | Dev/prod command choice, shadow database, drift, baselining, expand/contract, backfills, recovery. | The task is runtime pooling or query design. |
| `prisma-operations` | Pooling, serverless, client lifecycle, deployment, engine/adapter and version upgrades, error-code triage. | A schema or query decision with no runtime component. |

## Correctness, security, performance and operability

### Correctness

- One schema and one migration tool own the database. A second path (`db push`, manual DDL) creates drift that later migrations encode incorrectly.
- A migration that has run anywhere is immutable. Fix forward with a new migration; never edit applied SQL.
- Generated types are compile-time only. They do not prove constraints, row counts, tenant scope or query count.
- Prisma defaults are not domain decisions: check referential actions, nullability and unique scope explicitly.
- Keep `prisma` and `@prisma/client` on the same version, and regenerate after every schema change. Commit the generated output or generate deterministically in CI, never both by accident.
- Read the generated SQL for any hot path or surprising relation load. The ORM API is not the execution plan.

### Security

- Keep the datasource URL in environment or secret storage, never in the schema, repository or logs.
- Use a least-privilege application role; run migrations with a separate role that can alter schema.
- Prisma does not enforce authorization or tenant isolation. Put the owner/tenant predicate in every query and keep the policy decision at the application boundary.
- Parameterize raw SQL with tagged templates or `Prisma.sql`. Treat `$queryRawUnsafe` and `Prisma.raw` as code review events.
- Select explicit fields so new columns and secrets do not leak into responses or logs.

### Performance

- Query transparency is mandatory: for each changed read path state the query count, selected columns, expected rows and index alignment.
- Avoid deep `include` graphs and offset pagination at depth; prefer projection, bounded pages and a stable unique order.
- Measure pool budget as a shared total across replicas, workers, migration jobs and any pooler. A per-process default is not a capacity plan.
- Keep interactive transactions short. Network calls, file I/O and user think-time inside a transaction hold locks and a connection.
- Version-dependent: relation load strategy, pool defaults, prepared-statement behavior through poolers and engine type differ by major. Verify the installed version.

### Operability

- One client per process is the default. Create it at module scope, not per request; close or drain it on shutdown where the process owns it.
- Run migrations as a controlled job before new code receives traffic, not from every replica at startup.
- Observe query latency, query count, pool wait, active/idle connections, transaction duration, error codes and drift status.
- Pin the Prisma major, Node requirement, adapter and database version in the deployment record.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| `db push` in a shared environment | Schema changed without migration history; next deploy drifts | Stop, diff schema against migrations and live catalog, baseline or write a reviewed migration |
| Destructive migration | Drop/rename/retype applied without expand/contract | Restore or fix forward; never assume rollback |
| Drift | `migrate status` differs from live schema | Reproduce on a copy, reconcile history, then plan a forward migration |
| N+1 | Queries grow with page size | Reshape the read; assert query count |
| Include explosion | Large payload and slow serialization | Narrow projection, bound relations, paginate |
| Long interactive transaction | Pool wait, lock contention, timeouts | Move remote work out; shorten; set `maxWait`/`timeout` deliberately |
| Client per request/reload | Connection count climbs, P2024/P2037 | One module-scoped client; fix hot reload and serverless lifecycle |
| Pooler incompatibility | Prepared statement or session-state errors only through PgBouncer | Use transaction mode correctly, direct URL for CLI, verify adapter behavior |
| Stale generated client | Missing type/field or runtime mismatch after schema change | Regenerate; align packages; rebuild |
| Version skew | `prisma` and client disagree; removed config key ignored | Align versions and read that major's upgrade guide |
| Raw SQL injection | Untrusted interpolation in unsafe methods | Replace with tagged template; add a hostile-input test |
| Authorization assumed | Cross-tenant rows returned | Add tenant predicate and schema-level scoping; test another tenant |

Recovery: stop the destructive or leaking path first. Preserve logs, connection counts and schema evidence. Do not raise pool size, disable a constraint or run `db push` as the first response. If the Prisma major or database provider is unknown, report `blocked` and name the missing fact.

## Verification and completion criteria

- **Discovery record:** Prisma and client versions, generator, adapter/engine, database provider/version, migration mode, runtime shape.
- **Schema:** `prisma format`, `prisma validate`, `prisma generate`, and a typecheck of a representative query.
- **Migration:** `migrate status` on a disposable copy; generated SQL reviewed; old and new code exercised for expand/contract.
- **Query:** query count, selected columns, row counts and index evidence recorded for the changed path.
- **Runtime:** a concurrency test on the deployment shape stays within the pool budget and produces a defined timeout error.
- **Safety:** no destructive command ran against production without explicit approval and a restore path.
- **Honesty:** record commands and observations; mark anything not run as `unverified`. Never claim a check passed unless it ran.

Complete when the stack is named, the correct child set is justified, the change has a verification method, the blast radius is stated, and residual risk is written down.

## Related first-party skills

Load only what the task needs. Batch siblings are ready; planned cross-domain skills are marked `(planned)`.

| Skill | Load when | Boundary |
|---|---|---|
| `prisma-schema` | Schema shape, relations, constraints, indexes, generation | Data model; not query or migration rollout |
| `prisma-queries` | Query API, relation loading, pagination, transactions, raw SQL | Query behavior; not schema design |
| `prisma-migrations` | Applying schema changes, drift, baselining, backfills | Migration mechanics; not runtime pooling |
| `prisma-operations` | Pools, serverless, lifecycle, upgrades, error codes | Runtime and version compatibility |
| `database` | Persistence decisions beyond Prisma | Engine-neutral theory |
| `postgresql` | PostgreSQL types, indexes, plans, locks | Engine depth |
| `typescript` | Generated types, nullability, strictness | Type-level correctness |
| `backend-data-access` | Repository, unit-of-work and DTO boundary | Framework-neutral data-access design |
| `nestjs-persistence` | NestJS provider wiring and lifecycle | Framework integration |
| `security`, `authentication-authorization` | Tenant and field-level access control | Policy, which Prisma will not enforce |
| `database-transactions` (planned), `observability` (planned), `testing` (planned) | Transaction theory, telemetry, test harness | Adjacent depth |

Do not load all children. A schema-only task needs `prisma-schema` and `database`; a production migration review needs `prisma-migrations`, `database` and `devops-deployment`.

## External recommendations

`supabase-postgres` — `supabase/agent-skills`, selector `supabase-postgres-best-practices`, MIT. Optional and disabled by default; relevant only when Supabase is the selected PostgreSQL platform and the task involves its performance or platform behavior. It never overrides Prisma semantics and is not bundled. First-party fallback: this family, `postgresql` and `database`.

## Sources

- Prisma ORM v7 documentation, *Prisma schema overview* (accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/overview
- Prisma ORM v7 documentation, *Generators* (accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/overview/generators
- Prisma ORM v7 documentation, *Config API* (accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference
- Prisma ORM v7 documentation, *Connection pool* (accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
- Prisma ORM v7 documentation, *Connection management* (accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-management
- Prisma ORM v7 documentation, *Error reference* (accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/error-reference
- Prisma releases and upgrade guides (accessed 2026-12-07): https://github.com/prisma/prisma/releases
- npm registry dist-tags for `prisma`, observed 2026-12-07: `latest: 8.0.0-rc.40`, `prev: 7.10.1`.
- PostgreSQL 19 documentation, *Indexes* and *Concurrency Control* (released 2026-11-19; accessed 2026-12-07): https://www.postgresql.org/docs/19/

## Reference map

| File | Load when |
|---|---|
| [Prisma model](references/prisma-model.md) | Establishing architecture, versions, generator/config layout and engine/adapter behavior |
| [Query transparency](references/query-transparency.md) | Enabling logging, reading generated SQL, explaining relation load strategies and diagnosing N+1 |
| [Deployment and pooling](references/deployment-and-pooling.md) | Sizing pools, handling serverless, PgBouncer and client lifecycle |
| [Failure modes](references/failure-modes.md) | Triaging Prisma error codes, drift, pool exhaustion, stale clients and migration failures |
| [Sources and version register](references/sources.md) | Confirming a version-dependent claim and recording what was verified |
