# Monitoring concurrency

## When to load this reference

Load when diagnosing a blocking chain, an `idle in transaction` session, rising lock waits, a vacuum horizon problem, or when setting up the queries and timeouts that make contention visible. Load it before terminating a session or changing a timeout.

## `pg_stat_activity` fields that matter

| Column | Meaning | Use |
|---|---|---|
| `pid` | Backend process ID | Target for `pg_blocking_pids` and cancel/terminate |
| `backend_type` | Client backend, autovacuum worker, walsender, etc. | Do not treat a background process as an application session |
| `usename`, `application_name`, `client_addr` | Identity | Attribution and ownership |
| `state` | `active`, `idle`, `idle in transaction`, `idle in transaction (aborted)`, `fastpath function call`, `disabled` | The first triage signal |
| `wait_event_type`, `wait_event` | Why a session is waiting | `Lock`, `LWLock`, `IO`, `Client`, `IPC`, `Timeout` |
| `xact_start`, `query_start`, `state_change` | Transaction, statement and state timestamps | Age of the transaction versus the statement |
| `backend_xid`, `backend_xmin` | Assigned transaction ID and snapshot horizon | Vacuum impact |
| `query`, `query_id` | Current or last statement | Redact before sharing; `query_id` is version-gated |

`state = 'idle in transaction'` means a transaction is open but no statement is running. It holds a snapshot and any locks already taken; it is a common cause of a stalled vacuum.

## Triage queries

```sql
-- Sessions by state and age.
SELECT state, count(*),
       max(now() - xact_start) AS oldest_xact
FROM pg_stat_activity
WHERE backend_type = 'client backend'
GROUP BY state
ORDER BY count(*) DESC;

-- Long transactions and idle-in-transaction sessions.
SELECT pid, usename, application_name, state,
       now() - xact_start AS xact_age,
       now() - state_change AS state_age,
       left(query, 120) AS query
FROM pg_stat_activity
WHERE xact_start IS NOT NULL
  AND now() - xact_start > interval '1 minute'
ORDER BY xact_start;

-- Who blocks whom.
SELECT pid, pg_blocking_pids(pid) AS blockers,
       wait_event_type, wait_event, state,
       left(query, 120) AS query
FROM pg_stat_activity
WHERE cardinality(pg_blocking_pids(pid)) > 0;

-- Lock waits, granted or not.
SELECT locktype, relation::regclass, mode, granted, pid,
       waitstart
FROM pg_locks
WHERE NOT granted
ORDER BY waitstart;
```

`waitstart` is version-gated; otherwise use `state_change`. A blocked session may block others, so follow the chain.

## Reading `pg_locks`

| `locktype` | Object fields | Typical meaning |
|---|---|---|
| `relation` | `relation` | Table, index or sequence lock |
| `tuple` | `relation`, `page`, `tuple` | Row-level lock on a specific tuple |
| `transactionid` | `transactionid` | Waiting for a transaction to finish |
| `virtualxid` | `virtualxid` | Waiting for a virtual transaction ID |
| `advisory` | `classid`, `objid`, `objsubid` | Application advisory lock |
| `extension` | `classid`, `objid` | Extension-managed lock |
| `object` | `database`, `classid`, `objid` | Non-relation object |

Join `pg_locks.pid` to `pg_stat_activity.pid` for identity. A granted lock with no waiter is normal; focus on `granted = false` and the sessions that hold the conflicting modes.

```sql
SELECT a.pid, a.state, a.query,
       l.locktype, l.relation::regclass, l.mode, l.granted
FROM pg_locks l
JOIN pg_stat_activity a USING (pid)
WHERE l.relation IS NOT NULL
ORDER BY a.pid, l.granted DESC;
```

## Timeouts

| Setting | Measures | Typical use |
|---|---|---|
| `lock_timeout` | Time spent waiting for a lock | Bound a queue claim, DDL or a hot-row update; error `55P03` |
| `statement_timeout` | Total statement duration, including lock wait | Bound a user query; error `57014` |
| `idle_in_transaction_session_timeout` | Idle time inside an open transaction | Kill leaked transactions; releases locks and xmin |
| `idle_session_timeout` | Idle time outside a transaction | Reap abandoned pooled sessions; version-gated |
| `transaction_timeout` | Total transaction duration | Bound multi-statement transactions; version-gated |
| `deadlock_timeout` | Wait before deadlock detection and lock-wait logging | Detection latency, not a user-facing timeout |

```sql
-- Scope a timeout to one transaction; do not leak it through a pooler.
BEGIN;
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '30s';
-- work
COMMIT;
```

Set `lock_timeout` below `statement_timeout` so a lock wait fails with a precise error before the whole statement is cancelled. `idle_in_transaction_session_timeout` should be finite for every application role; an abandoned transaction is a correctness and vacuum risk, not only a performance one.

`SET` at session scope survives on a pooled connection and affects the next request; use `SET LOCAL` or reset state on release. Transaction pooling may not preserve settings, prepared statements or session advisory locks.

## Logging

| Setting | Effect |
|---|---|
| `log_lock_waits` | Logs a statement that waits longer than `deadlock_timeout` |
| `deadlock_timeout` | Detection and logging threshold |
| `log_min_duration_statement` | Logs slow statements; can be sampled by the workload |
| `log_statement` | Logs statement text; high volume and sensitive |
| `track_io_timing` | Enables I/O timing in `EXPLAIN (BUFFERS)` and statistics; adds overhead |
| `track_activities` | Required for `pg_stat_activity`; normally on |

Logs answer questions that live queries cannot: what happened during a past deadlock, which statement held the lock, and how long the wait was. Set retention and access control before enabling verbose logging; query text can contain personal data.

## Vacuum and horizon monitoring

```sql
-- Oldest snapshots that can retain dead tuples.
SELECT pid, state, xact_start, backend_xmin, left(query, 100) AS query
FROM pg_stat_activity
WHERE backend_xmin IS NOT NULL
ORDER BY age(backend_xmin) DESC;

SELECT slot_name, active, xmin, catalog_xmin, restart_lsn
FROM pg_replication_slots;

SELECT gid, prepared, owner, database
FROM pg_prepared_xacts;
```

The oldest `backend_xmin`, slot `xmin`/`catalog_xmin` and prepared transaction determines what vacuum cannot remove. A dropped slot or a resolved prepared transaction releases the horizon; a leaked `idle in transaction` session does not until it ends.

`pg_stat_database.deadlocks` counts detected deadlocks per database; `temp_files` and `temp_bytes` show spill; `xact_commit` and `xact_rollback` show transaction volume. These are counters since the last statistics reset; record the reset time or compare deltas.

## Progress and maintenance views

- `pg_stat_progress_vacuum`: phase, heap blocks scanned and vacuumed, index vacuum count.
- `pg_stat_progress_create_index`: phase and blocks for a concurrent index build.
- `pg_stat_user_tables`: dead tuples, last vacuum/analyze, HOT update counts.

These distinguish "vacuum is behind" from "vacuum cannot run because a session pins the horizon".

## Intervention rules

- Prefer cancelling the waiting statement with `pg_cancel_backend` over terminating the holder.
- Terminate only a named PID with approval and a blast-radius statement; `pg_terminate_backend` rolls back its transaction and releases locks.
- Never run a blanket "kill all blockers" query. It can kill migrations, backups and replication.
- After terminating, verify that the lock is released and the queue drains; a new `ACCESS EXCLUSIVE` waiter may already be queued.
- Record the evidence before intervening: `pg_stat_activity`, `pg_locks`, log excerpt, timestamps.

## Monitoring checklist

- A dashboard or query for sessions by state, oldest transaction and lock waits.
- An alert for `idle in transaction` older than the agreed threshold.
- An alert for the oldest xmin horizon and inactive replication slots.
- A timeout policy per role: `lock_timeout`, `statement_timeout`, `idle_in_transaction_session_timeout`.
- A retention and access policy for query text and logs.
- A tested runbook for a blocking chain, including who may terminate a session.

## Sources

- PostgreSQL 19, *Monitoring Database Activity* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/monitoring-stats.html
- PostgreSQL 19, *pg_locks*, accessed 2026-12-07: https://www.postgresql.org/docs/19/view-pg-locks.html
- PostgreSQL 19, *Explicit Locking*, accessed 2026-12-07: https://www.postgresql.org/docs/19/explicit-locking.html
- PostgreSQL 19, *Client Connection Defaults* — timeouts, accessed 2026-12-07: https://www.postgresql.org/docs/19/runtime-config-client.html
- PostgreSQL 19, *Lock Management*, accessed 2026-12-07: https://www.postgresql.org/docs/19/runtime-config-locks.html
- PostgreSQL 19, *Error Reporting and Logging*, accessed 2026-12-07: https://www.postgresql.org/docs/19/runtime-config-logging.html
- PostgreSQL 19, *Progress Reporting*, accessed 2026-12-07: https://www.postgresql.org/docs/19/progress-reporting.html
- PostgreSQL 19, *System Administration Functions* — cancel/terminate, accessed 2026-12-07: https://www.postgresql.org/docs/19/functions-admin.html
