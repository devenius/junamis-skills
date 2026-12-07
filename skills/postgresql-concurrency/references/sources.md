# Sources and version notes

## When to load this reference

Load when confirming a locking clause, timeout or monitoring column against the installed major, or when a behavior differs between PostgreSQL releases. Load it before citing a default or a feature that may not exist on the server.

## Verification method

1. `SHOW server_version;` and `SHOW server_version_num;`.
2. `SHOW default_transaction_isolation;` and each relevant timeout.
3. Confirm extensions and pooler mode; some features are provider-gated.
4. Read the matching page under `https://www.postgresql.org/docs/<major>/`.
5. Record the major, page and access date with the claim.

The `current` alias moves with the newest release. Cite the numbered page for a reproducible answer.

## Official pages

| Topic | Page | Use for |
|---|---|---|
| MVCC | `mvcc.html` | Tuple visibility, snapshots, dead tuples |
| Isolation | `transaction-iso.html` | Levels, anomalies, serialization failures |
| Explicit locking | `explicit-locking.html` | Row/table modes, compatibility, deadlocks, advisory locks |
| `SELECT` | `sql-select.html` | `FOR UPDATE/SHARE`, `NOWAIT`, `SKIP LOCKED` |
| `LOCK` | `sql-lock.html` | Explicit table modes |
| `BEGIN` / `SET TRANSACTION` | `sql-begin.html`, `sql-set-transaction.html` | Isolation and read-only/deferrable scope |
| Vacuum | `routine-vacuuming.html`, `sql-vacuum.html` | Dead tuples, freeze, xmin horizon |
| HOT | `storage-hot.html` | Heap-only updates and fillfactor |
| Visibility map | `storage-vm.html` | Index-only scans and all-visible pages |
| Activity | `monitoring-stats.html` | `pg_stat_activity`, `pg_locks`, progress views |
| `pg_locks` | `view-pg-locks.html` | Lock object fields and modes |
| Prepared transactions | `sql-prepare-transaction.html`, `view-pg-prepared-xacts.html` | Two-phase commit and orphans |
| Replication slots | `view-pg-replication-slots.html` | `xmin`, `catalog_xmin`, inactive slots |
| Timeouts | `runtime-config-client.html` | `lock_timeout`, `statement_timeout`, idle timeouts |
| Deadlock | `runtime-config-locks.html` | `deadlock_timeout` |
| Logging | `runtime-config-logging.html` | `log_lock_waits`, statement logging |
| Error codes | `errcodes-appendix.html` | `40001`, `40P01`, `55P03`, `57014` |
| Admin functions | `functions-admin.html` | `pg_blocking_pids`, cancel/terminate |

The documentation index is `https://www.postgresql.org/docs/19/`. Swap the major segment only after confirming the page and feature exist there.

## Version-sensitive features

| Feature | Introduced (verify on target) | Consequence |
|---|---|---|
| `FOR NO KEY UPDATE` / `FOR KEY SHARE` | 9.3 | Older majors only have `FOR UPDATE`/`FOR SHARE`; FK blocking differs. |
| `SKIP LOCKED`, `NOWAIT` in locking clause | 9.5 | Queue patterns are unavailable before it. |
| `idle_in_transaction_session_timeout` | 9.6 | Older majors cannot self-terminate a leaked transaction. |
| `pg_blocking_pids` | 9.6 | Manual `pg_locks` joins needed before it. |
| `wait_event_type` / `wait_event` | 9.6 | Older activity views lack wait attribution. |
| `backend_xmin` in activity | 9.4 | Horizon diagnosis differs on older majors. |
| `idle_session_timeout` | 14 | Session reaping outside a transaction is version-gated. |
| `pg_locks.waitstart` | 14 | Wait age must be inferred from other timestamps before it. |
| `pg_stat_activity.query_id` | 14 | Query attribution differs on older majors. |
| `transaction_timeout` | 17 | Total transaction duration cannot be bounded before it. |
| `pg_current_snapshot()` | Newer majors | Use `txid_current_snapshot()` where absent. |
| Progress reporting for index/cluster | 12 | Check the installed major's progress views. |

When a clause is absent, give the fallback: `FOR UPDATE` with narrower scope, application-level serialization, or a monitoring query that does not depend on the new column. Never silently emit syntax the server cannot parse.

## Claim-to-evidence map

| Claim | Evidence to demand |
|---|---|
| "This isolation prevents the anomaly" | The anomaly definition, the level, and a concurrent test |
| "The transaction is blocked by PID X" | `pg_blocking_pids` plus the corresponding `pg_locks` rows |
| "A long transaction holds vacuum" | Oldest `backend_xmin`, slot `xmin`, prepared transaction age |
| "The queue is starved by long claims" | Claim transaction duration and locked tuple count |
| "The retry is safe" | Idempotency key or outbox plus a forced `40001`/`40P01` test |
| "The timeout fixes the stall" | Timeout value, error SQLSTATE, and release of locks |
| "The lock mode is sufficient" | The invariant, the mode's conflict matrix, and the interleaving test |
| "Terminating the session is safe" | Named PID, owner, work in flight, approval, and rollback impact |

## Cautions

- Managed services may restrict `pg_terminate_backend`, extensions, `log_lock_waits` or `track_io_timing`; verify permissions.
- Poolers differ in session-state preservation. Test advisory locks, prepared statements and `SET` through the real mode.
- `pg_stat_activity` and logs expose query text and identifiers; restrict access and redact.
- Community articles may describe another engine's isolation table. Use PostgreSQL's own anomaly behavior.

## Sources

- PostgreSQL 19 documentation index (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/
- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-07: https://www.postgresql.org/docs/19/transaction-iso.html
- PostgreSQL 19, *Explicit Locking*, accessed 2026-12-07: https://www.postgresql.org/docs/19/explicit-locking.html
- PostgreSQL 19, *Concurrency Control*, accessed 2026-12-07: https://www.postgresql.org/docs/19/mvcc.html
- PostgreSQL 19, *Monitoring Database Activity*, accessed 2026-12-07: https://www.postgresql.org/docs/19/monitoring-stats.html
- PostgreSQL 19, *Client Connection Defaults*, accessed 2026-12-07: https://www.postgresql.org/docs/19/runtime-config-client.html
- PostgreSQL 19, *Routine Vacuuming*, accessed 2026-12-07: https://www.postgresql.org/docs/19/routine-vacuuming.html
- PostgreSQL 19 release notes, accessed 2026-12-07: https://www.postgresql.org/docs/19/release-19.html
