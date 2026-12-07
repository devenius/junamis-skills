# Vacuum, bloat and transaction-ID wraparound

## When to load this reference

Load when autovacuum is not keeping up, a table or index is suspected of bloat, `age(datfrozenxid)` is rising, a long transaction or replication slot is holding back cleanup, or an emergency freeze must be planned. This reference covers PostgreSQL mechanisms; query-plan tuning belongs to `postgresql-queries`.

## The contract

MVCC keeps old row versions visible to older snapshots. `VACUUM` marks space reusable but does not return it to the operating system; `VACUUM FULL` and `CLUSTER` rewrite the table and do. Vacuum also freezes old transaction IDs so the 32-bit XID space can wrap without ambiguity. Freezing is therefore an availability requirement, not housekeeping.

Three horizons matter:

- **Dead tuples** accumulate until vacuum removes them. Long-running transactions and slots keep the `xmin` horizon old, so newer dead tuples cannot be removed.
- **Table bloat** is dead space plus free space plus index bloat. `n_dead_tup` is an estimate from statistics, not a bloat measurement.
- **Wraparound** is the distance between the oldest unfrozen XID and the 2^31 limit. It cannot be postponed safely.

## Discovery

```sql
SELECT relname, n_live_tup, n_dead_tup, n_mod_since_analyze,
       last_vacuum, last_autovacuum, last_analyze, last_autoanalyze
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 20;

SELECT pid, usename, state, now() - xact_start AS xact_age,
       now() - state_change AS state_age, backend_xid, backend_xmin,
       wait_event_type, wait_event
FROM pg_stat_activity
WHERE xact_start IS NOT NULL
ORDER BY xact_start
LIMIT 20;

SELECT slot_name, slot_type, active, xmin, catalog_xmin, restart_lsn
FROM pg_replication_slots
ORDER BY slot_name;

SELECT gid, prepared, owner, database FROM pg_prepared_xacts;
```

`backend_xmin` and `backend_xid` are populated only while a backend holds a snapshot or an assigned XID. A slot's `xmin` or `catalog_xmin` can hold the horizon even when no client is connected.

## Autovacuum settings

Verify defaults in the deployed major; do not quote this table as current for an unknown version.

| Setting | Typical default | Scope | Effect |
|---|---|---|---|
| `autovacuum` | `on` | system | Master switch; disabling it is almost always wrong. |
| `autovacuum_max_workers` | `3` | system | Concurrent workers; more workers do not raise the global cost budget. |
| `autovacuum_max_parallel_workers` | `0` | system/table | PostgreSQL 19+; parallel workers for one autovacuum's index vacuum/cleanup, capped by `max_parallel_workers`; `0` disables. |
| `autovacuum_naptime` | `1min` | system | Delay between scheduling passes. |
| `autovacuum_vacuum_threshold` | `50` | system/table | Dead tuples before vacuum, added to the scale term. |
| `autovacuum_vacuum_scale_factor` | `0.2` | system/table | Fraction of the table that must be dead; 20% is far too high for a large hot table. |
| `autovacuum_vacuum_insert_threshold` | `1000` | system/table | Insert-only tables need vacuum for freezing and visibility map; PostgreSQL 13+. |
| `autovacuum_vacuum_insert_scale_factor` | `0.2` | system/table | Insert scale term; PostgreSQL 13+. |
| `autovacuum_analyze_threshold` | `50` | system/table | Changed rows before analyze. |
| `autovacuum_analyze_scale_factor` | `0.1` | system/table | Analyze scale term. |
| `autovacuum_vacuum_cost_limit` | `-1` | system/table | Uses `vacuum_cost_limit` (200) when negative. |
| `autovacuum_vacuum_cost_delay` | `2ms` | system/table | Throttle; PostgreSQL 12+ default, older majors used 20ms. |
| `autovacuum_freeze_max_age` | `200000000` | system | Forces anti-wraparound vacuum; maximum 2 billion. |
| `vacuum_freeze_min_age` | `50000000` | system/table | Minimum age before freezing a row. |
| `vacuum_freeze_table_age` | `150000000` | system/table | Age at which vacuum scans all pages to freeze. |
| `autovacuum_multixact_freeze_max_age` | `400000000` | system | Multixact equivalent. |
| `autovacuum_work_mem` | `-1` | system | Per-worker memory; `-1` uses `maintenance_work_mem`. |

Tune the table, not the whole cluster, for a known hot table:

```sql
ALTER TABLE app.events SET (
  autovacuum_vacuum_scale_factor = 0.02,
  autovacuum_vacuum_threshold = 1000,
  autovacuum_vacuum_cost_limit = 2000,
  autovacuum_vacuum_cost_delay = 2
);
ALTER TABLE app.events SET (autovacuum_analyze_scale_factor = 0.01);
```

For a very large table, a low scale factor still means many dead tuples; combine it with a threshold that triggers often enough.

## Bloat measurement

`pgstattuple` reads the table and returns physical statistics:

```sql
CREATE EXTENSION IF NOT EXISTS pgstattuple;
SELECT * FROM pgstattuple('app.events');
-- table_len, tuple_count, tuple_len, tuple_percent,
-- dead_tuple_count, dead_tuple_len, dead_tuple_percent,
-- free_space, free_percent
```

`pgstattuple_approx('app.events')` is faster and approximate. Both are scans: run them off-peak on a replica where the extension and privileges exist, and state that the result is a snapshot. Index bloat needs a separate method; `n_dead_tup` is a heuristic.

## Choosing a repair

| Command | Lock | Rewrites table | Use when |
|---|---|---|---|
| `VACUUM` | `SHARE UPDATE EXCLUSIVE` | No | Routine cleanup and freezing; concurrent DML continues. |
| `VACUUM (FREEZE)` | `SHARE UPDATE EXCLUSIVE` | No | Forcing freeze on the oldest relations. |
| `VACUUM (FULL)` | `ACCESS EXCLUSIVE` | Yes | Reclaiming disk with an outage; needs free space equal to a new copy. |
| `CLUSTER` | `ACCESS EXCLUSIVE` | Yes | Reordering by an index and rewriting; not an online operation. |
| `REPACK` | `ACCESS EXCLUSIVE` | Yes | PostgreSQL 19+ built-in rewrite when an outage is acceptable. |
| `REPACK CONCURRENTLY` | Brief `ACCESS EXCLUSIVE` at the final swap | Yes, into a new relation | PostgreSQL 19+ online repair where the prerequisites hold. |
| `pg_repack` | Brief `ACCESS EXCLUSIVE` at swap | Yes, into a new relation | Online bloat repair on pre-19 or where the extension is already standard; requires triggers, free disk and a window. |
| `REINDEX CONCURRENTLY` | `SHARE UPDATE EXCLUSIVE` | Index only | Rebuilding a bloated or invalid index; PostgreSQL 12+. |

`VACUUM FULL` on a large production table is an outage. Get explicit approval and confirm disk headroom. On PostgreSQL 19+, `REPACK`/`REPACK CONCURRENTLY` are first-class options; `REPACK CONCURRENTLY` is unavailable on partitioned and `UNLOGGED` tables, tables without a primary key or index-based replica identity, system catalogs, and non-heap access methods. It takes `ACCESS EXCLUSIVE` at the final swap, is not MVCC-safe for snapshots taken earlier, and can fail after heavy concurrent change. `pg_repack` remains valid for older majors or where it is already the operational standard.

## Wraparound

```sql
SELECT datname, age(datfrozenxid) AS xid_age
FROM pg_database
ORDER BY xid_age DESC;

SELECT relname, age(relfrozenxid) AS xid_age, age(relminmxid) AS mxid_age
FROM pg_class
WHERE relkind IN ('r', 'm', 't')
ORDER BY xid_age DESC
LIMIT 20;
```

- `age()` is the number of transactions since the oldest unfrozen XID. The hard limit is approximately 2.147 billion.
- `autovacuum_freeze_max_age` (200 million by default) forces an anti-wraparound vacuum even when autovacuum is otherwise disabled.
- `vacuum_freeze_table_age` controls when a vacuum scans all pages; `vacuum_freeze_min_age` controls which rows are frozen during that scan.
- `autovacuum_freeze_max_age` can be raised to delay the forced scan, but doing so narrows the safety margin. Do not raise it to postpone wraparound.
- Multixacts have a separate age and limit; check `mxid_age(relminmxid)`.

Derive alert thresholds from the configured freeze age: warn when the oldest database reaches `autovacuum_freeze_max_age`, page at a level the team has time to act on, and treat anything above roughly 1.5 billion as an emergency even if the server still accepts writes. Record the chosen numbers and owner.

## Emergency sequence

1. Stop new long-running work. Identify the oldest transactions and slots; terminate a backend only with approval (`pg_terminate_backend(pid)`), and drop or advance an abandoned slot deliberately.
2. Check prepared transactions (`pg_prepared_xacts`) and logical slots' `catalog_xmin`; both can hold the horizon.
3. Lower throttling for the maintenance session only: `SET vacuum_cost_delay = 0; SET vacuum_cost_limit = 10000;`.
4. Run `VACUUM (FREEZE, VERBOSE) oldest_relation;` on the oldest relations first, in decreasing age. Monitor `pg_stat_progress_vacuum`.
5. If the server has already stopped accepting transactions, use the documented single-user recovery procedure. Stop the server, start `postgres --single`, vacuum the oldest databases and tables, then restart. Rehearse this on a copy; it is not a procedure to improvise.
6. After recovery, fix the cause: long transactions, idle-in-transaction sessions, abandoned slots, insufficient workers or cost limits.

`idle_in_transaction_session_timeout`, `statement_timeout` and `lock_timeout` prevent recurrence. A monitoring query on `pg_stat_activity` is not a substitute for setting them.

## Sources

- PostgreSQL 19, *Routine Vacuuming*: https://www.postgresql.org/docs/19/routine-vacuuming.html (referenced 2026-12-07).
- PostgreSQL 19, *Autovacuum* configuration: https://www.postgresql.org/docs/19/runtime-config-autovacuum.html (referenced 2026-12-07).
- PostgreSQL 19, *Monitoring Database Activity* and `pg_stat_progress_vacuum`: https://www.postgresql.org/docs/19/monitoring-stats.html (referenced 2026-12-07).
- PostgreSQL 19, `pgstattuple`: https://www.postgresql.org/docs/19/pgstattuple.html (referenced 2026-12-07).
- pg_repack documentation: https://reorg.github.io/pg_repack/ (referenced 2026-12-07; extension version must match the server major).
- OWASP, *Database Security Cheat Sheet* (privileged maintenance): https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html (referenced 2026-12-07).
