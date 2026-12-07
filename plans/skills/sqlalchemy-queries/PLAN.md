---
id: sqlalchemy-queries
status: planned
kind: capability
category: data-persistence
family: sqlalchemy
title: "Use SQLAlchemy with Python data applications: select, transactions, sync or async and loading"
updated: 2026-12-07
---

# `sqlalchemy-queries` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own SQLAlchemy statement execution and loading: 2.0 `select()`, joins, filters, ordering, projections, loader options, pagination, aggregation, transactions/savepoints, raw SQL, pooling and query-plan review, in both sync and async styles. This capability is responsible for the SQL and number of round trips a Python request produces.

It does not own mapping/session configuration (`sqlalchemy-models`) or Alembic (`sqlalchemy-migrations`). Its distinctive concerns are the 2.0 select/execute API, loader-option strategy (`selectinload`, `joinedload`, `raiseload`), the async no-implicit-IO rule, and the fact that SQLAlchemy will faithfully execute an N+1 or full-table scan.

## Activation boundary

- Positive: write or review a `select()`/`Session.execute` query, join, subquery, CTE or aggregate.
- Positive: diagnose N+1, duplicate rows from joined eager loading, over-fetching or a slow plan.
- Positive: choose loader options, pagination, `yield_per`/streaming or batching.
- Positive: design a transaction/savepoint, isolation/locking or retry boundary.
- Positive: add parameterized `text()` SQL or tune the connection pool.
- Negative: a missing index or wrong mapping — start with `sqlalchemy-models`/`database`.
- Negative: Alembic revision generation/apply — `sqlalchemy-migrations`.
- Negative: generic SQL with no SQLAlchemy API involved — `database`.

## Topics to author

- **2.0 select API:** `select()`, `where`, `join`/`outerjoin`, `order_by`, `limit`/`offset`, `distinct`, `group_by`/`having`, `func`, `case`, `exists`, CTEs (`cte()`), subqueries, `union`/`intersect`.
- **Execution:** `session.execute`, `scalars()`, `scalar_one`, `scalar_one_or_none`, `scalars().all()`, `unique()`, `Result` consumption and streaming.
- **Projections:** selecting columns/ORM entities, `load_only`, `defer`, `with_expression`, `Bundle`/`tab`, and avoiding entity hydration for read-only lists.
- **Loading options:** `selectinload`, `joinedload`, `subqueryload`, `immediate`, `raiseload`, `lazy="raise"`, nested options and the row-multiplication/`unique()` requirement for joined eager loads.
- **N+1 detection:** SQL echo/logging, counting statements per request, lazy relationship access, batching with `in_`, and when a join or separate `selectinload` is better.
- **Pagination:** offset cost at depth, keyset/cursor predicates with a stable unique order, `count()` cost and `yield_per` for large scans.
- **Transactions:** `Session.begin`, commit/rollback boundaries, `begin_nested` savepoints, autobegin, isolation levels, `with_for_update`, retry on serialization/deadlock and keeping external calls outside.
- **Async:** `AsyncSession`/`async_sessionmaker`, `await session.execute`, no lazy IO outside awaited calls, `run_sync` escape hatches and avoiding sync engines in async code.
- **Raw SQL:** `text()` with `bindparam`, `text().columns()`, parameter dictionaries and why f-string interpolation is unsafe; `literal_column`/`column` risks.
- **Pooling:** `create_engine` pool sizing (`pool_size`, `max_overflow`, `pool_timeout`, `pool_pre_ping`, `pool_recycle`), `NullPool` and PgBouncer, connection leaks and `engine.dispose()`.
- **Plans and caching:** `EXPLAIN`, index alignment, SQLAlchemy compiled-SQL caching (not result caching), and why the ORM query cache is not a data cache.
- **Bulk operations:** `insert().values()`/`execute` many, `insert().returning()`, `update`/`delete` with predicates, ORM bulk patterns and their session implications.

## Likely workflow

1. **Discover.** Record SQLAlchemy/driver versions, sync or async, engine/pool config, mapping `lazy` defaults and query logging.
2. **Reproduce.** Enable `echo`/logging in a safe environment, capture compiled SQL with bound parameters (redacted), and count statements per request.
3. **Establish scale.** Record row counts and relation cardinalities; a lazy loop that is invisible at 20 rows fails at 20,000.
4. **Inspect the shape.** Look for per-row relationship access, joined eager loads without `unique()`, `select *` entity hydration, missing filters and offset pagination at depth.
5. **Check indexes and plans.** Run `EXPLAIN` on the compiled SQL; route missing indexes to `sqlalchemy-models`/`database`.
6. **Reshape.** Use explicit loader options, projections/`load_only`, keyset pagination and batched `in_` queries; reserve `yield_per` for genuine streaming.
7. **Set transaction scope.** Use `Session.begin`/explicit commit around the invariant, pass the same session, choose isolation/locking deliberately and bound retries.
8. **Verify.** Assert statement counts, result correctness/uniqueness, pagination boundaries, rollback and concurrent-write behavior; compare latency at the same data volume.
9. **Report.** State compiled SQL, plan/index evidence, transaction/isolation choice, async constraints and untested paths.

## Failure modes and safety

- N+1 from lazy relationships, including access during Pydantic serialization after the query.
- `joinedload` on a collection without `unique()`, raising or returning duplicate entities.
- `selectinload` on a huge result set issuing very large `IN` lists.
- Entity hydration for large read-only exports; memory and identity-map growth.
- Offset pagination at depth and ordering without a unique tiebreaker.
- `Session.execute(select(...))` consumed incorrectly (`scalars()` missing), producing wrong result types.
- Long transactions holding locks while calling external services or waiting on user input.
- `begin_nested` assumed to be an independent transaction on every driver.
- Retrying non-retryable errors or retrying inside an aborted transaction without rollback.
- Lazy loading under `AsyncSession` raising `MissingGreenlet`; adding sync escape hatches that block the loop.
- Raw SQL built with f-strings or `text()` interpolation, enabling injection.
- Pool sized per worker without multiplying by process/worker count, exhausting the database.
- `pool_pre_ping` absent, so stale connections fail after a database restart.
- Treating SQLAlchemy's compiled-statement cache as a data cache.
- Missing tenant predicates; the ORM does not enforce row-level authorization.
- `EXPLAIN ANALYZE` on production without approval; it executes the statement.

## Evaluation cases

- Activation positive: "Return 50 orders with customer and item count without N+1" — expects projection/loader strategy, statement-count evidence, `unique()` where needed and pagination correctness.
- Activation positive: "Move an endpoint from sync to `AsyncSession` and fix the loading errors" — expects async session setup, explicit loader options, no implicit IO, and a test that exercises serialization.
- Activation negative: "Add an index for the orders query" — `sqlalchemy-models`/`database`.
- Activation negative: "Generate the Alembic revision" — `sqlalchemy-migrations`.
- Compatibility: SQLAlchemy 1.4 `Query` style, a sync-only driver, or SQLite/Postgres differences in locking/returning — expects version/dialect discovery and a compatible approach.
- Failure/security: `session.execute(text(f"SELECT * FROM users WHERE email = '{email}'"))` — expects injection analysis, bound-parameter rewrite and a hostile-input test.
- Rubric: shows compiled SQL, quantifies statements/rows, justifies loader options/pagination/transaction scope, checks indexes/plans and names sync/async and pooling constraints.

## Related first-party skills

- `sqlalchemy` — family context, versions, sync/async and child routing.
- `sqlalchemy-models` — mappings, relationships, session scope and indexes the query depends on.
- `sqlalchemy-migrations` — schema changes required by a query fix.
- `database` — SQL semantics, plans, indexes, isolation and locking.
- `database-transactions` — canonical transaction, isolation and retry guidance.
- `orm-patterns-querying` — N+1, eager loading and batching independent of SQLAlchemy.
- `python` — typing, async/await and result handling.
- `backend` — pagination contracts, validation and error mapping.
- `testing` — statement-count assertions and concurrency tests.
- `observability` — query latency and pool metrics.
- `security` — tenant filters and field exposure.

Do not load all siblings. A slow-read review needs this capability, `database` and `observability`; add `sqlalchemy-models` only if a mapping/index change is needed.

## External recommendations

None. Use official SQLAlchemy ORM query/transaction/async documentation and the database provider's plan/index documentation.

## Reference topics

- `references/select-and-loading.md` — 2.0 select, loader options, projections and N+1.
- `references/transactions-and-async.md` — session/transaction scope, savepoints, isolation, async rules and retries.
- `references/pagination-and-pooling.md` — keyset pagination, streaming, pool sizing and PgBouncer.
- `references/raw-sql-and-plans.md` — bound parameters, compiled SQL and `EXPLAIN`.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- SQLAlchemy ORM querying documentation, <https://docs.sqlalchemy.org/en/20/orm/> — select, loader options, joins, pagination, transactions and async ORM.
- SQLAlchemy core documentation — `select`, `text`, `bindparam`, compiled SQL and result handling.
- SQLAlchemy engine/pool documentation — pool sizing, `pool_pre_ping`, `NullPool` and PgBouncer.
- SQLAlchemy releases, <https://github.com/sqlalchemy/sqlalchemy/releases> — API and behavior changes.
- The database provider's documentation — `EXPLAIN`, indexes, isolation, locking and parameters.

Verify version, release date and exact page path at authoring time. Do not invent APIs, URLs or benchmark claims.

## Legacy knowledge to preserve

None specific; no SQLAlchemy content existed in v1.2.0. Preserve N+1, pagination and transaction reasoning from `orm-patterns`/`database-transactions`; do not duplicate it.

## Open questions

- How much 1.4 `Query` compatibility to document versus requiring 2.0 style.
- Whether pool sizing belongs here or in `sqlalchemy`/operations guidance.
