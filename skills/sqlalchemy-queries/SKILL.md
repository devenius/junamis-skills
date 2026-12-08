---
name: sqlalchemy-queries
description: "Use for SQLAlchemy statement execution and loading in Python: 2.x select(), joins, filters, projections, eager loading (selectinload/joinedload), N+1 diagnosis, aggregation, pagination, streaming, transactions and savepoints, raw text() SQL, connection pooling and query-plan review, in both sync and async sessions. Activate when a SQLAlchemy query is wrong, slow, duplicative or unsafe, or when a transaction boundary must be designed."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: sqlalchemy
  category: data-persistence
  kind: capability
---

# SQLAlchemy queries and transactions

## Purpose and activation

Own the SQL and the number of round trips a Python request produces. SQLAlchemy will faithfully execute an N+1 loop, a full-table scan or an unbounded `IN` list; the ORM does not optimize the statement for you. This capability covers the 2.0-style `select()` API, loader-option strategy, pagination, transaction scope, raw SQL, pooling and plan review in sync and async sessions.

Activate when:

- writing or reviewing a `select()`/`Session.execute` query, join, subquery, CTE or aggregate;
- diagnosing N+1, duplicate rows from joined eager loading, over-fetching or a slow plan;
- choosing loader options, pagination, `yield_per`/streaming or batching;
- designing a transaction/savepoint, isolation/locking or retry boundary, or adding parameterized `text()` SQL and tuning the pool.

## When not to use

- **A missing index, wrong type or relationship design**: start with `sqlalchemy-models` and `database`. **Alembic revision work**: use `sqlalchemy-migrations`.
- **Generic SQL with no SQLAlchemy API**: use `sql` and the engine-specific skill.
- **ORM-neutral N+1, repository or unit-of-work reasoning**: use `orm-patterns-querying`.
- **Python async language mechanics**: use `python`.
- **Pagination contract or error mapping in a web framework**: use `backend`.
- **Tenant authorization policy**: use `authentication-authorization`; a predicate is not a policy by itself.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | SQLAlchemy, Python, driver, database; 2.x style or legacy `Query`. |
| Mode/pool | `Session` or `AsyncSession`; engine type; any sync engine in an async path; `create_engine`/`create_async_engine` arguments, pool class, pooler, worker count. |
| Mapping defaults | `lazy` defaults, `expire_on_commit`, relationship cardinalities. |
| Logging/scale | `echo`, statement counters, slow-query logs, row counts, page sizes, hot endpoints. |
| Indexes/plans | Existing indexes and a representative `EXPLAIN` for the query. |
| Transactions | Where the session begins/commits, isolation level, locking, retry policy. |
| Acceptance | The observable target: statement count, latency at a given volume, no duplicates, no blocked writes. |

```bash
python -c "import sqlalchemy; print(sqlalchemy.__version__)"
rg -n "select\(|session\.(execute|scalars)|joinedload|selectinload|lazy=|text\(|pool_size|pool_pre_ping|yield_per|with_for_update" .
```

## Workflow

1. **Discover.** Record versions, sync/async mode, pool configuration, mapping `lazy` defaults and query logging.
2. **Reproduce and establish scale.** Capture compiled SQL with bound parameters redacted, count statements per request, and record row counts; a lazy loop invisible at 20 rows fails at 20,000.
3. **Inspect the shape.** Look for per-row relationship access, `joinedload` without `unique()`, entity hydration for read-only lists, missing filters and deep offset pagination.
4. **Check indexes and plans.** Run `EXPLAIN` on the compiled SQL; route a missing index to `sqlalchemy-models`/`database` instead of rewriting around it.
5. **Reshape.** Prefer explicit loader options, projections/`load_only`, keyset pagination and batched `IN` queries; reserve `yield_per` for genuine streaming.
6. **Set transaction scope.** Use `Session.begin` or an explicit commit around the invariant, pass the same session through the unit of work, and choose isolation/locking deliberately with a bounded retry.
7. **Verify and report.** Assert statement counts, uniqueness, pagination boundaries, rollback and concurrent-write behavior; state compiled SQL, plan evidence, isolation choice, async constraints and untested paths.

## The 2.x select API and result handling

```python
from sqlalchemy import select
from sqlalchemy.orm import selectinload

stmt = (
    select(Order)
    .where(Order.customer_id == customer_id, Order.total > 0)
    .options(selectinload(Order.items))
    .order_by(Order.created_at.desc(), Order.id.desc())
    .limit(50)
)
orders = session.scalars(stmt).all()
```

- `select(Model)` selects entities; `select(Model.id, Model.total)` selects columns and avoids entity hydration.
- `where()` ANDs conditions; use `or_`, `and_`, `not_`, `in_`, `is_` and `between` for the rest. `join()` follows a relationship or an explicit `ON` clause; `outerjoin()` preserves unmatched parents.
- `group_by`/`having`/`func.count()` for aggregates, `case()` for conditional expressions, `exists()` for semi-joins, `cte()` and `union`/`intersect` for larger shapes. `order_by` needs a unique tiebreaker.

| Call | Returns | Use |
|---|---|---|
| `session.execute(stmt)` | rows/tuples | Column selects and Core statements. |
| `session.scalars(stmt)` | first column/entities | ORM entity selects. |
| `.scalar_one()` / `.scalar_one_or_none()` | exactly one / one or None | Assert cardinality instead of silently truncating. |
| `.unique()` | deduplicated result | Required for `joinedload` collections; `.yield_per(n)` streams large scans. |

Missing `scalars()` is a common cause of "wrong result type"; `scalar_one()` on a multi-row result raises.

## Loader options and N+1

| Option | Shape | Use |
|---|---|---|
| `selectinload` | Separate `IN` query | Collections with a bounded parent set. |
| `joinedload` | `LEFT OUTER JOIN` | Many-to-one/one-to-one; collections need `unique()`. |
| `subqueryload` / `immediateload` | Separate subquery / immediate query | Legacy or predictable post-load. |
| `raiseload` | Raises on access | Serialization boundary and async safety. |
| `load_only` / `defer` | Column subset | Read-only projections without entity-wide hydration. |

```python
# joinedload on a collection: unique() is mandatory
rows = session.execute(select(Order).options(joinedload(Order.items))).unique().scalars().all()

# count statements instead of guessing
from sqlalchemy import event
count = 0
@event.listens_for(engine.sync_engine, "before_cursor_execute")
def _count(conn, cursor, statement, parameters, context, executemany):
    global count
    count += 1
```

`engine.sync_engine` is the hook on an async engine. Reset the counter per request and assert an upper bound in a test.

- `selectinload` over thousands of parents issues a huge `IN` list; paginate first. `joinedload` over several collections multiplies rows; batching with `in_` is often better when only a subset of children is needed.

## Pagination

- **Offset** is simple and becomes expensive at depth: the database produces and discards the skipped rows, and concurrent writes shift pages.
- **Keyset/cursor** uses the last row's ordering key:

```python
stmt = (
    select(Order)
    .where(or_(
        Order.created_at < last_created,
        and_(Order.created_at == last_created, Order.id < last_id),
    ))
    .order_by(Order.created_at.desc(), Order.id.desc())
    .limit(page_size)
)
```

- The order key must be unique and indexed; add the primary key as a tiebreaker. `count()` over a filtered join can cost more than the page itself. `yield_per` reduces memory for exports but is not a latency optimization and is unsafe with a session that mutates the same rows.

## Transactions, savepoints, locking and async

```python
try:
    with session.begin():
        order = session.get(Order, order_id, with_for_update=True)
        order.status = "shipped"
except Exception:
    raise  # begin() rolled back
```

- The service owns the transaction. Repositories accept the session and do not commit independently.
- `begin_nested()` is a SAVEPOINT where the driver supports it; roll back the savepoint after an error before continuing.
- `with_for_update()` locks selected rows; use `nowait`/`skip_locked`/`of` deliberately and set a lock timeout. `skip_locked` is a queue pattern, not a general fix.
- Isolation levels trade anomalies for blocking; retry only serialization failures/deadlocks, only after rollback, with a bounded attempt count and jitter.
- Keep external HTTP calls, email and user waits outside the transaction.
- `AsyncSession` methods are awaited. Lazy relationships and expired attributes cannot do implicit IO and raise `MissingGreenlet`; load explicitly or use `lazy="raise"`.
- Do not share one `AsyncSession` across `asyncio.gather` tasks. SQLAlchemy 2.1 requires the `asyncio` extra for `greenlet`. Never wrap a sync engine in `run_sync` to hide blocking IO; use an async driver or a worker thread with its own session.

## Raw SQL, pooling and plans

```python
from sqlalchemy import text

stmt = text("SELECT id, email FROM users WHERE email = :email")
rows = session.execute(stmt, {"email": email}).all()
```

- `text()` is safe only with bound parameters. f-strings and concatenation reintroduce injection; `literal_column()` and `column()` bypass value binding.
- `text(...).bindparams(bindparam("email", type_=String))` gives explicit typing; `text().columns(User.id, User.email)` lets an ORM query consume raw SQL with typed columns. Test with hostile input (quotes, `OR 1=1`, comment markers) and assert the lookup is still parameterized.
- `QueuePool` defaults in SQLAlchemy 2.1 are `pool_size=5`, `max_overflow=10`, `timeout=30`, `recycle=-1` and `pool_pre_ping` off. Total connections per process can reach `pool_size + max_overflow`, multiplied by worker processes.
- Use `pool_pre_ping=True` when the database restarts or a pooler drops idle connections; set `pool_recycle` below the server/network idle timeout.
- Use `NullPool` behind an external pooler such as PgBouncer, and understand transaction versus session pooling. Close sessions so connections return; dispose the engine on shutdown.
- Run `EXPLAIN` on the compiled SQL with real parameter values. `EXPLAIN ANALYZE` executes the statement; do not run it on production without approval. The compiled-statement cache is not a result cache.

## Correctness, security and operations

- Assert uniqueness and row counts in tests, not only that the query returns. Tenant/ownership predicates are mandatory; the ORM does not enforce authorization.
- Bound parameters everywhere and redact them in logs. Every loader choice trades round trips, rows and memory; measure it.
- Keep transactions short and size the pool against real database limits.

## Failure modes and recovery

- **N+1 or duplicate entities**: lazy access per row, or a `joinedload` collection without `unique()`. Add explicit loaders and `.unique()`, then assert statement counts.
- **Wrong result type**: missing `scalars()`, or `scalar_one()` on many rows. Consume the result deliberately.
- **Huge `IN` or memory growth**: unbounded `selectinload` or entity hydration for an export. Paginate, select columns and stream.
- **Deep offset**: slow pages and shifting results. Use keyset pagination with a unique order.
- **Long transaction**: locks held during external calls. Move IO out and bound the scope.
- **Retry inside an aborted transaction**: roll back first; retry only retryable errors. Verify savepoint support rather than assuming it.
- **Pool exhaustion, stale connections or injection**: fix leaks, enable pre-ping/recycle, and rewrite f-string `text()` with bound parameters; measure before raising limits and test hostile input.

## Verification and completion criteria

Complete when:

- compiled SQL and statement counts are captured before and after;
- result correctness, uniqueness and pagination boundaries are tested;
- indexes and plans are checked, with missing-index work routed to the owning skill;
- transaction scope, isolation/locking and retry behavior are stated and exercised, with sync and async paths tested separately if both exist;
- pool sizing is justified by worker count and database limits, and no plan, timing or benchmark is claimed without measurement.

```bash
python -m pytest -q tests/test_queries.py    # the project's own command may differ
```

## Related first-party skills

- `sqlalchemy`: family context, versions, sync/async and child routing.
- `sqlalchemy-models` and `sqlalchemy-migrations`: mappings, relationships, session scope, indexes the query depends on, and schema changes required by a query fix.
- `database` and `database-transactions`: SQL semantics, plans, indexes, isolation and retry.
- `orm-patterns-querying`, `python`, `backend`, `testing`, `observability` and `security`: N+1/eager-loading reasoning, typing, pagination contracts, statement counts, latency metrics and tenant filters.

## External recommendations

None. `catalog/external-skills.yaml` has no verified SQLAlchemy recommendation; use the official query, transaction, async and pooling documentation.

## Sources

Checked 2026-12-08; exact versions are in `references/sources.md`.

- SQLAlchemy 2.1 ORM querying guide, <https://docs.sqlalchemy.org/en/21/orm/queryguide/index.html> (2.1.10, 2026-12-04).
- Relationship loading techniques, <https://docs.sqlalchemy.org/en/21/orm/queryguide/relationships.html>.
- Transactions and connection management, <https://docs.sqlalchemy.org/en/21/orm/session_transaction.html>.
- Asynchronous I/O, <https://docs.sqlalchemy.org/en/21/orm/extensions/asyncio.html>.
- Connection pooling, <https://docs.sqlalchemy.org/en/21/core/pooling.html>.
- SQLAlchemy 2.1 migration guide, <https://docs.sqlalchemy.org/en/21/changelog/migration_21.html>.

## Reference map

- `references/select-and-loading.md`: 2.x select shapes, projections, loader options, N+1 and result handling.
- `references/transactions-and-async.md`: transaction scope, savepoints, isolation, locking, retries and async rules.
- `references/pagination-pooling-and-raw-sql.md`: keyset pagination, streaming, pool sizing, poolers, bound parameters and plan review.
- `references/sources.md`: official pages, versions, defaults and verification dates.
