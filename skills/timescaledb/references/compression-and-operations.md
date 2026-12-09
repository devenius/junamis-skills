# Compression and operations

Load this reference when adding columnstore compression, planning a TimescaleDB or PostgreSQL upgrade, designing backup/restore, or monitoring a time-series deployment.

## Compression and the columnstore

TimescaleDB compresses chunks into a columnar representation. Newer documentation calls this the columnstore or Hypercore; older releases and APIs call it compression. The compression APIs remain supported even where the newer names are preferred, so use the names the installed version documents and do not mix them blindly.

What compression does:

- stores a chunk column-wise with encoding chosen for the data;
- reduces disk and often speeds up large scans;
- adds CPU to decompress for selective reads and to modify compressed data;
- is configured per hypertable with segment-by and order-by settings.

Choosing settings:

- `segmentby` columns are the equality predicates used by most queries (tenant, device, metric name). Each segment is compressed independently.
- The order within a segment should match the time-range and sort pattern of the dominant query.
- A high segment cardinality creates many small compressed groups and can hurt more than it helps.
- Measure with real queries and real data. A better compression ratio is not automatically a faster query.

Policy cautions:

- Compress only chunks that are no longer hot. A policy that compresses data still being updated causes decompression/recompression churn.
- Changing settings later may require recompression of existing chunks. Treat that as a migration with IO and lock impact.
- Keep a recent uncompressed window so dashboards and late corrections do not pay decompression cost.
- Confirm that the installed version supports the DML you need on compressed chunks. Behaviour has changed across releases.

## Version coupling

TimescaleDB and PostgreSQL versions are coupled. Verified on 2026-12-09 from the release notes:

- TimescaleDB 2.32.2 is the latest release (2026-12-01).
- TimescaleDB 2.32.0 was compatible only up to PostgreSQL 18.6, 17.11 and 16.15; 2.32.1 restored compatibility with 18.7, 17.12 and 16.16 and above.
- TimescaleDB 2.29.0 removed PostgreSQL 15 support; the supported floor moved to PostgreSQL 16.
- The documented order is: upgrade TimescaleDB first, then the PostgreSQL minor. Doing the reverse can make every scheduler job fail.
- Loader changes may require a PostgreSQL restart to take effect.

Always re-read the release notes for the exact pair. Do not assume the numbers above remain current, and never assume a managed platform ships the newest extension.

## Backup and restore

- Physical backup and PITR capture the extension files, catalog and chunks. Restore to a server with a compatible extension version and verify `extversion`.
- Logical dump/restore of a TimescaleDB database needs the extension's restore hooks. The documented pattern uses `timescaledb_pre_restore()` before loading and `timescaledb_post_restore()` after. Follow the installed version's instructions exactly.
- After restore, verify hypertables, continuous aggregates, policies and job status, not just table row counts.
- Keep the extension package version recorded with the backup. A dump restored into a different version family may need an extension update before it is usable.
- Test the restore on an isolated instance and measure elapsed time against the RTO.

## Monitoring

Watch, with the views available on the installed version:

- chunk count and total size per hypertable;
- compression status and ratio;
- continuous aggregate refresh lag and last success;
- job failures, retries and next run;
- background worker saturation;
- disk headroom and WAL growth during compression or backfill;
- lock waits on chunk operations;
- replication lag if a replica serves analytics.

```sql
SELECT * FROM timescaledb_information.jobs;
SELECT * FROM timescaledb_information.job_stats;
SELECT * FROM timescaledb_information.chunks LIMIT 20;
SELECT extversion FROM pg_extension WHERE extname = 'timescaledb';
SHOW timescaledb.license;
```

## Upgrade procedure

1. Read the release notes for the installed and target TimescaleDB versions and for the PostgreSQL minor.
2. Confirm the target pair is supported.
3. Take and verify a backup.
4. Rehearse on a restore with production-like data.
5. Upgrade TimescaleDB packages and run the extension update in each database.
6. Restart if the loader changed.
7. Then apply the PostgreSQL minor upgrade.
8. Verify jobs, aggregates, compression and application queries.
9. Keep the rollback plan: package downgrade is not always possible, so the restore is the real rollback.

## Failure modes

- Compressing hot data and then fighting constant recompression.
- Upgrading PostgreSQL first and breaking the job scheduler.
- Restoring a logical dump without the pre/post restore hooks.
- Assuming a managed service allows extension updates at the same cadence as self-hosting.
- Monitoring job existence but not job success.
- Deleting the backup before the upgraded cluster passed verification.
