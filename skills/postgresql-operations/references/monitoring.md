# Monitoring and alerting

## When to load this reference

Load when choosing production metrics, writing alert queries, assigning alert ownership, or explaining why a PostgreSQL dashboard is not actionable. Thresholds here are examples to derive from the instance's configuration and measured baseline, not universal constants.

## Design rules

- Alert on user-visible symptoms and hard limits first: writes failing, replication stopped, disk projected to fill, wraparound age, backup age, restore age.
- Every alert needs an owner, a runbook link, a severity and a clear first action. An alert without an owner is noise.
- Derive numeric thresholds from settings (`max_connections`, `autovacuum_freeze_max_age`, `max_slot_wal_keep_size`, RPO/RTO) and from measured headroom. Record the derivation.
- Separate **page** (act now, user impact or imminent loss of recoverability) from **ticket** (trend or hygiene). Do not page on cache hit ratio.
- Measure before tightening. A threshold that fires every night trains people to ignore it.
- Give the monitoring identity `pg_monitor` (or `pg_read_all_stats`) rather than superuser; without it, other sessions and some statistics columns are hidden or null.

## Signal inventory

| Area | Primary source | What it answers |
|---|---|---|
| Connections | `pg_stat_activity`, `max_connections` | Are we near connection or worker limits? Who is waiting? |
| Throughput and errors | `pg_stat_database` | Commits, rollbacks, deadlocks, temp spills, checksum failures. |
| Latency and waits | `pg_stat_activity`, `pg_stat_statements` | What is waiting, on what, for how long. |
| Locks | `pg_locks`, `pg_blocking_pids()` | Is a blocking chain growing? |
| Vacuum and freeze | `pg_stat_user_tables`, `pg_database`, `pg_stat_progress_vacuum` | Dead tuples, last vacuum, XID and multixact age. |
| WAL and archiving | `pg_stat_wal`, `pg_stat_archiver` | WAL volume, archive failures, recoverability. |
| Checkpoints and I/O | `pg_stat_bgwriter`, `pg_stat_checkpointer` (17+), `pg_stat_io` (16+) | Write amplification, fsync stalls, eviction pressure. |
| Replication | `pg_stat_replication`, `pg_stat_replication_slots` | Lag, sync state, retained WAL. |
| Slots | `pg_replication_slots` | Disk at risk from an inactive consumer. |
| Disk and capacity | OS, provider metrics | Time to full, not just percent used. |
| Backup and restore | Backup system, `pg_stat_archiver`, runbook record | Last successful backup and last proven restore. |
| Availability | Provider or probe | Can clients connect and write? |

## Queries

**Connections and waits**

```sql
SELECT count(*) AS total,
       count(*) FILTER (WHERE state = 'active') AS active,
       count(*) FILTER (WHERE state = 'idle in transaction') AS idle_in_tx,
       count(*) FILTER (WHERE wait_event_type = 'Lock') AS lock_waiters
FROM pg_stat_activity
WHERE backend_type = 'client backend';

SHOW max_connections;
SHOW superuser_reserved_connections;
```

**Database activity**

```sql
SELECT datname, xact_commit, xact_rollback, deadlocks,
       temp_files, temp_bytes, blks_read, blks_hit,
       tup_inserted, tup_updated, tup_deleted, stats_reset
FROM pg_stat_database
WHERE datname IS NOT NULL;
```

`blks_hit / (blks_hit + blks_read)` is a shared-buffer hit ratio, not a statement cache ratio and not a health score. A low value can be normal for a large analytical workload; a high value can hide repeated large scans. Use it as a trend with `pg_stat_io`, not as a page.

**Long transactions and blockers**

```sql
SELECT pid, usename, datname, state, now() - xact_start AS xact_age,
       now() - state_change AS state_age, wait_event_type, wait_event,
       left(query, 120) AS query
FROM pg_stat_activity
WHERE xact_start IS NOT NULL AND pid <> pg_backend_pid()
ORDER BY xact_start
LIMIT 20;

SELECT blocked.pid AS blocked_pid, blocking.pid AS blocking_pid,
       now() - blocked.query_start AS blocked_age,
       left(blocked.query, 100) AS blocked_query,
       left(blocking.query, 100) AS blocking_query
FROM pg_stat_activity blocked
JOIN LATERAL unnest(pg_blocking_pids(blocked.pid)) AS b(pid) ON true
JOIN pg_stat_activity blocking ON blocking.pid = b.pid
WHERE cardinality(pg_blocking_pids(blocked.pid)) > 0;
```

**Vacuum and wraparound**

```sql
SELECT datname, age(datfrozenxid) AS xid_age
FROM pg_database ORDER BY xid_age DESC;

SELECT relname, n_dead_tup, n_mod_since_analyze,
       last_vacuum, last_autovacuum, last_analyze, last_autoanalyze
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC LIMIT 20;

SELECT * FROM pg_stat_progress_vacuum;
```

**WAL and archiving**

```sql
SELECT * FROM pg_stat_wal;   -- PostgreSQL 14+

SELECT archived_count, failed_count, last_archived_wal, last_archived_time,
       last_failed_wal, last_failed_time, stats_reset
FROM pg_stat_archiver;
```

**Checkpoints and I/O**

```sql
-- PostgreSQL 17+: checkpoint counters are here
SELECT * FROM pg_stat_checkpointer;

-- PostgreSQL 16 and earlier: checkpoint counters are in pg_stat_bgwriter
SELECT checkpoints_timed, checkpoints_req, checkpoint_write_time,
       checkpoint_sync_time, buffers_checkpoint, buffers_clean,
       maxwritten_clean, buffers_backend, buffers_backend_fsync, buffers_alloc
FROM pg_stat_bgwriter;

-- PostgreSQL 16+
SELECT backend_type, object, context, reads, writes, extends, hits, evictions
FROM pg_stat_io;
```

`pg_stat_io` and `pg_stat_checkpointer` do not exist on older majors; a dashboard that queries them unconditionally breaks after a downgrade test or on a mixed fleet. Gate by `server_version_num` and keep a fallback view.

**Replication and slots**

```sql
SELECT application_name, state, sync_state,
       pg_wal_lsn_diff(sent_lsn, replay_lsn) AS replay_behind_bytes,
       write_lag, flush_lag, replay_lag
FROM pg_stat_replication;

SELECT slot_name, active, wal_status,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS retained
FROM pg_replication_slots
ORDER BY pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn) DESC NULLS LAST;
```

## Alert ownership

| Signal | Suggested threshold | Severity | First owner |
|---|---|---|---|
| Wraparound age | Warn at `autovacuum_freeze_max_age`; page well before 1.5 billion, based on time to act | Page | Database on-call |
| Replication stopped or `wal_status = lost` | Any stopped standby; any lost slot | Page | Database on-call |
| Slot retained WAL | Warn at 20% of free disk, page at 50% or at `max_slot_wal_keep_size` | Page | Database on-call, consumer owner |
| Archive failure | `failed_count` rising and no success within two `archive_timeout` periods | Page | Database on-call |
| Backup age | Older than twice the cadence or beyond RPO | Page | Backup owner |
| Restore age | Older than the drill policy | Ticket, escalate if overdue | Database owner |
| Connections | Warn at 70% and page at 85% of usable `max_connections` | Page | Application owner and database on-call |
| Disk projected full | Less than 24 hours at the current growth rate, or above 85% | Page | Platform and database on-call |
| Long transaction | Exceeds the vacuum or lock policy; derive from workload | Page if blocking or holding `xmin` | Application owner |
| Deadlocks | Rising rate or a specific workload spike | Ticket | Application owner |
| Forced checkpoints | `checkpoints_req` dominates `checkpoints_timed` | Ticket | Database on-call |
| Temp spill | `temp_bytes` grows faster than baseline | Ticket | Query owner |
| Cache hit ratio | A sustained drop from baseline | Ticket | Database on-call |

The database on-call owns the mechanism; the application owner owns a connection leak or a long transaction originating in code; the platform owner owns provider failover and disk expansion; the security owner owns audit-log health. Record the split in the runbook, not only in a dashboard.

## Dashboards that earn their place

1. **Availability:** can a client connect and commit? Error rate, failover state.
2. **Recoverability:** archive success, last backup, last restore, WAL retention, slot retention.
3. **Saturation:** connections, CPU, IOPS, disk time-to-full, WAL generation.
4. **Vacuum:** oldest XID age, dead tuples, autovacuum duration, progress.
5. **Replication:** byte lag, replay time, sync state, slot status.

Put the deployed version and the failover role on the dashboard.

## Sources

- PostgreSQL 19, *Monitoring Database Activity*: https://www.postgresql.org/docs/19/monitoring.html (referenced 2026-12-07).
- PostgreSQL 19, *The Statistics Collector*: https://www.postgresql.org/docs/19/monitoring-stats.html (referenced 2026-12-07).
- PostgreSQL 19, *Monitoring Disk Usage* and *Routine Vacuuming*: https://www.postgresql.org/docs/19/routine-vacuuming.html (referenced 2026-12-07).
- PostgreSQL 19, `pg_stat_archiver` and `pg_stat_wal`: https://www.postgresql.org/docs/19/monitoring-stats.html (referenced 2026-12-07).
- Google SRE Workbook, *Alerting on SLOs*: https://sre.google/workbook/alerting-on-slos/ (referenced 2026-12-07).
- OWASP, *Database Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html (referenced 2026-12-07).
