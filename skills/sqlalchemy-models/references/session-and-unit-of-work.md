# Session and unit of work

## When to load this reference

Load when configuring session scope, debugging object state or identity-map behavior, choosing `expire_on_commit`/`autoflush`, reasoning about flush versus commit, or moving code between sync and async sessions.

## Object lifecycle

| State | In session | In database | Notes |
|---|---|---|---|
| Transient | No | No | A new Python object, possibly with a set primary key. |
| Pending | Yes | No | After `add()`; will be INSERTed on flush. |
| Persistent | Yes | Yes | Has an identity key and a database row. |
| Dirty | Yes | Yes | Modified attributes will be UPDATEed on flush. |
| Deleted | Yes | Marked | Will be DELETEd on flush. |
| Detached | No | Yes | Still holds data, but no session; lazy loads and expiry fail. |

`session.add(obj)` stages a transient object. `session.add_all([...])` does the same for many. `session.expunge(obj)` removes one from the session; `session.expunge_all()` clears it. `make_transient()` and `make_transient_to_detached()` are specialized tools, not routine cleanup.

## Identity map

Within one session, `session.get(Model, pk)` and query results for the same primary key return the same Python object. Consequences:

- Two queries do not give you two independent snapshots; the second may return the already-loaded object without refreshing it.
- External updates are not visible while the object remains loaded; use `refresh()` or a new transaction.
- A long-lived session accumulates objects (memory) and stale state. Scope it to the unit of work.
- `merge()` copies a detached object's state onto a persistent instance; it does not re-attach the same object.

## Flush, commit, rollback and expiry

- `flush()` emits pending INSERT/UPDATE/DELETE, assigns generated keys and checks constraints, but keeps the transaction open.
- `commit()` flushes and commits. `rollback()` discards the transaction and expires objects.
- `autoflush=True` is the default: executing a statement flushes pending changes first. SQLAlchemy 2.1 flushes unconditionally on execution; 2.0 flushed only for ORM statements. Use `session.no_autoflush` for a deliberate read that must not write.
- `expire_on_commit=True` is the default: after commit, attributes reload on next access. This can cause extra SELECTs or `DetachedInstanceError`. `expire_on_commit=False` is common when the response is serialized after commit.
- `Session.begin()` returns a transaction context manager. `autobegin` starts one implicitly on first use; do not rely on implicit scope in service code.
- `begin_nested()` creates a SAVEPOINT when the driver supports it. After an error, the savepoint state depends on the DBAPI; roll back explicitly.

```python
with SessionLocal.begin() as session:
    order = Order(...)
    session.add(order)
    # commit on successful exit, rollback on exception
```

## Scope

- **Per request/task**: create in middleware or dependency, commit in the service, close in `finally`.
- **Per job**: one session per message/worker unit, with an explicit transaction around the invariant.
- **Tests**: a session bound to a test transaction, rolled back after each test; or a disposable database per suite. Verify that the application code does not commit the outer test transaction away.
- **Never**: a module-level session, a session stored on a global object, or a session shared by threads/tasks.

`scoped_session` maintains a registry keyed by a scope function (thread-local by default). It is easy to leak in async code; prefer explicit dependency injection. `async_scoped_session` exists but still needs correct scope and cleanup.

## Sync versus async

```python
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

engine = create_async_engine("postgresql+asyncpg://user:pass@host/db")
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)

async def load(session: AsyncSession, order_id: int) -> Order:
    order = await session.get(Order, order_id)
    if order is None:
        raise LookupError(order_id)
    return order
```

- `AsyncSession` methods are awaitable. Use `await session.execute(...)`, `await session.commit()`, `await session.close()`.
- No implicit IO: a lazy relationship or expired attribute accessed outside an awaited call raises `MissingGreenlet`. Configure `lazy="raise"` and explicit loaders.
- SQLAlchemy 2.1 requires the `asyncio` extra for `greenlet`.
- Do not share one `AsyncSession` between concurrent tasks.
- `session.run_sync(fn)` is an escape hatch for sync-only ORM utilities; it still runs inside the greenlet context and is not a licence to call blocking IO.

## Concurrency

- Optimistic locking: a version column mapped with `__mapper_args__ = {"version_id_col": version}` turns a stale update into a `StaleDataError`.
- Pessimistic locking: `select(...).with_for_update()` inside a transaction; set a lock timeout and keep the scope short.
- Isolation level is set on the engine or `session.begin(isolation_level=...)` where supported; understand the dialect's anomalies before changing it.
- A session is a stateful unit of work, not a concurrency primitive. Serialize writes at the database or application boundary.

## Teardown and error handling

```python
try:
    ...
    session.commit()
except Exception:
    session.rollback()
    raise
finally:
    session.close()
```

For async, `await session.rollback()` and `await session.close()` in the same structure. A failed flush leaves the transaction in a failed state; do not issue another statement before rollback.

## Verification

- Assert the session is closed and the connection returned after a successful and a failed request.
- Assert a rollback after an integrity error, then a successful retry.
- Assert no implicit SQL during serialization (statement counter around the response path).
- Assert the same primary key returns one identity-map object within a session and a fresh object after expiry.
- For async, run the test with the real async driver and exercise the lazy-load failure deliberately.
