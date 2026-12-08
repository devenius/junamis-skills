# Core, ORM and session boundaries

## When to load this reference

Load when deciding whether a task should use Core or ORM, when a session outlives or undershoots its unit of work, or when sync and async code meet in one application.

## Core versus ORM

| Concern | Core | ORM |
|---|---|---|
| Statement | `select()`, `insert()`, `text()` over `Table` | `select(Model)` and `session.execute` |
| Result | Rows and tuples; explicit column handling | Mapped objects with an identity map |
| Transaction | `engine.begin()` or `Connection` | `Session` transaction, autobegin |
| Lifecycle | No object state | new, persistent, dirty, deleted, detached |
| Loading | Explicit joins and columns | Relationship loaders, lazy strategies |
| Best for | Bulk reads/writes, reporting, precise SQL | Domain objects, relationships, unit of work |

Use Core for large exports, bulk statements and SQL that is clearer than an ORM expression. Use the ORM when identity, relationship traversal and unit-of-work flush are valuable. Do not hydrate thousands of entities for a read-only report; select columns instead.

## Session lifetime contract

- A `Session` is a unit of work, not a global connection. Create it per request, task or job, and close it on every path including exceptions.
- `sessionmaker` is a factory; `scoped_session` adds a registry keyed by a scope function (thread-local by default) and is easy to misuse in async code. Prefer an explicit session passed through the request or task.
- `expire_on_commit=True` is the default: after commit, attributes reload on next access, which can produce extra SELECTs or detached errors. Set it deliberately for the serialization strategy.
- `autoflush=True` is the default. SQLAlchemy 2.1 flushes unconditionally on execution; 2.0 flushed only for ORM statements. Pending objects can therefore emit SQL earlier than expected.
- `Session.begin()` starts or joins a transaction and commits or rolls back on exit. `begin_nested()` uses a SAVEPOINT when the driver supports it.
- `flush()` writes SQL inside the transaction; it does not make the work durable. `commit()` ends it. `rollback()` must follow a failed flush before reuse.

## Sync versus async

- `Session` performs blocking IO. `AsyncSession` wraps an async engine and awaits database work.
- In async code, every database call is awaited; lazy relationship loads and expired attributes cannot perform implicit IO and raise `MissingGreenlet`.
- `async_sessionmaker` creates `AsyncSession` objects. Use `async with` or an explicit `await session.close()`.
- SQLAlchemy 2.1 no longer installs `greenlet` by default; the asyncio extra is required for `AsyncSession` (`pip install sqlalchemy[asyncio]`).
- Never put a sync engine in an async request path. If a sync library forces it, isolate the call in a worker thread and keep the session out of the event loop.
- One `AsyncSession` is not safe for concurrent tasks; do not share it across `asyncio.gather` branches.

## Transaction ownership

- The request or service layer owns the transaction boundary; repositories accept the session and do not commit on their own.
- Keep external calls, user input waits and network retries outside the transaction.
- Nested transactions are savepoints, not independent transactions. On some drivers and error states they do not behave as isolated retries.
- Use `with_for_update()` and an explicit isolation level only with a documented reason and a bounded wait.

## Discovery checklist

```bash
rg -n "SessionLocal|sessionmaker|async_sessionmaker|scoped_session|AsyncSession" .
rg -n "expire_on_commit|autoflush|begin_nested|with_for_update|isolation_level" .
rg -n "create_engine|create_async_engine" .
```

Record the session factory, scope, teardown, sync/async mode and whether the application mixes both. If a module-level session exists, treat it as a concurrency finding, not a style preference.
