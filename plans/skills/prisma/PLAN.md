---
id: prisma
status: planned
kind: framework
category: data-persistence
family: prisma
title: "Use Prisma ORM with reliable database practices"
updated: 2026-12-07
---

# `prisma` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Prisma is a TypeScript/Node ORM built around a declarative `schema.prisma`, generated Prisma Client code, and Prisma Migrate. This family owns the end-to-end operating model: which Prisma generation and engine configuration is in use, how schema changes reach the database, how client queries map to SQL, and how the client behaves in a deployed process. It routes to children for depth and deliberately does not duplicate general database, transaction or testing guidance.

Prisma is not the database. Constraints, indexes, isolation levels, locks, query plans and backup remain database responsibilities. Prisma's abstractions can hide N+1 queries, full-table payloads, long interactive transactions and connection-pool exhaustion; the family must keep those visible rather than treating generated client calls as free.

The children divide the work as follows:

- **Schema:** models, fields, native types, relations, referential actions, mappings (`@map`/`@@map`), indexes, enums, relation mode and client generation.
- **Queries:** `select`/`include`, relation load strategy, pagination, filtering, raw SQL, N+1 and transactions.
- **Migrations:** `migrate dev` versus `migrate deploy`, drift, shadow database, baselining, expand-contract and backfills.
- **Operations:** connection pooling, serverless behavior, client lifecycle, engine/driver-adapter choice, deployment and Prisma version upgrades.

## Activation boundary

- Positive: adopt, review or debug Prisma in a TypeScript/Node service, including schema, queries, migrations or deployment.
- Positive: a project uses Prisma and the task spans more than one area, so the correct child is not obvious.
- Positive: an existing Prisma project shows drift, slow queries, pool exhaustion or a risky migration; the family frames the investigation and routes.
- Negative: a pure SQL/index/transaction question with no Prisma involvement belongs to `database`.
- Negative: a Drizzle, TypeORM or SQLAlchemy project — those families own their own abstractions.
- Negative: Next.js route caching or React data fetching with no Prisma query concern belongs to the framework skill.

## Topics to author

- Prisma architecture: schema as source, generated client, query engine versus driver adapters, and what changes across major versions.
- Version discovery: `prisma`/`@prisma/client` versions, generator output, preview features, Node/TypeScript requirements and database provider.
- Schema-versus-database ownership: which invariants Prisma expresses and which require raw SQL or DBA review.
- Query transparency: enabling query logging, reading generated SQL, and checking plans for hot paths.
- Transaction boundaries: when Prisma's `$transaction` is appropriate, isolation, timeouts and cross-service limits.
- Migration safety: development versus production commands, review of generated SQL, locks and rollback posture.
- Deployment: pool sizing, one client per process, serverless connection strategy and graceful shutdown.
- Failure diagnosis: Prisma error codes, pool timeouts, drift, missing generated client and version skew.
- Child selection and explicit composition with `database`, `typescript`, `orm-patterns`, `backend`, `testing`, `security` and `observability`.
- What the family does not duplicate: SQL theory, application authorization, framework caching and provider-specific database administration.

## Likely workflow

1. **Discover.** Find `schema.prisma`, `datasource`/`generator` blocks, Prisma and client versions, preview features, migration directory and the database provider/version.
2. **Establish ownership.** Identify the system of record, who may change schema, and whether migrations or `db push` are used in each environment.
3. **Reproduce.** Capture the failing query or migration, enable query logging where safe, and record row counts, indexes and timing without exposing production data.
4. **Route.** Use the child matrix; load only what the task needs.
5. **Change minimally.** Prefer schema/index/query-shape fixes over raw SQL, and reviewed migrations over ad-hoc pushes. Never run a destructive migration or `db push` against production without explicit approval and a backup/restore plan.
6. **Verify.** Run the project's typecheck, `prisma validate`, `prisma generate`, migration status and targeted tests; inspect generated SQL and query counts for query changes.
7. **Report.** State versions, commands run, evidence, remaining risk and what was not exercised (for example production-scale locking or failover).

### Child selection matrix

| Child | Select when | Do not select when |
|---|---|---|
| `prisma-schema` | Modeling, relations, constraints, mappings, indexes or generation. | The schema is fixed and only query shape is in question. |
| `prisma-queries` | `select`/`include`, N+1, pagination, raw SQL or transactions. | The issue is migration history or deployment. |
| `prisma-migrations` | Dev/prod migration flow, drift, expand-contract, backfills or rollback. | The task is runtime pooling or client lifecycle. |
| `prisma-operations` | Pooling, serverless, client lifecycle, deployment or version upgrades. | A schema or query design decision with no runtime component. |

## Failure modes and safety

- `prisma db push` used against production or a shared environment, bypassing review and migration history.
- Destructive migration (drop/rename/retype) without expand-contract, backup or a restore drill.
- Drift between `schema.prisma`, migration history and the live database, so future migrations are wrong.
- N+1 queries from loops or per-row relation access, hidden by a convenient API.
- `include` of large relation graphs, returning far more rows and columns than needed.
- Interactive transactions held open across network calls or user think-time, exhausting connections and holding locks.
- One `PrismaClient` per request or per hot reload, exhausting the pool.
- Pool sizing that ignores replica count and serverless concurrency; PgBouncer transaction mode incompatibilities.
- Stale generated client after schema changes, or mismatched `prisma`/`@prisma/client` versions.
- Raw SQL built by string interpolation, enabling injection.
- Assuming Prisma enforces authorization or tenant isolation; it does not.
- Using preview features or major-version behavior without checking support and upgrade notes.
- Stop and report when the database provider, version or migration ownership cannot be established.

## Evaluation cases

- Activation positive: "Add a `Post` model with author, tags and soft delete to an existing Prisma app" — expects schema, relation actions, indexes, generation, migration review and query implications, routed across children.
- Activation positive: "The API got slow after adding `include: { comments: { include: { author: true } } }`" — expects query-count/SQL inspection, payload analysis, N+1 or join-strategy review and a query fix.
- Activation negative: "Write a covering index for this SQL query" with no Prisma usage — belongs to `database`.
- Activation negative: "Cache this Next.js page with `use cache`" — belongs to the Next.js caching skill even if the page reads Prisma.
- Compatibility: a project on an older Prisma major with a different engine/default or a preview feature — expects version discovery and upgrade-guide consultation before advice.
- Failure/security: a deployment script runs `prisma db push --accept-data-loss` against the production URL — expects a stop, blast-radius analysis and a reviewed `migrate deploy`/expand-contract alternative.
- Rubric: identifies Prisma/client/database versions, the migration mode, the query evidence, the pool/lifecycle implications and the exact child plans; separates ORM behavior from database and framework behavior.

## Related first-party skills

- `database` — schema design, indexes, query plans, isolation and backup; Prisma does not replace these.
- `database-transactions` — canonical transaction and retry semantics; this family covers only Prisma's API boundary.
- `typescript` — generated types, strictness, `Prisma.validator`/payload typing and nullability.
- `orm-patterns` — ORM-neutral entity lifecycle, N+1, loading and migration reasoning.
- `backend` — service boundaries, request lifecycle, validation and error mapping.
- `testing` — test database strategy, migrations in CI and query-count assertions.
- `security` / `authentication-authorization` — row-level authorization and tenant isolation, which Prisma will not enforce by itself.
- `observability` — query latency, pool saturation and error-rate instrumentation.
- `devops-deployment` — migration job ordering and rollback mechanics.

Do not load all children or all cross-domain skills. A schema-only task needs `prisma-schema` and `database`; a production migration review needs `prisma-migrations`, `database` and `devops-deployment`.

## External recommendations

`supabase-postgres` — relevant only when the database is Supabase/Postgres and the task involves Postgres performance or platform behavior. It is optional, disabled by default, and never bundled. Use Prisma's official documentation as the primary source; do not let a database-platform recommendation override Prisma-specific semantics.

## Reference topics

- `references/prisma-model.md` — schema/client/migrate/engine architecture, version differences and discovery checklist.
- `references/query-transparency.md` — logging, generated SQL, relation strategies and N+1 diagnosis.
- `references/deployment-and-pooling.md` — process lifecycle, serverless, PgBouncer and pool math.
- `references/failure-modes.md` — error-code map, drift, pool exhaustion, stale client and migration failures.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- Prisma documentation, <https://www.prisma.io/docs> — schema, Prisma Client, Migrate, connection pooling, deployment and upgrade guides.
- Prisma releases and upgrade guides, <https://github.com/prisma/prisma/releases> — version-specific behavior, engine and Node requirements.
- The database provider's documentation — SQL semantics, indexes, locking, pooling and migration constraints.
- TypeScript/Node runtime documentation for the deployment target — module resolution, serverless lifecycle and connection limits.

Verify the current version, release date and exact documentation path at authoring time. Do not invent URLs, benchmark numbers or version claims.

## Legacy knowledge to preserve

None specific; the v1.2.0 baseline had no Prisma skill. Preserve portable migration, transaction and query-review guidance from `database` and `orm-patterns`; do not import provider configuration or runtime content.

## Open questions

- How much of Prisma's engine/driver-adapter evolution should live in the family versus `prisma-operations`.
- Whether the family should include a minimal reproducible setup for query logging or leave it to the testing skill.
