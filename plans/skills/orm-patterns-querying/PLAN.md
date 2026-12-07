---
id: orm-patterns-querying
status: planned
kind: capability
category: data-persistence
family: orm-patterns
title: "Use ORMs without hiding database behavior: N+1, eager loading, batching and transactions"
updated: 2026-12-07
---

# `orm-patterns-querying` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the ORM-neutral query model: generated SQL, N+1 detection, eager versus lazy versus explicit loading, join versus separate-query strategies, batching, projections, pagination, transaction scope and the raw-SQL escape hatch. It explains how to diagnose and fix query behavior in any ORM while naming the concrete tool's mechanism.

It does not own the specific query API (`prisma-queries`, `drizzle-queries`, `typeorm-queries`, `sqlalchemy-queries`), the mapping (`orm-patterns-mapping`) or migration DDL (`orm-patterns-migration`). Its distinctive value is a repeatable diagnostic method: count queries, read SQL, check the plan, then reshape.

## Activation boundary

- Positive: an endpoint is slow or issues too many queries, and the cause is ORM loading rather than a missing index.
- Positive: choose eager, lazy, explicit or batched loading for a relation graph.
- Positive: decide where a transaction boundary belongs for a multi-step operation.
- Positive: review generated SQL or add a raw query because the ORM cannot express the operation efficiently.
- Negative: the concrete ORM's API syntax is the question — route to that ORM's query child.
- Negative: index/plan-only work with no ORM layer — `database`/`database-performance`.
- Negative: entity lifecycle/detached-state questions — `orm-patterns-mapping`.

## Topics to author

- **Query counting:** one query per request versus per row, logging/metrics, instrumentation at the driver/ORM layer and assertions in tests.
- **N+1 patterns:** lazy relation access in loops, serialization triggers, per-row lookups by ID, and hidden helpers that query.
- **Loading strategies:** lazy, eager, explicit include/select, join-based, separate-query/batch (`selectin`-style), and their row-multiplication and round-trip tradeoffs.
- **Batch loading:** `IN`/`ANY` queries, grouping in memory, DataLoader-style deduplication and chunk-size limits.
- **Projections:** selecting only needed columns, avoiding entity hydration and preventing sensitive-field exposure.
- **Joins:** one-to-many multiplication, `distinct`/`unique` requirements, nested eager joins and cartesian products.
- **Pagination:** offset versus keyset, stable ordering, total counts and deep-page cost.
- **Transaction boundaries:** unit of work around the invariant, isolation, lock duration, retries and keeping network calls outside.
- **Concurrency:** optimistic/pessimistic locking, lost updates and retryable conflicts.
- **Raw SQL:** when the ORM query is the wrong tool, parameterization, mapping results and transaction/session participation.
- **Plans and indexes:** reading `EXPLAIN`, identifying missing/incorrect indexes and handing that back to `database`.
- **Caching interaction:** why caching an N+1 does not fix it, and how query-result caches go stale.

## Likely workflow

1. **Name the stack.** ORM/version, database, framework, sync/async and transaction model.
2. **Reproduce and count.** Capture the request's SQL with parameters redacted; count statements and rows returned. Do not optimize by intuition.
3. **Locate the multiplication.** Find loops, lazy access, serialization and per-row lookups; map each to a query.
4. **Inspect the SQL.** Look for `SELECT *`, missing predicates, duplicate parent rows, nested loops and offset pagination.
5. **Check indexes/plans.** Run `EXPLAIN` on representative data. If the index is missing, fix the schema or send it to `database`.
6. **Reshape the load.** Prefer explicit projection plus a join or a batched separate query; use `distinct`/`unique` correctly; batch by bounded chunks.
7. **Set the transaction.** Wrap the invariant once, use the same session/transaction, choose isolation/locking and bound retries.
8. **Verify.** Assert query count, result correctness/uniqueness, pagination stability and behavior under concurrency; compare latency at the same volume.
9. **Report.** State before/after query counts, SQL/plan evidence and what remains unverified.

## Failure modes and safety

- Optimizing without measuring; the real cost is a missing index or a serialization loop, not the ORM.
- N+1 hidden inside a serializer, template, accessor or "helper" that queries per row.
- Eager-loading a deep graph, causing cartesian products and duplicate rows; missing `distinct`/`unique` semantics.
- `select *`/entity hydration for read-only lists, wasting IO and memory.
- Offset pagination at depth or ordering without a unique tiebreaker.
- Batch `IN` lists with thousands of IDs, hitting parameter limits or plan regressions.
- A transaction opened per repository call, leaving multi-step writes partly committed.
- Long transactions holding locks while calling external services.
- Retrying non-retryable errors or retrying without rollback.
- Raw SQL that bypasses the session/transaction or uses string interpolation.
- Caching a query result without an invalidation strategy; stale data and hidden N+1 return later.
- Assuming every ORM supports the same loading option or interactive transaction; check the version/driver.
- Treating `EXPLAIN` estimates as proof without `ANALYZE` on a safe copy.

## Evaluation cases

- Activation positive: "The order list endpoint takes 2 seconds and makes 300 queries" — expects query counting, N+1 localization, a batched/join fix, index/plan check and a query-count assertion.
- Activation positive: "Should we eager-load comments on every post query?" — expects the row-multiplication/payload tradeoff, explicit loading at the call site and a separate-query alternative.
- Activation negative: "Write the Prisma `include` syntax" — `prisma-queries`.
- Activation negative: "Add a composite index" with no ORM loading issue — `database`.
- Compatibility: an ORM/driver without interactive transactions, or an async ORM where lazy loading is unavailable — expects discovery and a different loading/transaction shape.
- Failure/security: a lazy relationship loads a tenant's data during serialization after authorization was checked on the parent only — expects an authorization/loading-boundary finding and explicit scoped queries.
- Rubric: quantifies queries/rows, shows SQL and plan evidence, chooses a loading/batching strategy with tradeoffs, and defines transaction and verification boundaries.

## Related first-party skills

- `orm-patterns` — domain model and child routing.
- `orm-patterns-mapping` — lifecycle, identity and relationship ownership that constrain loading.
- `orm-patterns-migration` — schema/index changes needed by a query fix.
- `database` / `database-performance` — indexes, plans, statistics and query tuning.
- `database-transactions` — transaction, isolation, locking and retry semantics.
- `backend` — request lifecycle, pagination contracts and serialization.
- The concrete ORM query child (`prisma-queries`, `drizzle-queries`, `typeorm-queries`, `sqlalchemy-queries`).
- `testing` — query-count, fixture and concurrency tests.
- `observability` — query latency, count and pool metrics.
- `security` — tenant scoping and field exposure during loading.

Do not load all ORM children. Load the domain, the one concrete ORM child in use and `database` when plans/indexes are in scope.

## External recommendations

None. Use the concrete ORM's documentation and the database's plan/index documentation. No external skill is bundled.

## Reference topics

- `references/n-plus-one.md` — detection, common hiding places and repair patterns.
- `references/loading-strategies.md` — lazy/eager/explicit/join/batch decision table and row-multiplication caveats.
- `references/transactions-and-concurrency.md` — boundaries, isolation, locking and retries across ORMs.
- `references/sql-review.md` — generated SQL, projections, pagination and raw-SQL escape hatches.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- Official ORM documentation for querying/loading in the project: Prisma, Drizzle, TypeORM, SQLAlchemy.
- The database provider's documentation — `EXPLAIN`, indexes, statistics and isolation.
- Use The Index, Luke, <https://use-the-index-luke.com/> — index/plan background.
- Martin Fowler, *Patterns of Enterprise Application Architecture* — Lazy Load and Unit of Work background.

Verify versions, dates and page paths at authoring time. Do not generalize one ORM's loading option to another.

## Legacy knowledge to preserve

None specific; no ORM-pattern content existed in v1.2.0. Preserve portable N+1, pagination and transaction reasoning from `database`/`database-performance`; do not duplicate framework-specific APIs.

## Open questions

- Whether query-count assertions should be mandatory for every list endpoint.
- How to present DataLoader-style batching without implying it is available in every ORM.
