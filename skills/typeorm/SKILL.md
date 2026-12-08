---
name: typeorm
description: "Use when adopting, reviewing or debugging TypeORM in a Node or NestJS service and the task spans entities, queries, transactions, migrations or deployment. Discovers the installed TypeORM major, driver, database version and schema ownership, then routes to the smallest correct child and keeps synchronize, loading strategy and transaction scope explicit."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: typeorm
  category: data-persistence
  kind: framework
---

# TypeORM

## Purpose and activation

Own the end-to-end operating model of TypeORM: how entities are registered, how repositories and the query builder become SQL, how schema changes reach the database, and how the DataSource behaves inside a deployed process. This family states the shared rules and selects the narrowest child instead of re-teaching mapping, query or migration depth.

Activate when:

- a project is adopting TypeORM or reviewing an existing TypeORM data layer;
- the task spans more than one TypeORM area, so the correct child is not obvious;
- a TypeORM service shows N+1 queries, lazy-loading errors, schema drift, pool exhaustion or a risky `synchronize` setting;
- a TypeORM, driver or `@nestjs/typeorm` upgrade may change behavior;
- an agent or developer needs to know which TypeORM command is safe in the current environment.

Deactivate once the task resolves to one concern; load that child directly.

## When not to use

| Concern | Use instead |
|---|---|
| SQL semantics, indexes, plans, isolation, backup | `database`; engine depth in `postgresql`, `mysql` or `sqlite` |
| A specific entity, column, relation or index change | `typeorm-entities` |
| `find`/QueryBuilder shape, N+1, pagination, locking, raw SQL | `typeorm-queries` |
| Generate/review/run/revert a migration, drift, backfills | `typeorm-migrations` |
| NestJS module wiring with no persistence behavior | `nestjs` or `nestjs-persistence` |
| Authorization policy, tenant isolation, field exposure | `security`, `authentication-authorization` |
| A Prisma, Drizzle or SQLAlchemy project | That ORM's family |

## Project discovery

Record evidence before advising. TypeORM behavior changes across majors, and the driver and database matter as much as the ORM.

| Area | Evidence to collect |
|---|---|
| Packages | Exact `typeorm`, driver (`pg`, `mysql2`, `better-sqlite3`, `mongodb`, …), `@nestjs/typeorm` and `reflect-metadata` versions. |
| Config | DataSource file (`data-source.ts`) or `ormconfig`, `entities`/`migrations` globs, `synchronize`, `migrationsRun`, `migrationsTransactionMode`, `logging`, `relationLoadStrategy`, `extra`. |
| Database | Provider and server version, schema, connection limit, replicas, actual catalog. |
| Schema ownership | Whether `synchronize` or reviewed migrations own each environment, and who applies them. |
| Runtime | Long-lived process, container, serverless or NestJS; instance count; shutdown handling. |
| Code shape | Decorator entities, `eager`/`lazy` relations, repository versus QueryBuilder usage, transaction placement. |
| Acceptance | What "done" means: query count, p95 latency, zero drift, migration proven, no pool saturation. |

```bash
node -p "require('typeorm/package.json').version" 2>/dev/null
pnpm list typeorm @nestjs/typeorm pg mysql2 better-sqlite3 --depth 0
rg -n "synchronize|migrationsRun|migrationsTransactionMode|relationLoadStrategy|entities:|migrations:" --glob '*.{ts,js}'
rg -n "createConnection|getRepository\(|DataSource|\.transaction\(|createQueryRunner" . --glob '!node_modules'
```

Version anchors observed 2026-12-08: npm `latest` was TypeORM **1.1.4** (released 2026-12-03). TypeORM **1.0.0** shipped 2026-05-19 and requires **Node.js 20+** (ES2023). A legacy **0.3.x** line remains (0.3.31). Do not present 0.2/0.3 APIs as current: 1.x removed the global `createConnection`/`getRepository` helpers, `ormconfig.env`, and the `sqlite3` driver (use `better-sqlite3`).

### Architecture

| Layer | Role | Consequence |
|---|---|---|
| DataSource | Owns driver, connection pool, metadata, manager and migrations | One initialized instance per process; must be destroyed on shutdown |
| Entity metadata | Decorated classes mapped to tables/relations | Drives both runtime mapping and generated DDL |
| Repository / EntityManager | Find options, save/remove, transactional manager | `save` is find-then-insert/update, not a plain upsert |
| QueryBuilder | Composable SQL with parameters | The API you write is not the SQL that runs; inspect it |
| Migration history | Ordered `up`/`down` classes in the migrations table | Generated SQL is a proposal, never an approved change |
| Driver / database | Executes SQL, owns constraints, locks and plans | TypeORM cannot substitute for DBA review |

## Workflow

1. **Discover.** Complete the table above. Name the installed TypeORM major, driver, database provider and migration mode. If the database provider or schema owner cannot be established, report `blocked`.
2. **Establish ownership.** Confirm which path owns DDL in each environment. Production and shared environments must use reviewed migrations, never `synchronize`.
3. **Reproduce.** Capture the failing query, migration or process behavior. Enable `logging: ["query", "error"]` only in a safe environment and redact parameters and personal data.
4. **Classify and route.** Use the matrix below; load the minimum set.
5. **Change minimally.** Prefer an entity, index or query-shape fix, then a reviewed migration. Never run a destructive migration or `schema:sync` against production without explicit approval and a restore plan.
6. **Verify.** Run the project's typecheck/build, migration status, targeted tests and query-count/SQL inspection; confirm the app starts against the expected schema.
7. **Report.** State versions, DataSource configuration, SQL/plan evidence, migration state and untested paths.

### Child selection

| Child | Select when | Do not select when |
|---|---|---|
| `typeorm-entities` | Columns, keys, relations, cascade, loading declarations, indices, embeddeds or inheritance. | The mapping is settled and only query shape or rollout is in question. |
| `typeorm-queries` | Find options, QueryBuilder, joins, N+1, projections, pagination, transactions or locking. | The problem is DDL or migration history. |
| `typeorm-migrations` | Generation, SQL review, apply/revert, drift, baselining or expand-contract. | The task is runtime query or connection behavior. |

A mapping task needs this family, `typeorm-entities` and `database`; add `typeorm-migrations` when the change will be applied.

## Correctness, security and operations

### Correctness

- One schema owner. A second path (manual DDL, `synchronize`, another tool) creates drift that later migrations encode incorrectly.
- An applied migration is immutable. Fix forward with a new migration; never edit applied history.
- Entity types are compile-time only. They do not prove constraints, row counts, tenant scope or query count.
- TypeORM defaults are not domain decisions: `nullable` defaults differ between columns (`false`) and relations (`true`), `onDelete` defaults to `RESTRICT`, `orphanedRowAction` defaults to `nullify`, and `eager` defaults to `false`. Decide each explicitly.
- In TypeORM 1.x, `where` values of `null`/`undefined` throw by default. Use `IsNull()` or configure `invalidWhereValuesBehavior` deliberately.
- Read the generated SQL for any hot path or surprising relation load.

### Security

- Keep credentials in environment or secret storage, never in the DataSource file, repository or logs.
- Use a least-privilege application role; run migrations with a separate role that can alter schema.
- TypeORM does not enforce authorization. Put the owner/tenant predicate in every find option or QueryBuilder call.
- Parameterize raw SQL. Treat string interpolation into `where`, `having`, `orderBy` and `query()` as a code-review event.
- Never return entities directly from controllers; use DTOs so `select: false`, relations and hashes cannot leak.

### Performance and operations

- The pool is per DataSource; size it against database connection limits and instance count, not per request.
- `eager`/`lazy` relations change every query touching the entity. Prefer explicit `relations` at the call site.
- Initialize the DataSource once at startup and destroy it on shutdown; in NestJS let `TypeOrmModule` manage lifecycle.
- Log query count and latency, pool saturation and migration duration.

## Failure modes and recovery

| Symptom | Likely cause | Recovery |
|---|---|---|
| Data disappeared or columns changed after deploy | `synchronize: true` in a shared environment | Stop, diff entities against the live schema, restore from backup, replace with reviewed migrations |
| `Cannot read property … of undefined` on a relation | Lazy relation accessed after the entity left its context | Load explicitly with `relations`/join, or serialize a DTO inside the context |
| Hundreds of queries per request | Lazy/eager access or per-row relation loads | Log queries, batch with `In`, join deliberately |
| Endpoint slow only at scale | Missing FK/filter index or offset pagination | `EXPLAIN`, add index via entity/migration, keyset pagination |
| Migration generated as drop+add after a rename | Diff-based generation cannot infer intent | Stop, rewrite as a data-preserving rename, test on a copy |
| Pool timeout under load | Too many instances × pool size, leaked QueryRunner | Release runners, size pool, bound transaction time |
| App boots against wrong schema | Migrations not run, drift, or `migrationsRun` races across replicas | Run one controlled migration job, check `migration:show`/`schema:log` |

Report blocked or unverified work explicitly: state what could not be established (version, schema owner, production scale) and what was not exercised.

## Verification and completion criteria

```bash
pnpm exec tsc --noEmit
pnpm exec typeorm migration:show -d src/data-source.ts
pnpm exec typeorm schema:log -d src/data-source.ts
pnpm test
```

Completion requires: the DataSource starts against the expected schema; `schema:log` shows no unexplained drift; the changed path has a test or recorded SQL/query-count evidence; and any unrun check is named as unrun.

## Related first-party skills

- `typeorm-entities`, `typeorm-queries`, `typeorm-migrations` — the three children; select by the matrix above, never all three.
- `database` — schema design, indexes, plans, transactions and provider behavior.
- `database-migrations` and `devops-deployment` — migration safety, job ordering and rollout.
- `database-transactions` — isolation, locking and retry semantics.
- `typescript` and `typescript-contracts` — decorators, strictness, entity typing and DTO boundaries.
- `orm-patterns` and `orm-patterns-mapping`/`orm-patterns-querying`/`orm-patterns-migration` — ORM-neutral reasoning.
- `backend`, `backend-validation`, `nestjs`, `nestjs-persistence` — request lifecycle, validation, DI and module wiring.
- `security`, `authentication-authorization` — tenant filters, field exposure and row authorization.
- `testing`/`testing-integration`, `observability`, `reliability-rollback` — verification, metrics and rollback decisions.

## External recommendations

None. No TypeORM entry exists in `catalog/external-skills.yaml`; use the official TypeORM documentation, the database provider's documentation and the `@nestjs/typeorm` docs. Never install, copy or bundle external skill content.

## Sources

Primary sources checked 2026-12-08: TypeORM 1.x documentation at <https://typeorm.io/docs/>, the 1.0 upgrade guide, the TypeORM releases and changelog, and npm. Exact pages, versions and caveats are recorded in `references/sources.md`.

## Reference map

- `references/typeorm-model.md` — DataSource/entity/repository/migration architecture, driver selection and 0.2/0.3/1.x differences; load when orienting in an unfamiliar project.
- `references/loading-and-sql.md` — eager/lazy loading, `relationLoadStrategy`, find versus QueryBuilder and query-count reasoning; load for N+1 or SQL-transparency questions.
- `references/transactions-and-pooling.md` — transaction scope, isolation, QueryRunner lifecycle and pool sizing; load for consistency or connection-pressure work.
- `references/failure-modes.md` — synchronize, lazy loading, drift, migration and pooling failures with recovery; load when diagnosing an incident.
- `references/sources.md` — official pages, versions and the check date; load when you need provenance or version caveats.
