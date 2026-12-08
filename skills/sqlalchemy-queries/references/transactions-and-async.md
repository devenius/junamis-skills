# Transactions and async

## When to load this reference

Load when defining transaction scope, savepoints, isolation or locking, adding retries, or moving code between `Session` and `AsyncSession`.

## Transaction model

- `Session` uses a "begin once" model: a transaction starts on first use (`autobegin`) or explicitly with `Session.begin()`.
- `commit()` ends the transaction and flushes pending changes; `rollback()` discards it; `close()` releases the connection.
- `with session.begin():` commits on success and rolls back on exception. Nested `with session.begin()` calls create a SAVEPOINT-like subtransaction through `begin_nested()`.
- After a database error, the transaction is in a failed state. Roll back before issuing another statement.
- The session is a unit of work, not a transaction manager for external systems. A message publish or HTTP call is not covered by the commit; use an outbox or accept the failure mode explicitly.

```python
from sqlalchemy.exc import IntegrityError

try:
    with SessionLocal.begin() as session:
        session.add(Order(...))
except IntegrityError:
    ...  # the context manager already rolled back
```

## Savepoints

```python
with session.begin():
    session.add(order)
    try:
        with session.begin_nested():
            session.add(risky_child)
    except IntegrityError:
        ...  # the savepoint rolled back; the outer transaction continues
```

- Savepoints depend on driver support. SQLite, PostgreSQL and MySQL behave differently around errors and implicit commits.
- Do not treat `begin_nested()` as an independent transaction for retry or for isolation from other connections.
- After an error inside a savepoint, roll it back before continuing; some drivers leave the connection unusable until then.

## Isolation, locking and retries

- Isolation is set per engine or per transaction where the dialect supports it. Know the anomalies your workload cares about (dirty/non-repeatable/phantom reads, write skew, lost updates).
- `select(...).with_for_update()` locks rows for the transaction. Options include `nowait`, `skip_locked`, `read`, `of`. Set a lock/statement timeout.
- `skip_locked` is appropriate for a queue of independent jobs; it is not a general substitute for correct concurrency control.
- Optimistic concurrency uses a version column and detects a stale write (`StaleDataError`); it does not block readers.
- Retry only transient serialization failures and deadlocks. Roll back, recreate the transaction, bound attempts, add jitter, and make the operation idempotent.
- Never retry inside an aborted transaction or blindly retry a constraint violation.

## Keeping the transaction short

- Do not call external services, send email, wait on user input or perform large backfills inside the transaction.
- Load what you need, close the read transaction, then act; or use a deliberate long-running job with its own lock design.
- A long transaction holds locks and a pooled connection and delays vacuum (PostgreSQL) or blocks writers (MySQL).

## Async sessions

```python
from sqlalchemy.ext.asyncio import AsyncSession

async def ship(session: AsyncSession, order_id: int) -> None:
    async with session.begin():
        order = await session.get(Order, order_id, with_for_update=True)
        order.status = "shipped"
```

- Every IO call is awaited: `await session.execute/scalars/get/commit/rollback/close`.
- Lazy relationship loads, expired attributes and `refresh` outside an awaited call raise `MissingGreenlet`.
- Configure `lazy="raise"` and explicit loader options; serialize a DTO inside the awaited scope.
- One `AsyncSession` per task. Do not share across `asyncio.gather` branches.
- SQLAlchemy 2.1 does not install `greenlet` by default; install `sqlalchemy[asyncio]`.
- `await session.run_sync(fn)` is for sync-only ORM utilities; it does not make blocking network or file IO safe in the event loop.
- Use `await engine.dispose()` on shutdown.

## Testing

- Roll back a test transaction after each test, or recreate a disposable database; verify the application does not commit the test's outer transaction.
- Assert rollback after an integrity error and successful reuse after rollback.
- For concurrency, use two sessions/connections and assert the lock or version conflict actually occurs.
- For async, use the real async driver in tests; a sync SQLite test can hide async lazy-load failures.
- Never claim a concurrency test passed if only a single-session test ran.
