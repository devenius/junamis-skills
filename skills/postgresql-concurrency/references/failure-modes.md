# Failure modes and recovery

## When to load this reference

Load when a transaction holds locks too long, an `idle in transaction` session is suspected, a prepared transaction or replication slot is holding the xmin horizon, or a contention fix made latency worse. Load it before terminating sessions or running `VACUUM FULL`.

## Triage table

| Symptom | Likely cause | First check |
|---|---|---|
| Autovacuum cannot keep up | Old snapshot, slot or prepared transaction | Oldest `backend_xmin`, slot `xmin`, `pg_prepared_xacts` |
| Queries queue behind DDL | `ACCESS EXCLUSIVE` waiting on a long transaction | `pg_locks`, `pg_blocking_pids`, `xact_start` |
| Workers claim nothing | All rows locked or long claim transactions | `pg_locks` tuple locks, worker transaction duration |
| Duplicate effects after retry | Retry without idempotency | Side-effect path inside the transaction |
| Latency rose after adding locks | Lock scope too wide or lock order inconsistent | Rows locked, deadlock rate, wait events |
| Connection pool exhausted | Sessions `idle in transaction` or waiting on locks | `pg_stat_activity`, pool wait metrics |
| Disk does not shrink after delete | Dead tuples, not free space | `n_dead_tup`, `VACUUM` behavior, table size |

## `idle in transaction`

A session that opened a transaction and stopped issuing statements retains its snapshot and any locks. It blocks vacuum and can hold a row lock indefinitely.

```sql
SELECT pid, usename, application_name, state,
       now() - xact_start AS xact_age,
       now() - state_change AS idle_age,
       left(query, 120) AS last_query
FROM pg_stat_activity
WHERE state IN ('idle in transaction', 'idle in transaction (aborted)')
ORDER BY xact_start;
```

Recovery:

1. Identify the application path that opens a transaction and then waits on a network call, user input, a job or a lock.
2. Roll back the session if it is abandoned; cancel first, terminate only if needed and approved.
3. Set `idle_in_transaction_session_timeout` for the role so the next leak self-terminates.
4. Move external calls and user think-time outside the transaction; use an outbox or a two-step claim.
5. Verify the oldest xmin advances after the session ends.

`idle in transaction (aborted)` is especially dangerous: the transaction is already failed but still holds locks until rollback or termination.

## Long report or DDL queue

A reporting transaction with an old snapshot can block `ACCESS EXCLUSIVE`. Because of lock queue ordering, later `ACCESS SHARE` requests wait behind the DDL request, so a single DDL can stall new queries.

Recovery:

- Set `lock_timeout` on the DDL so it fails instead of building an unbounded queue.
- Run long reports on a replica or in a read-only transaction with a bounded `statement_timeout`.
- Reschedule the DDL to a quiet window; do not terminate the report unless approved.
- If the DDL is already queued, check `pg_locks` for waiters and decide whether to cancel the DDL or the blocker.
- For index builds, prefer `CREATE INDEX CONCURRENTLY` where the workload allows; it still takes `SHARE UPDATE EXCLUSIVE` and can fail, leaving an invalid index.

## Prepared transactions

`PREPARE TRANSACTION` detaches a transaction; it keeps locks and an xmin until `COMMIT/ROLLBACK PREPARED`. `max_prepared_transactions` defaults to 0, so the feature is off unless configured.

```sql
SELECT gid, prepared, owner, database
FROM pg_prepared_xacts;

-- Resolve only after identifying the owner and the outcome.
ROLLBACK PREPARED 'gid';
```

An orphaned prepared transaction is not an active session and does not time out. Monitor `pg_prepared_xacts` and alert on age; do not enable two-phase commit without a resolution owner.

## `SKIP LOCKED` starvation and duplicate claims

| Cause | Effect | Fix |
|---|---|---|
| Long claim transaction | Rows stay locked; workers see nothing | Commit the claim quickly; do external work after commit |
| No `LIMIT` | One worker locks the queue | Bound the claim |
| Unindexed predicate | Wide scan and lock contention | Index `(status, run_at)` |
| Claim does not change status | Same rows are reclaimed | Update state in the same transaction |
| Worker crash before commit | Row becomes available after rollback | Ensure retry and idempotency |

`SKIP LOCKED` is not FIFO. If strict order is required, use a broker or serialize the claim.

## Advisory lock leaks

A session-scoped advisory lock survives commit and can be inherited by the next request on a pooled connection. Symptoms: a job never starts, or a lock is held by an idle session with no matching query.

```sql
SELECT locktype, classid, objid, objsubid, mode, granted, pid
FROM pg_locks
WHERE locktype = 'advisory';
```

Recovery: identify the PID and application path, release with the matching unlock function, and switch to a transaction-scoped lock. Confirm the pooler resets session state on release. Never use a session lock for a request-scoped operation.

## Foreign-key and parent-row blocking

An insert into a child table takes `FOR KEY SHARE` on the referenced parent row. A broad `SELECT ... FOR UPDATE` or an update of the parent key conflicts and can block all child inserts.

Recovery:

- Use `FOR NO KEY UPDATE` when the key is not changing.
- Lock only the parent rows needed, by primary key.
- Avoid wrapping child inserts in a transaction that also holds a broad parent lock.
- Check `pg_locks` for `transactionid` waits and the FK-related relation locks.

## Retry storms and duplicate effects

Immediate retries after `40001` or `40P01` synchronize clients and increase contention. A retry that re-executes a side effect duplicates it.

Recovery:

- Add exponential backoff with jitter and a total-time cap; retry only transient SQLSTATEs, never constraint or authorization errors.
- Make the body idempotent with a unique key, idempotency record or outbox, and check commit status before retrying an unknown outcome.
- Measure retry rate and terminal conflicts; a high rate means the contention design is wrong.

## Savepoints and ORM nested transactions

A savepoint can roll back part of a transaction, but it does not release locks acquired before it and does not make an aborted transaction usable without `ROLLBACK TO SAVEPOINT`.

- After an error, the transaction is aborted until `ROLLBACK TO SAVEPOINT`.
- ORMs often emulate nested transactions with savepoints; verify the generated SQL.
- A caught error without a savepoint leaves the transaction unusable; the next statement fails.
- Savepoints do not prevent deadlocks or serialization failures; retry the whole transaction.

## `VACUUM FULL`, `REINDEX` and termination

These are destructive or blocking operations on a live system:

| Operation | Lock | Risk |
|---|---|---|
| `VACUUM FULL` | `ACCESS EXCLUSIVE` | Blocks reads and writes; needs free disk for a rewrite |
| `REINDEX` (non-concurrent) | Table-dependent exclusive lock | Blocks traffic for the duration |
| `REINDEX CONCURRENTLY` | Less blocking | Longer, can fail and leave invalid indexes |
| `pg_terminate_backend` | None, but destructive | Rolls back the session's work; can kill a migration or backup |
| `pg_cancel_backend` | None | Cancels the current statement; transaction may remain open |

Require approval, a named target, a backup or replica, and a rollback plan. Do not run a blanket termination query to clear a lock queue.

## Recovery playbook

1. **Stabilize.** Stop new work that depends on the blocked path; do not add more retries.
2. **Preserve evidence.** Capture `pg_stat_activity`, `pg_locks`, `pg_blocking_pids`, slot and prepared-transaction state, and the relevant log lines.
3. **Find the root holder.** Follow the blocking chain to the session, slot or prepared transaction that pins the horizon.
4. **Choose the least destructive action.** Cancel a waiter, reschedule DDL, roll back an abandoned transaction, or terminate a named session with approval.
5. **Fix the boundary.** Move work out of the transaction, shorten the claim, correct the lock order or add the missing index/constraint.
6. **Verify.** Confirm locks released, xmin advanced, retries stopped and the invariant still holds.
7. **Record.** State what was not measured and what remains risky; do not claim a fix without a concurrent test.

## Sources

- PostgreSQL 19, *Explicit Locking* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/explicit-locking.html
- PostgreSQL 19, *Routine Vacuuming*, accessed 2026-12-07: https://www.postgresql.org/docs/19/routine-vacuuming.html
- PostgreSQL 19, *PREPARE TRANSACTION*, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-prepare-transaction.html
- PostgreSQL 19, *pg_prepared_xacts*, accessed 2026-12-07: https://www.postgresql.org/docs/19/view-pg-prepared-xacts.html
- PostgreSQL 19, *Monitoring Database Activity*, accessed 2026-12-07: https://www.postgresql.org/docs/19/monitoring-stats.html
- PostgreSQL 19, *VACUUM*, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-vacuum.html
- PostgreSQL 19, *Client Connection Defaults* — timeouts, accessed 2026-12-07: https://www.postgresql.org/docs/19/runtime-config-client.html
