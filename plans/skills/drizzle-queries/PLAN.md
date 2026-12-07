---
id: drizzle-queries
status: planned
kind: capability
category: data-persistence
family: drizzle
title: "Use Drizzle ORM and migrations: typed SQL, transactions, pooling and query plans"
updated: 2026-12-07
---

# `drizzle-queries` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own Drizzle query construction and execution: select/join/where/order/limit, aliases and subqueries, the relational query builder, projections, prepared statements, raw SQL, transactions, connection pooling and reading query plans. This capability is where Drizzle's "typed SQL" claim meets real database behavior.

It differs from generic SQL advice by owning the Drizzle API surface and its dialect/driver constraints: `.toSQL()`, `sql` template parameters, `db.transaction`, HTTP-driver limitations and pool lifecycle. It does not own schema definition (`drizzle-schema`) or migration history (`drizzle-migrations`).

## Activation boundary

- Positive: write or review a Drizzle select/join, relational query, subquery, CTE or upsert.
- Positive: diagnose N+1, over-fetching, missing pagination, slow plans or pool exhaustion in a Drizzle app.
- Positive: choose a transaction boundary or deal with a driver that cannot run transactions.
- Positive: add typed raw SQL for an operation the query builder does not express.
- Negative: a missing index or wrong column type — start with `drizzle-schema`/`database`.
- Negative: generating or applying migrations — that is `drizzle-migrations`.
- Negative: a generic SQL question with no Drizzle API involved belongs to `database`.

## Topics to author

- **Select and projection:** `db.select({...})`, `selectDistinct`, `$dynamic`, selecting only needed columns, nested objects and avoiding `select *`.
- **Filtering:** `eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `inArray`, `notInArray`, `isNull`, `like`/`ilike`, `between`, `and`/`or`/`not`, `exists`, and dialect-specific operators/collation.
- **Joins:** inner/left/right/full joins, aliases (`alias`), self-joins, joining subqueries/CTEs, `.$with`, and row multiplication from one-to-many joins.
- **Relational queries:** `db.query.<table>.findMany({ with, columns, where, orderBy, limit })`, relation depth, generated query count and when core select/join is clearer.
- **Raw SQL:** `sql` tagged templates, `sql.placeholder`, `sql.join`/`sql.raw` distinctions, parameter binding and injection prevention.
- **Pagination:** `limit`/`offset` cost at depth, keyset/cursor predicates with a stable unique order, and total counts.
- **Writes:** `insert().values().returning()`, `onConflictDoUpdate`/`onConflictDoNothing`, `update().set().where().returning()`, `delete`, batch inserts and dialect support.
- **Transactions:** `db.transaction(async (tx) => ...)`, rollback by throwing, nested transactions/savepoints where supported, isolation, and driver limitations (notably HTTP/serverless drivers).
- **Pooling and lifecycle:** `pg.Pool`/`postgres.js` client creation, max connections, idle timeout, per-process singleton, serverless/edge drivers, and `client.end()` on shutdown.
- **Query plans:** `.toSQL()`, logger hooks, `EXPLAIN`/`EXPLAIN ANALYZE` on the database, index alignment and row estimates.
- **Concurrency:** optimistic/pessimistic locking via `for update` where supported, unique-conflict handling and retry boundaries.
- **Streaming/large results:** chunking, `limit`-based export, cursors and memory limits.

## Likely workflow

1. **Discover the stack.** Record `drizzle-orm` version, dialect, driver, pool configuration and whether transactions are supported on the chosen driver.
2. **Read the schema.** Identify relations, keys and indexes; route to `drizzle-schema` if the query needs an index or relation fix.
3. **Write the query with projection.** Select only required columns, push filters and ordering into SQL, and avoid loops that issue per-row queries.
4. **Inspect the SQL.** Use `.toSQL()`/logging and confirm parameter binding; check for accidental cross joins, missing predicates and unbounded results.
5. **Check the plan.** Run `EXPLAIN` on representative data; confirm index use and row estimates. If the plan is wrong, fix indexes or query shape rather than adding caching.
6. **Set the transaction boundary.** Use `db.transaction` only for a real invariant, keep it short, choose isolation, and handle retryable conflicts with bounded retry.
7. **Verify.** Test result correctness, pagination boundaries, conflict handling, rollback and pool behavior under concurrency; assert query counts for list endpoints.
8. **Report.** State the SQL, plan/index evidence, transaction/isolation choice and driver limitations.

## Failure modes and safety

- N+1 from relational queries or a helper that queries per row; total query count grows with page size.
- Joining one-to-many relations and returning duplicate parent rows; use aggregation, `distinct` or separate queries deliberately.
- Missing `where` on `update`/`delete`, affecting every row; require a predicate and test in a transaction.
- Offset pagination at depth, or ordering without a unique tiebreaker.
- Raw `sql.raw()` with interpolated user input; use bound parameters.
- Calling `.toSQL()` and assuming it reflects execution-time parameters or the final plan.
- Using `db.transaction` on an HTTP driver that does not support interactive transactions, or holding a transaction across network calls.
- Assuming nested transaction calls are independent savepoints on every dialect.
- Pool created per request or never closed, exhausting connections.
- `returning()` used on a dialect that does not support it for the operation.
- `onConflictDoUpdate` masking constraint errors or updating unintended rows.
- Timestamp/numeric mode mismatches causing wrong comparisons or precision loss.
- Treating Drizzle's types as runtime validation.
- Missing tenant predicates; Drizzle does not add row-level security.
- `EXPLAIN ANALYZE` run on production without approval; it executes the statement.

## Evaluation cases

- Activation positive: "Return 20 orders with customer name and item count in one or two queries" — expects projection, join/aggregate or batched strategy, query-count evidence and index alignment.
- Activation positive: "Make checkout decrement stock and insert an order atomically on Postgres" — expects `db.transaction`, row locking or conditional update, isolation/retry discussion and rollback verification.
- Activation negative: "Add an index for the orders query" — `drizzle-schema`/`database`.
- Activation negative: "Our migration journal is out of sync" — `drizzle-migrations`.
- Compatibility: a Neon HTTP/edge or D1 driver without interactive transactions — expects driver discovery and an alternative design rather than a transaction that fails at runtime.
- Failure/security: `db.delete(users).where(sql.raw(\`id = ${id}\`))` — expects injection analysis, parameterized rewrite and a test with hostile input.
- Rubric: shows actual SQL, selects only needed data, justifies joins/pagination/transactions, checks indexes/plans and names the driver's transaction/pooling limits.

## Related first-party skills

- `drizzle` — family context, versions, dialect/driver discovery.
- `drizzle-schema` — tables, relations and indexes the query depends on.
- `drizzle-migrations` — migration changes required by a query fix.
- `database` — SQL semantics, plans, indexes, isolation and locking.
- `database-transactions` — canonical transaction and retry guidance.
- `orm-patterns-querying` — N+1, eager loading and batching independent of Drizzle.
- `typescript` — query result typing and avoiding `any`.
- `backend` — pagination contracts, validation and error mapping.
- `testing` — query-count assertions and concurrency tests.
- `observability` — query latency and error metrics.
- `security` — tenant filters and field exposure.

Do not load all siblings. A slow-read review needs this capability, `database` and `observability`; add `drizzle-schema` only if an index or relation change is needed.

## External recommendations

None specific. `supabase-postgres` from the parent family applies only to Supabase/Postgres performance work; optional and never bundled.

## Reference topics

- `references/query-patterns.md` — select/join/relational/CTE/pagination recipes with query-count expectations.
- `references/transactions-and-drivers.md` — transaction support by driver, isolation, retries and serverless constraints.
- `references/raw-sql-and-safety.md` — `sql` templates, placeholders, injection prevention and typing.
- `references/pooling-and-plans.md` — pool lifecycle, `.toSQL()`, logging and `EXPLAIN`.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- Drizzle query documentation, <https://orm.drizzle.team/docs/overview> — select, joins, relational queries, transactions, prepared statements and raw SQL.
- Drizzle driver documentation — transaction and pooling support per driver.
- Drizzle releases, <https://github.com/drizzle-team/drizzle-orm/releases> — query API changes.
- The database provider's documentation — `EXPLAIN`, indexes, isolation, locking and prepared statements.

Verify version, release date and exact page path at authoring time. Do not invent APIs, URLs or benchmark claims.

## Legacy knowledge to preserve

None specific; no Drizzle content existed in v1.2.0. Preserve N+1, pagination and transaction reasoning from `orm-patterns`/`database-transactions`; do not duplicate it.

## Open questions

- How to document the relational-query builder across versions without stale API claims.
- Whether to require `.toSQL()` evidence for every query change or only list/hot-path queries.
