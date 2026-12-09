# Ingestion and materialized views

Load this reference when designing the write path, handling retries and duplicates, or building incremental or refreshable materialized views.

## Ingestion

ClickHouse is optimized for high-throughput appends of large blocks.

- Batch. A single insert of many rows is far better than many single-row inserts, which create many parts and merge pressure.
- Prefer one insert per source batch, in a columnar format (Native, Parquet, or a bulk `INSERT ... SELECT`).
- Keep producers idempotent where possible. Insert blocks are deduplicated only under specific conditions; do not promise exactly-once from the database alone.
- Async inserts can coalesce small writes server-side, but change visibility and error semantics. Choose deliberately and document it.
- A retry after an unknown outcome can duplicate rows. Read back, use a dedup token, or accept duplicates and deduplicate at query time.
- Watch `system.parts`, the merge queue and the insert error rate, not just throughput.

## Distributed writes

When writing through a `Distributed` table:

- A sharding key is required to route rows (unless there is only one shard or random shard insert is enabled).
- `internal_replication = true` writes to one replica of a shard and lets `ReplicatedMergeTree` copy it. With `false`, the Distributed table writes to every replica and can drift.
- Writes are buffered locally and sent in the background by default. A crash can lose buffered blocks; check the table directory and durability settings.
- Align the sharding key with the join/`IN` keys of common queries to enable local joins.

## Incremental materialized views

An incremental materialized view is an insert trigger:

- It runs the `SELECT` for each inserted block on the source table.
- It writes results to a target table (`TO target`) or to its own hidden table.
- It only fires for the left-most source table in the query.
- Right-side tables in a join are read at insert time; changes to them do not retrigger the view.
- It does not process rows inserted before it existed. Backfill separately.
- If the view fails, the insert can fail with it, depending on settings. Know the error policy.

Design rules:

- Make the target engine match the aggregation: `SummingMergeTree` for sums, `AggregatingMergeTree` with `AggregateFunction` states for averages, quantiles and uniques.
- Align the view's `GROUP BY` with the target's `ORDER BY`.
- Use `-State` functions in the view and `-Merge` functions when reading.
- One view per source branch; `UNION ALL` in a single incremental view only triggers on one branch.
- Avoid heavy joins in the insert path; pre-join or use dictionaries.

## Refreshable materialized views

A refreshable materialized view recomputes its query periodically over the full dataset and replaces the result. Use it when:

- the transformation needs a full recompute or a complex join;
- some staleness is acceptable;
- the query is too expensive to run on every insert.

Configure a refresh schedule, and ensure the read path tolerates the refresh window.

## Backfill

1. Create the target table.
2. Create the view (it starts capturing new inserts).
3. Backfill historical rows into the target with an `INSERT ... SELECT` over the old range, deduplicating against new rows if the ranges overlap.
4. Verify counts and aggregates against the source.
5. Only then point dashboards at the target.

An alternative for a strict cutover is to backfill first, then create the view, while pausing ingestion.

## Verification

```sql
-- Compare source and target for a closed time range.
SELECT count(), sum(x) FROM source WHERE time >= :lo AND time < :hi;
SELECT count(), sum(x) FROM target WHERE time >= :lo AND time < :hi;
-- Check the insert path.
SELECT table, count() AS parts FROM system.parts WHERE active GROUP BY table;
SELECT * FROM system.mutations WHERE NOT is_done;
```

## Failure modes

- View created after the data load, with no backfill.
- `UNION ALL` view that only captures one branch.
- `GROUP BY` not aligned with the target `ORDER BY`, producing many unmerged rows.
- Retries duplicating data with no dedup plan.
- Heavy joins in the insert path causing insert timeouts and backpressure.
- Async insert assumed to be exactly-once.
