# Busy and transactions

## When to load this reference

Load when handling `SQLITE_BUSY` / `SQLITE_BUSY_SNAPSHOT` / `SQLITE_LOCKED`, choosing a `BEGIN` mode, sizing a busy timeout, or designing a bounded retry policy.

## Why a lock error happens

SQLite serializes writers. A write must acquire the write lock; under a rollback journal it also excludes readers while committing. A connection that cannot get the lock either waits (if a busy handler is installed) or returns `SQLITE_BUSY` immediately.

Common causes:

- No busy timeout, so the first contention surfaces as an error.
- A write transaction that stays open too long (network call, UI, large batch inside the transaction).
- A `DEFERRED` transaction that read first and then tried to upgrade to a write after another writer committed.
- Another process holding an exclusive lock (for example a browser opening its database in exclusive mode, or a checkpoint in progress).
- A migration or `VACUUM` holding the write lock.

## BEGIN modes

| Mode | Behavior |
|---|---|
| `DEFERRED` (default) | No lock until first use; a read starts a read transaction and a later write tries to upgrade, which can fail with `SQLITE_BUSY` |
| `IMMEDIATE` | Acquires the write lock at `BEGIN`; may return `SQLITE_BUSY` immediately if another writer is active, but never fails mid-transaction on upgrade |
| `EXCLUSIVE` | Like IMMEDIATE, and in non-WAL modes also blocks readers |

Use `BEGIN IMMEDIATE` for any transaction that will write. It converts a mid-transaction failure into a clean failure at the start, where retry is simple.

```sql
BEGIN IMMEDIATE;
UPDATE account SET balance = balance - 100 WHERE id = 1;
UPDATE account SET balance = balance + 100 WHERE id = 2;
COMMIT;
```

## Busy timeout versus retry

```sql
PRAGMA busy_timeout = 5000;   -- milliseconds
```

- The timeout makes a blocked call wait; it does not guarantee success.
- Size it to the longest expected write transaction, not to infinity.
- A timeout is not a retry policy. A lock held longer than the timeout still fails.
- For transient failures, retry the whole transaction with bounded attempts, backoff and jitter. Never retry a fragment.
- Do not retry non-transient errors (constraint violations, misuse, disk full) as if they were lock contention.

## `SQLITE_BUSY` versus `SQLITE_BUSY_SNAPSHOT`

- `SQLITE_BUSY`: the required lock is held elsewhere.
- `SQLITE_BUSY_SNAPSHOT`: under WAL, this connection's read snapshot is stale and it cannot upgrade to a writer. The correct response is to roll back and retry the whole transaction from a fresh read.

## Transaction shape

- One use case per transaction.
- No network, file I/O, user interaction or long computation inside.
- Acquire the connection late and release it early.
- Commit before emitting events where possible; use an outbox when an event must be atomic with the data.
- Use `SAVEPOINT` / `RELEASE` for nested work; `BEGIN` does not nest.
- Check the driver's autocommit behavior: some drivers open an implicit transaction on the first statement and commit on the last cursor close.

## Diagnosis

- Log the exact extended error code, the SQL, and the elapsed wait.
- Identify the blocker: another process, a long reader (in WAL a reader does not block a writer, but it blocks a checkpoint), a migration.
- Measure write transaction duration at the application level; a p99 above tens of milliseconds under WAL is a design smell for an interactive app.

## Checklist

- `busy_timeout` set on every connection.
- `BEGIN IMMEDIATE` for writers.
- Write transactions short and bounded.
- Retry whole transactions only, capped and jittered.
- Error codes logged, not just messages.
