---
id: typeorm-queries
status: planned
kind: capability
category: data-persistence
family: typeorm
title: "Use TypeORM in Node and Nest applications: query builder, transactions and N+1"
updated: 2026-12-07
---

# `typeorm-queries` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own TypeORM data access: repository find options, `QueryBuilder`, joins and relation loading, projections, pagination, N+1, transactions, locking, raw SQL and query-plan review. This capability is responsible for the SQL a TypeORM application actually executes, regardless of how convenient the repository API looks.

It does not own entity mapping (`typeorm-entities`) or migration DDL (`typeorm-migrations`). Its distinctive concerns are the two TypeORM query styles (find options versus QueryBuilder), relation-load strategy, transaction/QueryRunner propagation, and the need to read generated SQL rather than trust the API.

## Activation boundary

- Positive: write or review a `find`/`findOne`/`findAndCount` call, `QueryBuilder` query, join or subquery.
- Positive: diagnose N+1, over-fetching, slow pagination, duplicate rows or a query plan.
- Positive: design a transaction across repositories, choose isolation/locking or debug a connection leak.
- Positive: add parameterized raw SQL for an operation the builder does not express.
- Negative: a missing index or wrong column mapping — start with `typeorm-entities`/`database`.
- Negative: migration generation/apply — `typeorm-migrations`.
- Negative: generic SQL with no TypeORM API involved — `database`.

## Topics to author

- **Find options:** `where`, `relations`, `select`, `order`, `take`/`skip`, `withDeleted`, `cache`, `lock`, nested `where` and operator objects (`In`, `Not`, `IsNull`, `Between`, `Like`, `MoreThan`).
- **QueryBuilder:** `createQueryBuilder`, aliases, `where`/`andWhere` with parameters, `leftJoin`/`innerJoin` and `...AndSelect`, `getMany`/`getOne`/`getRawMany`/`getRawAndEntities`, subqueries, `distinct`, `groupBy`/`having`, `insert`/`update`/`delete`.
- **Relation loading:** explicit `relations`, `leftJoinAndSelect`, `relationLoadStrategy` (`join` versus `query`) where available, nested relations, and N+1 from lazy/eager access.
- **N+1 detection:** query logging, counting queries per request, per-row relation access, batching with `In` and in-memory grouping, and when a join or raw query is simpler.
- **Pagination:** `take`/`skip` behavior with joins, offset cost at depth, keyset pagination with a stable unique order, `findAndCount` cost and duplicate-row handling.
- **Projections:** `select` in find options, partial `QueryBuilder` selects, avoiding entity hydration when only scalars are needed, and `getRawMany` type caveats.
- **Transactions:** `DataSource.transaction`, `QueryRunner` for manual control, propagation of the transactional `EntityManager`, nested transactions/savepoints, isolation levels, retry rules and NestJS integration.
- **Locking and concurrency:** pessimistic read/write locks (`setLock`), optimistic locking via `@VersionColumn`, unique-conflict handling and race conditions.
- **Raw SQL:** parameters (`:name`/`?` according to driver) and why string interpolation is unsafe; mapping raw rows deliberately.
- **Caching:** TypeORM query result cache, its invalidation behavior and why it is not a substitute for a cache design.
- **Streaming/large results:** batching, `stream()`/async iterators where supported, memory limits and export patterns.

## Likely workflow

1. **Discover.** Record TypeORM version, driver/database, entity loading defaults (`eager`/`lazy`) and current logging/pool configuration.
2. **Reproduce.** Enable query logging in a safe environment, capture SQL and parameters (redacted), and count queries per request.
3. **Establish scale.** Record row counts and relation cardinalities; a join that is fine at small scale can explode later.
4. **Inspect the shape.** Look for per-row relation access, `relations` on large graphs, one-to-many joins with `take`/`skip`, missing filters and unbounded results.
5. **Check indexes and plans.** Run `EXPLAIN` on the generated SQL; route missing indexes to `typeorm-entities`/`database`.
6. **Reshape.** Prefer explicit projections and joins or batched `In` queries; use keyset pagination and a unique order; avoid entity hydration for read-only lists.
7. **Set transaction scope.** Wrap the invariant once, pass the transactional manager, keep external calls outside, choose isolation/locking deliberately and bound retries.
8. **Verify.** Assert query counts, result correctness, pagination stability, rollback and concurrent-write behavior; compare latency at the same data volume.
9. **Report.** State the SQL before/after, plan/index evidence, transaction choice and untested paths.

## Failure modes and safety

- N+1 through lazy relations or `find` followed by per-row relation access.
- Eager relations loading large graphs on every query.
- One-to-many joins combined with `take`/`skip`, producing a distinct subquery or incorrect pagination semantics; verify the generated SQL.
- Missing `where` on `update`/`delete` QueryBuilder calls, affecting all rows.
- Offset pagination at depth and non-unique ordering.
- Transactions created per repository call rather than around the invariant; partial writes on failure.
- `QueryRunner` not released, leaking connections until the pool is exhausted.
- Using the global repository inside `DataSource.transaction` instead of the transactional manager, so writes escape the transaction.
- Nested transaction calls assumed to be independent savepoints on every driver.
- Long transactions holding locks while calling external services.
- Raw SQL string interpolation, enabling injection.
- `getRawMany` column-name collisions and type coercion producing wrong objects.
- TypeORM query result cache serving stale data after writes; no invalidation awareness.
- Treating entity types as runtime validation of query input.
- Missing tenant predicates; TypeORM does not enforce row-level authorization.
- `EXPLAIN ANALYZE` on production without approval; it executes the statement.

## Evaluation cases

- Activation positive: "List 30 posts with author and comment count without N+1" — expects projection, join/aggregate or batched strategy, query-count evidence and pagination correctness.
- Activation positive: "Transfer funds between two accounts in a TypeORM service" — expects a single transaction, transactional manager propagation, locking/isolation choice, rollback test and idempotency/retry discussion.
- Activation negative: "Add an index for the posts query" — `typeorm-entities`/`database`.
- Activation negative: "Generate the migration for the new column" — `typeorm-migrations`.
- Compatibility: TypeORM 0.2 versus 0.3+ transaction/DataSource APIs, or a driver without a given relation load strategy — expects version discovery and a compatible query shape.
- Failure/security: a QueryBuilder uses `andWhere(\`email = '${email}'\`)` — expects injection analysis, parameterized rewrite and a hostile-input test.
- Rubric: shows generated SQL, quantifies queries/payload, justifies joins/pagination/transaction scope, checks indexes/plans and notes authorization/tenant filters.

## Related first-party skills

- `typeorm` — family context, versions and child routing.
- `typeorm-entities` — relations, indexes and loading defaults the query depends on.
- `typeorm-migrations` — schema changes required by a query fix.
- `database` — SQL semantics, plans, indexes, isolation and locking.
- `database-transactions` — canonical transaction, isolation and retry guidance.
- `orm-patterns-querying` — N+1, eager loading and batching independent of TypeORM.
- `typescript` — result typing, raw-row types and avoiding `any`.
- `backend` — pagination contracts, validation and error mapping.
- `nestjs` — request-scoped providers and DataSource injection when relevant.
- `testing` — query-count assertions and concurrency tests.
- `observability` — query latency and pool metrics.
- `security` — tenant filters and field exposure.

Do not load all siblings. A slow-read review needs this capability, `database` and `observability`; add `typeorm-entities` only if an index or relation change is needed.

## External recommendations

None. Use official TypeORM query/transaction documentation and the database provider's plan/index documentation.

## Reference topics

- `references/find-vs-querybuilder.md` — capability matrix, generated SQL and when each style is appropriate.
- `references/loading-and-n-plus-one.md` — relation strategies, batching and query-count diagnosis.
- `references/transactions-and-locking.md` — DataSource/QueryRunner scope, isolation, pessimistic/optimistic locking and retries.
- `references/pagination-and-raw-sql.md` — keyset pagination, projections and safe parameterization.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- TypeORM query documentation, <https://typeorm.io/> — find options, QueryBuilder, relations, pagination, transactions, locking and raw SQL.
- TypeORM releases, <https://github.com/typeorm/typeorm/releases> — API and behavior changes.
- The database provider's documentation — `EXPLAIN`, indexes, isolation, locking and parameters.
- NestJS TypeORM integration docs for transaction patterns.

Verify version, release date and exact page path at authoring time. Do not invent APIs, URLs or benchmark claims.

## Legacy knowledge to preserve

None specific; no TypeORM content existed in v1.2.0. Preserve N+1, pagination and transaction reasoning from `orm-patterns`/`database-transactions`; do not duplicate it.

## Open questions

- How to present `relationLoadStrategy` given version availability.
- Whether to recommend TypeORM's query result cache at all, or only document its risks.
