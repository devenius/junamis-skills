# Locking

Locks serialize conflicting access. Choose the weakest lock that protects the invariant, hold it for the shortest time, and acquire locks in a consistent order.

## Lock modes (SQL-level)

| Clause | Effect | Use |
|---|---|---|
| `SELECT ... FOR UPDATE` | Exclusive row lock; blocks other `FOR UPDATE`, `FOR SHARE`, and updates | Read-modify-write on a specific row |
| `SELECT ... FOR NO KEY UPDATE` | Weaker than `FOR UPDATE`; does not block key-share (PostgreSQL) | Updating non-key columns |
| `SELECT ... FOR SHARE` | Shared row lock; blocks writers but not other sharers | Read a stable row others must not change |
| `SELECT ... FOR KEY SHARE` | Weakest; blocks key changes only | Protect a referenced parent key |
| `SELECT ... FOR UPDATE NOWAIT` | Fail immediately instead of waiting | Latency-sensitive paths |
| `SELECT ... FOR UPDATE SKIP LOCKED` | Skip locked rows | Job queues, work claiming |

PostgreSQL documents all four modes on `SELECT`; MySQL supports `FOR UPDATE`, `FOR SHARE` (and legacy `LOCK IN SHARE MODE`) plus `NOWAIT`/`SKIP LOCKED` in recent versions; SQLite does not implement row-level locking clauses in the same way (it locks at the database/file level per transaction). Verify the exact syntax on the target version.

## Rule: lock the predicate, and make it indexed

`SELECT ... FOR UPDATE` locks the rows matched by the predicate. If the predicate is not indexed, the engine may scan and lock far more rows than intended (or lock a whole range with gap locks on MySQL). Always check the plan for a locking read.

```sql
BEGIN;
SELECT * FROM inventory WHERE product_id = $1 FOR UPDATE;  -- needs an index on product_id
UPDATE inventory SET available = available - 1 WHERE product_id = $1 AND available >= 1;
COMMIT;
```

Better still, express the invariant as one atomic statement plus a constraint:

```sql
UPDATE inventory SET available = available - 1
WHERE product_id = $1 AND available >= 1;   -- zero rows = conflict
-- plus CHECK (available >= 0)
```

This avoids a read-then-write window and the lock is implicit and short.

## Optimistic vs pessimistic

- **Optimistic**: read, compute, then `UPDATE ... WHERE version = :v`. If zero rows, someone else changed it; retry or report a conflict. Good for low contention and read-mostly.
- **Pessimistic**: `SELECT ... FOR UPDATE` first. Good for high contention on hot rows, but risks long waits and deadlocks.

Prefer a constraint when it can express the rule; it needs no locking logic at all.

## Deadlocks

A deadlock is a cycle of sessions each waiting for a lock held by the next. The engine detects it and aborts one victim (PostgreSQL `40P01`, MySQL error `1213`).

Prevent with a global lock order:

```text
Always lock accounts in ascending id order.
```

For two-row transfers, sort the ids before locking; never lock A then B in one path and B then A in another. Where possible, update several rows in one statement, which lets the engine choose a consistent internal order.

Mitigate:
- Keep transactions short.
- Retry the deadlock victim (whole transaction).
- Inspect the deadlock log (`SHOW ENGINE INNODB STATUS` on MySQL, server log on PostgreSQL) to find the cycle.
- Set `lock_timeout` so a wait fails before it becomes a pile-up.

## Advisory locks

Application-level locks keyed by an integer or hash:

- `pg_advisory_xact_lock(key)` (transaction-scoped, released at commit) is safer than session-scoped, which leaks on pooled connections.
- MySQL has `GET_LOCK(name, timeout)`.
- SQLite has no advisory lock; use the file lock / transaction itself.

An advisory lock is cooperative: anyone who can call the function can take it. It is not authorization, and it does not protect rows from ordinary SQL.

## Isolation versus locking

- Row locks protect *specific rows*.
- Serializable isolation protects *predicates* without explicit locks but aborts on conflict.
- Snapshot isolation (repeatable read) does *not* prevent write skew; a row lock can help if it covers the read set, otherwise use serializable or a conflict row.

## Lock scope and duration

- Acquire locks late, release early (short transaction).
- Do not wait on network calls while holding locks.
- Beware foreign keys: writing a child row takes a key-share lock on the parent, which can conflict with a parent delete or key update.
- Beware `INSERT ... ON CONFLICT` and unique constraints: they can block on a concurrent uncommitted insert of the same key.
- Batch jobs should process bounded chunks and commit, not hold a table lock for the whole run.

## Monitoring

```sql
-- PostgreSQL: who is waiting on whom
SELECT pid, wait_event_type, wait_event, pg_blocking_pids(pid) AS blockers, state, query
FROM pg_stat_activity WHERE wait_event_type = 'Lock';

-- MySQL
SELECT * FROM performance_schema.data_locks;
SELECT * FROM performance_schema.data_lock_waits;
```

(SQLite: check for `SQLITE_BUSY` and long-held transactions instead.)

## Checklist

- The locked predicate is indexed.
- Lock mode is the weakest that protects the invariant.
- Multi-row locks follow one global order.
- Transaction is short; no external calls while locked.
- Timeouts set; deadlock retry defined.
- Advisory locks are transaction-scoped.
