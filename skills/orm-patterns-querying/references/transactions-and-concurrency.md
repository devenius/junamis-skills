# Transactions and concurrency

Where the transaction belongs, how isolated it is, and what happens on
conflict. These decisions belong to the unit of work, not to a repository
method.

## Boundary

- Wrap one invariant. A transfer debits and credits in one transaction; two
  repository calls that each commit do not.
- Open at the service/request edge, not inside every repository method.
- Keep the transaction short: no HTTP calls, no file IO, no queue publishing
  before commit (use an outbox if the side effect must be reliable).
- Use the same session/connection for ORM and raw SQL in the same unit of work.

```text
request -> service (begin) -> repo -> repo -> commit
                              \-> error -> rollback
```

## Isolation

Defaults are often read committed, which does not prevent lost updates or write
skew. Choose from the anomaly:

| Anomaly | Minimum isolation (typical) |
|---|---|
| Dirty read | Read committed |
| Non-repeatable read | Repeatable read |
| Phantom | Serializable or predicate locks |
| Lost update | Version check or `FOR UPDATE`, or repeatable read with conflict detection |
| Write skew | Serializable |

Higher isolation causes serialization failures; the application must retry them.

## Locking

- Optimistic: version column, update with predicate, handle zero rows.
- Pessimistic: `SELECT ... FOR UPDATE`, short transaction, consistent lock order.
- Advisory locks: application-defined, for jobs or migrations; document keys.

## Retry

Retry only transient errors: serialization failure, deadlock, lock timeout
where retry is safe. Always roll back first. Bound attempts and use backoff.
Never retry a constraint violation or a non-idempotent side effect.

## ORM specifics

- SQLAlchemy: `Session.begin()` context, `with_for_update()`, `begin_nested()`
  savepoints, `expire_on_commit`.
- TypeORM: `DataSource.transaction`, query runner, `@Transaction` decorators in
  some versions; pessimistic/optimistic lock modes in find options.
- Prisma: interactive and batch transactions (7.x `$transaction`; 8.x
  `db.transaction`), isolation options where supported.
- Drizzle: `db.transaction`, driver-dependent isolation and savepoints.

Version-dependent: not every driver supports every isolation level or
interactive transactions. Verify the installed driver.

## Nested transactions

Savepoints let part of a transaction fail without aborting all of it, but some
errors (deadlock) abort the whole transaction. Decide whether the inner failure
is recoverable.

## Connection pool interaction

A transaction holds one connection. Long transactions plus a small pool cause
timeouts elsewhere. Watch pool saturation and transaction duration together.

## Verify

- A rollback test shows no partial write.
- A concurrent-update test shows one winner or a successful retry.
- Lock waits are bounded.
- Retry is exercised with a forced serialization failure where feasible.
