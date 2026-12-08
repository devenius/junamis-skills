# Locks, isolation and deadlocks

## When to load this reference

Load for `Lock wait timeout exceeded`, deadlocks, isolation-level choices, gap/next-key locking, queue patterns with `SKIP LOCKED`, or long-running transactions.

## Isolation levels

| Level | Reads | Locking | Notes |
|---|---|---|---|
| `READ UNCOMMITTED` | Dirty reads possible | Minimal | Rarely appropriate. |
| `READ COMMITTED` | Only committed rows | Fewer gap locks | Each statement gets a fresh snapshot; nonmatching rows unlocked after evaluation. |
| `REPEATABLE READ` | Snapshot from the first read | Next-key locks for scans | InnoDB default; prevents phantoms in locking reads. |
| `SERIALIZABLE` | As RR | Converts plain `SELECT` to `FOR SHARE` | Most blocking. |

```sql
SELECT @@transaction_isolation;
SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED;
```

`READ COMMITTED` is not a free fix: it changes consistency for multi-statement transactions. Justify against the invariant and retest.

## Lock types

- Shared (S) and exclusive (X) record locks.
- Intention locks (IS, IX) at table level.
- Record locks on index records.
- Gap locks on the space between index records.
- Next-key locks = record + gap before it.
- Insert intention locks.
- `AUTO-INC` locks for auto-increment inserts.

## Gap and next-key locking

Under `REPEATABLE READ`, a range scan locks the scanned index records and the gaps, blocking inserts into the range even when no row matched. Example: `SELECT ... WHERE id > 100 FOR UPDATE` locks the gap above 100.

- Unique-index equality on an existing row locks only that record, not the preceding gap.
- A nonunique index or a range still locks gaps.
- `READ COMMITTED` disables gap locking for searches and index scans but keeps it for foreign-key and duplicate-key checks.

This explains many "phantom" lock waits that a plan review alone misses.

## Lock waits

```sql
SELECT * FROM sys.innodb_lock_waits;
SELECT * FROM performance_schema.data_lock_waits;
SELECT * FROM performance_schema.data_locks;
SELECT trx_id, trx_state, trx_started, trx_mysql_thread_id, trx_query, trx_rows_locked
FROM information_schema.INNODB_TRX ORDER BY trx_started;
SHOW ENGINE INNODB STATUS;   -- TRANSACTIONS and LATEST DETECTED DEADLOCK
```

On MySQL 8.0+ use `data_locks`/`data_lock_waits`; older servers expose `INNODB_LOCKS`/`INNODB_LOCK_WAITS` in information_schema. The `sys.innodb_lock_waits` view hides some of the detail.

Find the blocking transaction, its statement and its age. Do not kill sessions blindly: `KILL` rolls back the victim's transaction, which can be large and cause an I/O surge.

## Deadlocks

InnoDB detects deadlocks and rolls back one transaction with error 1213. The application must retry.

```sql
SHOW ENGINE INNODB STATUS\G   -- LATEST DETECTED DEADLOCK
```

Common causes:

- Two transactions update the same rows in opposite order.
- A secondary index scan and an insert into the gap it locked.
- A transaction holds a lock and waits for another index while the other transaction does the reverse.
- ORM-generated statements that lock more rows than expected.

Fixes:

- Consistent access order across code paths.
- Shorter transactions; commit before calling external services.
- Narrower indexes or a more selective predicate so fewer records are locked.
- `READ COMMITTED` when the invariant permits it.
- Retry with bounded exponential backoff and jitter for 1213 (deadlock) and 1205 (lock wait timeout).

## Queue patterns

```sql
START TRANSACTION;
SELECT id FROM jobs WHERE status = 'queued' ORDER BY id LIMIT 10
FOR UPDATE SKIP LOCKED;   -- MySQL 8.0+
UPDATE jobs SET status = 'running' WHERE id IN (...);
COMMIT;
```

`SKIP LOCKED` lets workers avoid each other; `NOWAIT` fails fast instead of waiting.

## Long transactions

Long transactions hold locks and old row versions, grow undo, and delay purge. Find them:

```sql
SELECT trx_id, trx_started, TIMESTAMPDIFF(SECOND, trx_started, NOW()) AS age_s,
       trx_mysql_thread_id, trx_query
FROM information_schema.INNODB_TRX
ORDER BY trx_started;
```

Check the application for autocommit-off sessions, connection-pool connections left in a transaction, and ORM unit-of-work scope.

## Timeouts

```sql
SELECT @@innodb_lock_wait_timeout, @@lock_wait_timeout;
SET SESSION innodb_lock_wait_timeout = 20;
```

`innodb_lock_wait_timeout` governs row lock waits; `lock_wait_timeout` governs metadata lock waits (for example a blocked `ALTER`). Set a bounded metadata lock timeout for DDL.

## Retry policy

- Retry only on transient errors: 1213 (deadlock) and 1205 (lock wait timeout).
- Do not retry on constraint violations or application errors.
- Bound attempts, back off with jitter, and make the transaction idempotent where possible.
- Log the deadlock text so the cause can be fixed rather than retried forever.
