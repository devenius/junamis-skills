# Schema and hypertables

Load this reference when designing a hypertable, changing its dimensions or chunk interval, or reviewing indexes on time-series data. Verify every function and column name against the installed extension version; TimescaleDB's API has changed across releases.

## Start from the workload, not the feature

Write down the dominant query shapes before creating anything:

- latest value per device or tenant (`ORDER BY time DESC LIMIT 1`);
- a time range for one tenant or device;
- a range across all series for a dashboard;
- a rollup by minute, hour or day;
- a retention or audit query over old data.

A hypertable that serves the first three well usually needs a time index and a composite `(tenant, time)` index. An index that serves none of them is write amplification.

## Hypertable anatomy

A hypertable is a PostgreSQL table partitioned into chunks by time and, optionally, by space dimensions such as tenant or device hash. Queries still use ordinary SQL; the planner excludes chunks using constraints. The chunk interval is the main physical knob.

- The time column must be `NOT NULL` and should be `timestamptz` with a documented zone policy.
- Chunks are created on insert for the range being written. A burst of late data can create many chunks at once.
- Constraints, triggers and foreign keys behave as on a PostgreSQL table, but not every PostgreSQL feature is supported on every chunk operation. Check the installed version's limitations before relying on one.
- Space partitioning is for data isolation and parallel chunk exclusion, not for query speed by itself. Add a dimension only when a filter on it is proven and the extra chunk count is acceptable.

## Chunk interval sizing

There is no universal value. Reason from:

| Factor | Effect of a small chunk | Effect of a large chunk |
|---|---|---|
| Planning | Many chunks, more planning work | Fewer chunks |
| Pruning | Fine-grained exclusion | Coarse exclusion |
| Retention | Precise deletion window | Deletes more data than intended |
| Compression | Small compressed units | Better ratio, longer rewrites |
| Index size | Small per-chunk indexes | Larger indexes per chunk |
| Insert bursts | More chunk creation | Fewer chunk creations |

A practical starting point is a chunk that holds the hot working set used by dashboards, then adjust from measured plans. Use `set_chunk_time_interval()` only with a reason, and remember that existing chunks keep their interval unless you rewrite them.

## Index design

- The default time index helps range scans and `ORDER BY time`.
- Add a composite index whose leading columns are the equality filters used most often, followed by time descending.
- Unique constraints on a hypertable must be compatible with its partitioning. Verify the exact rule for the installed version before promising a unique key; often the time column must be part of it.
- Every index is created per chunk. Ten indexes on a table that creates a chunk per hour is ten index builds per hour.
- Remove unused indexes deliberately; `pg_stat_user_indexes` is evidence, not intuition.

## DDL and migration discipline

- Create the hypertable, indexes and policies in a migration, not by hand in production.
- Backfilling a large range creates chunks and WAL at the rate of the insert. Batch it, watch replication lag and disk, and set `statement_timeout`/`lock_timeout`.
- Changing a hypertable setting is DDL. It can take locks that queue application traffic; rehearse on a restore and use a window.
- `drop_chunks()` is irreversible. Require approval, a verified backup and a named time range; prefer a retention policy for routine deletion.
- Do not edit TimescaleDB's internal catalogs. Use the documented API or a forward migration.

## Discovery queries

```sql
SELECT extversion FROM pg_extension WHERE extname = 'timescaledb';
SELECT * FROM timescaledb_information.hypertables;
SELECT * FROM timescaledb_information.chunks LIMIT 20;
SELECT hypertable_name, indexname FROM pg_indexes
WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
ORDER BY 1;
```

If a view or column is missing, check the version-specific documentation rather than substituting a guess.

## Anti-patterns

- Creating a hypertable for a small table that would be fine as an ordinary indexed table.
- Adding a space dimension "for scale" without a query that filters on it.
- One index per column, or an index copied from an OLTP schema.
- Backfilling years of data in one transaction at peak traffic.
- Treating `drop_chunks()` as a routine cleanup command.
