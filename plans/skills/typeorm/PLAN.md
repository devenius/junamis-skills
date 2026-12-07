---
id: typeorm
status: planned
kind: framework
category: data-persistence
family: typeorm
title: "Use TypeORM in Node and Nest applications"
updated: 2026-12-07
---

# `typeorm` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

TypeORM is a TypeScript/JavaScript ORM with decorator-based entities, repositories, a query builder, a DataSource, and migrations for relational databases. This family owns its operating model in Node and NestJS applications: entity mapping and loading, repository/query-builder behavior, transactions and migrations. It routes to children and does not duplicate general database, TypeScript or NestJS guidance.

TypeORM's defaults are unusually easy to misuse: `synchronize: true`, eager relations, lazy `Promise` relations and generated migrations can each hide destructive or expensive behavior. The family must keep schema ownership, SQL output and transaction scope explicit.

The children divide the work as follows:

- **Entities:** decorators, column types, keys, relations, loading (eager/lazy), cascade, inheritance, indices and constraints (`typeorm-entities`).
- **Queries:** repository options, QueryBuilder, joins, N+1, pagination, transactions, locking and raw SQL (`typeorm-queries`).
- **Migrations:** generation, SQL review, apply/revert, drift, expand-contract and production sequencing (`typeorm-migrations`).

## Activation boundary

- Positive: adopt or review TypeORM in a Node/NestJS service, including entities, queries, transactions or migrations.
- Positive: a TypeORM project has N+1 queries, lazy-loading errors, schema drift or a risky `synchronize` setting.
- Positive: the task spans mapping, query and migration concerns and the correct child is unclear.
- Negative: a Prisma, Drizzle or SQLAlchemy project — those families own their abstractions.
- Negative: a pure SQL/index/transaction question with no TypeORM involvement belongs to `database`.
- Negative: NestJS module wiring with no persistence behavior belongs to the NestJS skill.

## Topics to author

- Version discovery: TypeORM version (0.2 versus 0.3+ DataSource API), driver, database provider/version, NestJS integration and `reflect-metadata` setup.
- DataSource lifecycle: initialization, singleton per process, `destroy` on shutdown and test datasources.
- Schema ownership: `synchronize` policy per environment, migration history and who may change DDL.
- Entity transparency: eager/lazy relations, cascade, `select: false`, serialization and the query count they produce.
- Query transparency: repository options versus QueryBuilder, generated SQL, relation load strategy and `EXPLAIN`.
- Transaction scope: `DataSource.transaction`, `QueryRunner`, isolation, locking and Nest request scoping.
- Migration safety: generated SQL review, transaction mode, destructive changes, drift and rollback.
- Failure diagnosis: lazy-relation errors outside a context, N+1, missing indexes, migration drift and pool exhaustion.
- Child selection and composition with `database`, `typescript`, `orm-patterns`, `backend`, `testing`, `security` and `observability`.
- What the family does not duplicate: SQL theory, NestJS DI, framework caching and provider administration.

## Likely workflow

1. **Discover.** Find the DataSource/ormconfig, entity globs, TypeORM and driver versions, `synchronize`/migrations settings, database provider and NestJS module registration.
2. **Establish schema ownership.** Confirm whether migrations or synchronization own the schema in each environment and how the app deploys.
3. **Reproduce.** Capture the failing query/migration, enable query logging in a safe environment, and record row counts and indexes.
4. **Route.** Use the child matrix; load only the needed capability.
5. **Change minimally.** Prefer entity/index/query fixes and reviewed migrations; disable `synchronize` outside local development.
6. **Verify.** Run typecheck/build, migration status, targeted tests and query-count/SQL inspection; confirm the app starts against the expected schema.
7. **Report.** State versions, DataSource configuration, SQL/plan evidence, migration state and untested paths.

### Child selection matrix

| Child | Select when | Do not select when |
|---|---|---|
| `typeorm-entities` | Entity columns, keys, relations, cascade, loading, indices or inheritance. | The mapping is settled and only query shape or migration rollout is in question. |
| `typeorm-queries` | Repository options, QueryBuilder, joins, N+1, pagination, transactions or locking. | The problem is DDL or migration history. |
| `typeorm-migrations` | Generation, SQL review, apply/revert, drift or expand-contract. | The task is runtime query or connection behavior. |

## Failure modes and safety

- `synchronize: true` in production or shared environments; TypeORM may drop/alter columns based on entity drift.
- Lazy relations accessed after the entity leaves its loading context, causing `Promise`/`undefined` errors or extra queries.
- Eager relations creating recursive graphs, huge payloads and N+1 or cartesian joins.
- Cascade settings deleting or updating more rows than intended.
- N+1 from `find` plus per-row relation access or nested lazy loads.
- Generated migrations accepted without review, including destructive rename-as-drop-add.
- `migration:revert` assumed to restore data; down migrations often only reverse DDL.
- Missing indexes on foreign keys and filters; the query builder emits the slow SQL faithfully.
- `take`/`skip` combined with joins producing surprising subqueries or row multiplication.
- Transactions opened per repository call instead of around the invariant, or created inside a loop.
- `QueryRunner` not released, leaking connections.
- Raw SQL built by string concatenation, enabling injection.
- Connection pool settings that ignore instance count; TypeORM's pool is per DataSource.
- Entity classes serialized directly to JSON, leaking password hashes, relations or circular structures.
- Stop and report when the TypeORM version or schema ownership cannot be established.

## Evaluation cases

- Activation positive: "Add a `Comment` entity with author/post relations and a migration to a NestJS/TypeORM app" — expects entity mapping, FK/index, relation loading choice, generated SQL review and app wiring.
- Activation positive: "Our TypeORM endpoint issues hundreds of queries per request" — expects eager/lazy analysis, query logging, join/batch strategy and query-count evidence.
- Activation negative: "Write a covering index for this SQL" with no TypeORM usage — belongs to `database`.
- Activation negative: "Wire a NestJS provider into a module" with no persistence behavior — belongs to the NestJS skill.
- Compatibility: a project on TypeORM 0.2 `createConnection` or an older driver without `relationLoadStrategy` — expects version discovery and a compatible approach.
- Failure/security: production config has `synchronize: true` — expects a stop, diff/blast-radius analysis and a migration-based replacement.
- Rubric: names TypeORM/driver/database versions, schema ownership and loading strategy; shows generated SQL; covers indexes, transactions and migration safety.

## Related first-party skills

- `database` — schema design, indexes, plans, transactions and provider behavior.
- `database-migrations` — canonical expand-contract and migration safety.
- `database-transactions` — isolation, locking and retry semantics.
- `typescript` — decorators, strictness, entity typing and serialization boundaries.
- `orm-patterns` — ORM-neutral lifecycle, loading and N+1 reasoning.
- `backend` — request lifecycle, validation and error mapping.
- `nestjs` — module/DI wiring only; persistence behavior stays here.
- `testing` — test DataSource, migrations and query-count assertions.
- `security` / `authentication-authorization` — tenant filters, field exposure and row-level authorization.
- `observability` — query latency, pool saturation and error metrics.
- `devops-deployment` — migration job ordering and rollout.

Do not load all children. An entity task needs `typeorm-entities` and `database`; a production migration needs `typeorm-migrations`, `database-migrations` and `devops-deployment`.

## External recommendations

None. Use official TypeORM documentation, the database provider's docs and the NestJS integration docs. No external skill is bundled.

## Reference topics

- `references/typeorm-model.md` — DataSource/entity/repository/migration architecture and version differences.
- `references/loading-and-sql.md` — eager/lazy, relation load strategy, QueryBuilder output and query counts.
- `references/transactions-and-pooling.md` — transaction scope, locking, QueryRunner and pool lifecycle.
- `references/failure-modes.md` — synchronize, lazy loading, N+1, drift and migration failures.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- TypeORM documentation, <https://typeorm.io/> — entities, relations, repositories, QueryBuilder, transactions, migrations and DataSource.
- TypeORM releases, <https://github.com/typeorm/typeorm/releases> — version behavior and breaking changes.
- NestJS TypeORM integration documentation — module registration and DataSource injection.
- The database provider's documentation — SQL semantics, indexes, locking and pooling.

Verify the current version, release date and exact documentation path at authoring time. Do not invent URLs, decorators or version claims.

## Legacy knowledge to preserve

None specific; the v1.2.0 baseline had no TypeORM skill. Preserve portable schema, index and migration guidance from `database`/`database-migrations`; do not import runtime configuration.

## Open questions

- How much 0.2 compatibility to cover versus requiring the 0.3+ DataSource API.
- Whether NestJS request-scoped transaction patterns belong here or in the NestJS skill.
