# Continuous aggregates and retention

Load this reference when downsampling time-series data, debugging a stale continuous aggregate, or designing a data lifecycle. Continuous aggregates and retention policies are Community (TSL) features; confirm `SHOW timescaledb.license;` returns `timescale` before promising them.

## What a continuous aggregate is

A continuous aggregate is a materialized view with `WITH (timescaledb.continuous)` whose materialization is itself a hypertable. It has:

- a materialization hypertable storing grouped aggregate columns;
- a materialization engine that computes new ranges;
- an invalidation engine that tracks modified ranges below a threshold;
- a query engine that reads the materialized data.

It is refreshed incrementally, unlike a plain PostgreSQL materialized view that is recomputed. That does not make it free or automatically current.

## Creation sequence

1. Define the aggregate with `time_bucket` over the time column and only the aggregates needed.
2. Create it `WITH NO DATA`.
3. Backfill the intended range with `refresh_continuous_aggregate()` in bounded windows.
4. Add a refresh policy with a start offset, end offset and schedule interval.
5. Query the view and compare its result with the raw table for the same range.
6. Only then add retention.

```sql
CREATE MATERIALIZED VIEW metrics_hourly
WITH (timescaledb.continuous) AS
SELECT time_bucket('1 hour', time) AS bucket,
       tenant_id,
       min(value) AS min_value,
       max(value) AS max_value,
       avg(value) AS avg_value
FROM metrics
GROUP BY bucket, tenant_id
WITH NO DATA;
```

The exact policy arguments and view columns vary by version; check the installed reference before copying.

## Freshness

- Since TimescaleDB 2.13, real-time aggregates are disabled by default. A query reads materialized data only. Enable real-time deliberately, knowing it unions recent raw data and costs more.
- Refresh lag is the gap between the end offset and now. Monitor it; a dashboard that silently shows an hour-old number is worse than an error.
- Invalidation is tracked per transaction range. A single transaction that updates two distant time ranges can cause everything between them to be refreshed.
- Joined plain PostgreSQL tables are not tracked; only changes to the source hypertable invalidate the aggregate.

## Hierarchical aggregates

An aggregate can be built on another aggregate to get a coarser rollup. Keep each level's bucket divisible by the level below it, and refresh from the finest to the coarsest. A failure at one level must stop the chain, not leave a half-updated dashboard.

## Retention

Retention deletes whole chunks whose entire time range is older than the cutoff. Consequences:

- Disk usage falls in chunk-sized steps, not smoothly.
- Rows older than the cutoff can remain until their whole chunk expires.
- Rows newer than the cutoff are never partially deleted by the policy; use `drop_chunks()` or `DELETE` only with a specific, approved reason.
- Legal hold, audit, and billing data may not be deletable. Record the policy's legal basis before enabling it.

Order of operations for downsampling:

1. raw hypertable
2. continuous aggregate (hourly)
3. optional coarser aggregate (daily)
4. retention on raw data after the aggregate is verified
5. retention on the aggregate after its own consumer is verified

Reversing 4 and 5 destroys the data you intended to keep.

## Verification

```sql
SELECT * FROM timescaledb_information.continuous_aggregates;
SELECT * FROM timescaledb_information.jobs;
SELECT * FROM timescaledb_information.job_stats;
-- Compare one bucket to the raw table.
SELECT ... FROM metrics WHERE time >= :b AND time < :b + interval '1 hour';
```

Check refresh history, last successful run, next run and failures. Alarm on job failure and on lag, not only on job existence.

## Failure modes

- **Retention before backfill.** Raw chunks are gone; the aggregate has holes that cannot be repaired.
- **Refresh at peak.** A wide backfill saturates IO and delays inserts.
- **Assuming real-time.** The view is stale by default.
- **Bucket drift.** Changing a bucket width or timezone on an existing aggregate requires a new aggregate and a migration, not an `ALTER`.
- **Policy disabled after an extension upgrade.** Jobs can fail silently after a version mismatch; check after upgrades.
- **Cascading aggregate without ordering.** Coarse level refreshed before fine level produces inconsistent totals.
