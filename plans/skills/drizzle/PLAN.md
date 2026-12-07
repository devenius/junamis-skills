---
id: drizzle
status: planned
kind: framework
category: data-persistence
family: drizzle
title: "Use Drizzle ORM and migrations"
updated: 2026-12-07
---

# `drizzle` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Drizzle is a TypeScript ORM/query builder that keeps schema definitions in TypeScript and generates SQL-shaped queries rather than hiding SQL behind an object graph. This family owns the Drizzle operating model: typed schema and relations, query construction and transactions, and `drizzle-kit` migrations across Postgres, MySQL and SQLite dialects. It routes to children and does not duplicate general database or TypeScript guidance.

Drizzle's selling point is transparency, not automatic safety. The developer still chooses joins, indexes, transaction boundaries and migration SQL; a typed query can still be a full table scan or an N+1 loop. The family must preserve the "you are writing SQL with types" mental model.

The children divide the work as follows:

- **Schema:** table/column builders, types, constraints, indexes, relations, inferred types and dialect differences (`drizzle-schema`).
- **Queries:** select/join/where, relational queries, prepared statements, transactions, pooling, raw SQL and query plans (`drizzle-queries`).
- **Migrations:** `drizzle-kit generate`/`migrate`/`push`, SQL review, journal/snapshots, drift, expand-contract and backfills (`drizzle-migrations`).

## Activation boundary

- Positive: adopt or review Drizzle in a TypeScript project, including schema, queries, migrations or dialect choice.
- Positive: a project uses Drizzle and the task spans schema, query and migration concerns, so the right child is unclear.
- Positive: diagnose dialect-specific behavior, typed SQL, `drizzle-kit` drift or a serverless driver limitation.
- Negative: a Prisma, TypeORM or SQLAlchemy project — those families own their abstractions.
- Negative: pure SQL/index/transaction questions with no Drizzle involvement belong to `database`.
- Negative: a framework cache or React data-fetching question with only incidental Drizzle reads belongs to the framework skill.

## Topics to author

- Dialect detection: Postgres, MySQL, SQLite (and libSQL/Turso, PlanetScale, Neon, D1 and other drivers) with their different column types, DDL and transaction capabilities.
- Driver detection: `node-postgres`, `postgres.js`, Neon HTTP, PlanetScale, libSQL, `better-sqlite3`, Bun SQLite, D1; what each supports for transactions, prepared statements and pooling.
- Schema-as-code: single source of truth, inferred types, and the boundary between Drizzle types and runtime validation.
- Query transparency: `.toSQL()`, logging, prepared statements and reading the actual SQL.
- Migration workflow: generated SQL plus snapshots/journal, review, apply and drift.
- Transactions and pooling: driver-dependent behavior, serverless HTTP limitations and connection lifecycle.
- Version discovery: `drizzle-orm`/`drizzle-kit` versions, API changes (relational query builder, relations definitions) and driver compatibility.
- Failure diagnosis: dialect mismatch, missing indexes, N+1, migration journal corruption, `push` drift and transaction-unavailable errors.
- Child selection and composition with `database`, `typescript`, `orm-patterns`, `backend`, `testing`, `security` and `observability`.
- What the family does not duplicate: SQL theory, TypeScript type-system teaching, framework caching and provider administration.

## Likely workflow

1. **Discover.** Identify `drizzle-orm`/`drizzle-kit` versions, dialect and driver, schema location, `drizzle.config.*`, migration folder and how migrations are applied in each environment.
2. **Establish database ownership.** Confirm the system of record, provider/version, connection path (direct, pooler, HTTP) and who reviews DDL.
3. **Reproduce.** Capture the failing query/migration, inspect `.toSQL()` and the database plan, and record row counts and indexes.
4. **Route.** Use the child matrix; load only the needed capability.
5. **Change minimally.** Prefer schema/index/query changes over raw SQL; prefer reviewed migrations over `push` outside local prototyping.
6. **Verify.** Run typecheck, `drizzle-kit check`/`generate` as appropriate, migration status and targeted tests; inspect SQL and query counts.
7. **Report.** State versions, dialect/driver, SQL evidence, migration state and untested paths.

### Child selection matrix

| Child | Select when | Do not select when |
|---|---|---|
| `drizzle-schema` | Tables, columns, types, constraints, indexes, relations or inferred types. | The schema is settled and only query shape or migration rollout is in question. |
| `drizzle-queries` | Select/join/relational queries, transactions, pooling, raw SQL or query plans. | The problem is DDL or migration history. |
| `drizzle-migrations` | `drizzle-kit` generation, SQL review, apply, drift, expand-contract or backfills. | The task is runtime connection or query behavior. |

## Failure modes and safety

- Using `drizzle-kit push` against production; it diffs and applies without a reviewed migration history.
- Dialect mismatch: importing `pg-core` builders for a MySQL/SQLite database or mixing driver packages.
- Assuming transactions exist on an HTTP/serverless driver that does not support them.
- N+1 from relational queries or per-row lookups, masked by convenient APIs.
- Missing foreign-key indexes and unindexed filters; Drizzle will emit the slow SQL faithfully.
- Relation definitions that do not match the actual foreign keys, producing wrong joins or no rows.
- Editing generated migration SQL without updating snapshots/journal, causing future generations to be wrong.
- Drift between the TypeScript schema, migration journal and live database.
- Unbounded `select()` without projection or pagination.
- Raw `sql` interpolation of untrusted values instead of bound parameters.
- Timestamp/timezone and numeric precision mismatches between TypeScript and the database.
- Treating inferred types as runtime validation; external input still needs parsing.
- Connection pool leaks or per-request clients in a long-lived process.
- Stop and report when the dialect, driver or migration ownership cannot be established.

## Evaluation cases

- Activation positive: "Add a `comments` table with relations and a migration to an existing Drizzle/Postgres app" — expects schema, FK/index, relation definitions, generated SQL review and query impact, routed across children.
- Activation positive: "Our Drizzle app works locally on SQLite but fails on Postgres" — expects dialect/driver discovery, column/DDL differences and a migration/test plan.
- Activation negative: "Write a covering index for this SQL" with no Drizzle usage — belongs to `database`.
- Activation negative: "Our Next.js page is stale after revalidation" — belongs to the Next.js caching skill, even if the page queries Drizzle.
- Compatibility: a project on an older `drizzle-orm` with a different relational-query API or an older `drizzle-kit` journal format — expects version discovery before syntax advice.
- Failure/security: a deployment runs `drizzle-kit push` against the production URL — expects a stop, drift/data-loss analysis and a reviewed `generate`+`migrate` path.
- Rubric: names versions, dialect and driver; distinguishes schema/query/migration ownership; shows actual SQL; and covers indexes, transactions and deployment safety.

## Related first-party skills

- `database` — schema design, indexes, plans, transactions, backup and provider behavior.
- `database-migrations` — canonical expand-contract and migration safety.
- `typescript` — inferred types, strictness, `$inferSelect`/`$inferInsert` and runtime boundaries.
- `orm-patterns` — ORM-neutral loading, lifecycle and N+1 reasoning.
- `backend` — request lifecycle, validation and error mapping.
- `testing` — test database, migration tests and query-count assertions.
- `security` / `authentication-authorization` — tenant filters and row-level authorization, which Drizzle does not enforce.
- `observability` — query latency and error metrics.
- `devops-deployment` — migration job ordering and rollout.

Do not load all children. A schema task needs `drizzle-schema` and `database`; a production migration needs `drizzle-migrations`, `database-migrations` and `devops-deployment`.

## External recommendations

`supabase-postgres` — applicable only when the database is Supabase/Postgres and Postgres performance or platform behavior is involved. Optional, disabled by default, never bundled. Official Drizzle documentation remains the primary source.

## Reference topics

- `references/drizzle-model.md` — schema/query/kit architecture, dialect and driver matrix, version differences.
- `references/dialects-and-drivers.md` — type, DDL, transaction and pooling differences per dialect/driver.
- `references/query-transparency.md` — `.toSQL()`, logging, prepared statements and plan review.
- `references/failure-modes.md` — dialect errors, N+1, drift, journal corruption and serverless transaction limits.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- Drizzle documentation, <https://orm.drizzle.team/docs/overview> — schema, queries, relations, transactions, drivers and migrations.
- Drizzle Kit documentation, <https://orm.drizzle.team/docs/kit-overview> — `generate`, `migrate`, `push`, `pull`, `check` and configuration.
- Drizzle releases, <https://github.com/drizzle-team/drizzle-orm/releases> — API changes and version compatibility.
- The database/driver documentation — SQL dialect, transaction support, pooling and type semantics.

Verify the current version, release date and exact documentation path at authoring time. Do not invent URLs, APIs or version claims.

## Legacy knowledge to preserve

None specific; the v1.2.0 baseline had no Drizzle skill. Preserve portable schema, index and migration guidance from `database`; do not import runtime configuration.

## Open questions

- How to present the fast-moving relational-query API without pinning to one version.
- Whether dialect/driver coverage belongs in the family or a shared reference.
