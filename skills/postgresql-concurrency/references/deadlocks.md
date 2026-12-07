# Deadlocks

## When to load this reference

Load when the server reports `deadlock detected`, two multi-row updates block each other, or a retry loop is being designed after `40P01`. Load it when choosing a lock order across statements or services.

## How a deadlock forms

A deadlock is a cycle of sessions each waiting for a lock held by another:

```text
Session A: holds row 1, waits for row 2
Session B: holds row 2, waits for row 1
```

Neither can proceed. PostgreSQL's deadlock detector wakes after `deadlock_timeout` and aborts one transaction with SQLSTATE `40P01` (`deadlock_detected`). The survivor proceeds; the victim must roll back and retry.

```sql
SHOW deadlock_timeout;   -- default is 1s in the documented configuration
SHOW lock_timeout;        -- 0 means wait indefinitely
SHOW log_lock_waits;
```

`deadlock_timeout` also controls when a long lock wait is logged if `log_lock_waits` is on. Setting it very low adds detector overhead; setting it very high delays detection. Choose from the workload and confirm the value on the server.

A deadlock is a design signal. Raising `lock_timeout` or retrying aggressively does not remove the cycle.

## Reproduce it

Use two sessions and explicit transactions. Keep the test short and roll back at the end.

```sql
-- Session 1
BEGIN;
UPDATE public.accounts SET balance = balance - 10 WHERE id = 1;
-- pause here
UPDATE public.accounts SET balance = balance + 10 WHERE id = 2;
COMMIT;

-- Session 2, interleaved
BEGIN;
UPDATE public.accounts SET balance = balance + 10 WHERE id = 2;
-- pause here
UPDATE public.accounts SET balance = balance - 10 WHERE id = 1;
COMMIT;
```

One session receives `40P01`. Capture both statements, the lock modes and the order of acquisition; the log entry names the process, the lock and the statement.

## Prevention: deterministic order

The primary fix is to acquire locks in one documented order everywhere.

```sql
-- Both transfer directions acquire the rows in the same documented order.
BEGIN;
SELECT id FROM public.accounts
WHERE id IN ($1, $2)
ORDER BY id
FOR NO KEY UPDATE;
UPDATE public.accounts
SET balance = balance + CASE WHEN id = $1 THEN -$3 ELSE $3 END
WHERE id IN ($1, $2);
COMMIT;
```

Rules:

- Order by a stable key (primary key or a documented business key), not by input order.
- Acquire all locks needed for the invariant before doing dependent work.
- Prefer one statement that updates the whole set over several statements that interleave with other transactions.
- A plain `UPDATE ... WHERE id IN (...)` is not guaranteed to acquire locks in key order; the plan's scan order decides. A CTE with `ORDER BY ... FOR UPDATE` is a common way to enforce order, but verify the plan and test the interleaving.
- Document the order where multiple services or jobs write the same rows. A code comment is not enough; put it in the design note and test it.

If a deterministic order is impossible, reduce the lock footprint: one row per transaction, a conflict row, or a queue that serializes the operation.

## Application and advisory lock order

Advisory locks deadlock the same way. If a job takes lock A then B while another takes B then A, one will be aborted. Use one lock per operation where possible, a documented global order where several are required, and transaction scope so a crash releases them.

Distributed locks held outside PostgreSQL are not visible to the deadlock detector. They can produce a permanent stall that looks like a database deadlock but is not; include the application lock order in the diagnosis.

## Diagnosis queries

```sql
-- Sessions currently waiting, and who blocks them.
SELECT pid, state, wait_event_type, wait_event,
       xact_start, query_start, left(query, 120) AS query
FROM pg_stat_activity
WHERE wait_event_type = 'Lock';

SELECT pid, pg_blocking_pids(pid) AS blockers
FROM pg_stat_activity
WHERE cardinality(pg_blocking_pids(pid)) > 0;

-- Locks, including which are granted.
SELECT locktype, relation::regclass, mode, granted, pid
FROM pg_locks
WHERE NOT granted
ORDER BY pid;
```

`pg_blocking_pids(pid)` returns the sessions directly blocking that PID. For a chain, follow each blocker. `pg_locks` shows the object, mode and whether the lock is granted; it does not show the SQL text, so join `pg_stat_activity` for context.

Logs are usually better than live queries for a past deadlock: the server log records the deadlock detail at `ERROR` level, including the two statements and the lock. Enable `log_lock_waits` to see long waits before they become deadlocks. `deadlock_timeout` controls both detection and the wait-logging threshold.

## Retry after `40P01`

```text
for attempt in 1..cap:
  try:
    BEGIN
    perform the whole transaction with a fresh read
    COMMIT
    return success
  catch sqlstate == '40P01' or '40001':
    ROLLBACK
    sleep(base * 2^attempt + random_jitter)
return terminal_conflict
```

- Retry the whole transaction, never a statement inside an aborted one.
- Re-read state; do not reuse rows or decisions from the failed attempt.
- Make side effects idempotent or commit them with an outbox. A deadlock can occur after some work was done.
- Cap attempts and total elapsed time. Immediate retries synchronize and amplify contention.
- Log the SQLSTATE, attempt number, transaction duration and a correlation ID, not the full row data.
- Do not retry a statement that failed with a constraint violation, authorization error or unknown commit outcome.

## Deadlocks that are not row deadlocks

| Source | Mechanism | Response |
|---|---|---|
| DDL versus long transaction | `ACCESS EXCLUSIVE` queues behind a report, later queries queue behind it | `lock_timeout`, run DDL when idle, terminate only the named blocker with approval |
| Foreign-key checks | `FOR UPDATE` on a parent conflicts with `FOR KEY SHARE` from child inserts | Use `FOR NO KEY UPDATE`; avoid broad parent locks |
| Advisory locks | Same cycle in application lock namespace | One lock, or a documented order |
| Prepared transaction | Holds locks after `PREPARE TRANSACTION` | Monitor `pg_prepared_xacts`; resolve with the owner |
| Lock queue starvation | A waiting `ACCESS EXCLUSIVE` blocks new `ACCESS SHARE` | Bound waits; keep DDL short; avoid long transactions |

## Intervention

`pg_cancel_backend(pid)` cancels the current query; `pg_terminate_backend(pid)` ends the session and releases its locks. Both are destructive to in-flight work. Use them only with a named target, an approval and a blast-radius statement, never as a blanket "kill all blockers" command.

Before terminating, ask:

1. Is the session idle in transaction, or actively doing work?
2. Is it a replication, migration or backup process?
3. What will roll back, and is that safe?
4. Can the waiter be cancelled instead, or can the DDL be rescheduled?

## Test checklist

- Force the cycle in two sessions and assert exactly one `40P01`.
- Apply the ordered-lock fix and assert no deadlock under repeated interleavings.
- Assert the retry loop succeeds within the cap and does not duplicate side effects.
- Assert a lock timeout surfaces as a typed error and releases the transaction.
- Verify the order is used by every writer, not only the one that was fixed.

## Sources

- PostgreSQL 19, *Explicit Locking* — deadlocks (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/explicit-locking.html
- PostgreSQL 19, *Lock Management* — `deadlock_timeout`, accessed 2026-12-07: https://www.postgresql.org/docs/19/runtime-config-locks.html
- PostgreSQL 19, *Monitoring Database Activity*, accessed 2026-12-07: https://www.postgresql.org/docs/19/monitoring-stats.html
- PostgreSQL 19, *pg_locks*, accessed 2026-12-07: https://www.postgresql.org/docs/19/view-pg-locks.html
- PostgreSQL 19, *Monitoring Database Activity* — `pg_blocking_pids`, accessed 2026-12-07: https://www.postgresql.org/docs/19/monitoring-stats.html
- PostgreSQL 19, *System Administration Functions* — cancel and terminate, accessed 2026-12-07: https://www.postgresql.org/docs/19/functions-admin.html
- PostgreSQL 19, *Appendix A: PostgreSQL Error Codes*, accessed 2026-12-07: https://www.postgresql.org/docs/19/errcodes-appendix.html
