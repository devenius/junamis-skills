# Lifecycle

Where state lives, when it becomes durable, and what the session boundary
promises. Confirm each claim against the installed ORM version.

## States

| State | Meaning | Common in |
|---|---|---|
| Transient/new | In memory, not associated with a session | SQLAlchemy, TypeORM |
| Pending | Added, not yet flushed | SQLAlchemy, TypeORM |
| Persistent/managed | Tied to a row and tracked | SQLAlchemy, TypeORM |
| Dirty | Managed and modified | SQLAlchemy, TypeORM |
| Removed | Marked for deletion | SQLAlchemy, TypeORM |
| Detached | Was managed, no longer is | SQLAlchemy, TypeORM |

Prisma and Drizzle do not expose a mutable managed graph; results are values.
For them, the lifecycle questions are about the transaction context, not
object state.

## Flush, commit, rollback

- **Flush** emits pending SQL but keeps the transaction open. It can happen
  implicitly before a query (autoflush) or at commit.
- **Commit** flushes and ends the transaction. Many ORMs then expire loaded
  objects; SQLAlchemy's `expire_on_commit` defaults to true, so the next
  attribute access reloads.
- **Rollback** ends the transaction and discards database changes. It does not
  guarantee that in-memory attributes are restored; SQLAlchemy expires objects
  after rollback, but other state (for example a removed collection element)
  may not be what you expect.

Verify behavior instead of assuming it: write a test that mutates an object,
rolls back, and checks both the database and the object.

## Session scope

- **Per request**: the common service default. Create at the edge, commit on
  success, rollback on error, close in `finally`.
- **Per job**: workers and CLI commands use one session per unit of work.
- **Per operation**: safe only when each operation is independently atomic.
  It breaks invariants that span several repository calls.
- **Global/shared**: unsafe across threads or asyncio tasks. SQLAlchemy states
  explicitly that `Session` is not thread-safe and `AsyncSession` is not safe
  to share across tasks.

## Identity map and staleness

Within a session, the same primary key returns the same object. Consequences:

- A second query may not see changes committed elsewhere because the object is
  already loaded. Use `refresh`, `expire` or `populate_existing`.
- A long-lived session grows and serves increasingly stale data.
- A short-lived session detaches objects that later code still needs.

Choose the scope from the lifetime of the data you hand out, not from
convenience.

## Detached objects

Detached entities fail on lazy access because there is no session to query.
Options:

- re-associate with a new session (`merge` in SQLAlchemy, `save` in TypeORM);
- load everything needed before detaching;
- map to a DTO before the boundary.

Do not rely on lazy loading during serialization; it is the classic source of
N+1 and detached errors.

## Async and threading

- SQLAlchemy `AsyncSession` is a proxy over a `Session`; one per task.
- TypeORM repositories share the DataSource's manager; do not run concurrent
  work on one query runner.
- In Node, a request-scoped client is usually passed explicitly or via
  async-local storage; a module-level mutable context leaks between requests.

## Checklist

- [ ] Session created and closed at a documented boundary.
- [ ] No session stored on a global or singleton.
- [ ] Commit/rollback path tested, including object state after rollback.
- [ ] `expire_on_commit` behavior known and intentional.
- [ ] Detached access tested or avoided by DTO mapping.
