# Partitioning

## When to load this reference

Load when a table is large enough that retention, pruning or maintenance is a real problem, when choosing range/list/hash, or when designing attach/detach, partition indexes or default partitions. Load before promising that partitioning will make a query faster. A partition is an operational commitment, not a free index.

## Strategy selection

| Strategy | Use when | Pruning | Main cost |
|---|---|---|---|
| Range | Time-series, retention windows, ordered ids. | Strong for range predicates on the partition key. | Skew and hot latest partition; many partitions if the interval is too fine. |
| List | Discrete tenants, regions, status classes with known values. | Strong for equality on the key. | Unbalanced partitions; adding a value requires a new partition. |
| Hash | Even spread when no natural range/list key exists. | Only equality on the key; no range pruning. | Cannot detach a time window; resizing needs a rewrite. |

Partition only when at least one is true: retention deletes whole ranges, the working set is a small number of partitions, or maintenance on one partition is materially cheaper than on the whole table. If a good index already satisfies the query at the target size, partitioning adds complexity without a proven benefit.

## Constraints and keys

- A primary key or unique constraint on a partitioned table **must include all partition key columns**. PostgreSQL cannot enforce a global unique key across partitions if the key omits the partition column.
- Foreign keys from a partitioned table to a regular table are supported; so are references to a partitioned table, subject to the same uniqueness rule on the referenced key.
- Exclusion constraints and identity columns on partitioned tables require PostgreSQL 17+.
- A foreign key cannot cascade into a partition in a way that bypasses the partition constraint; test the action on a real partition set.
- `ATTACH PARTITION` requires the attached table to have exactly matching columns and compatible constraints.

```sql
CREATE TABLE app.events (
  tenant_id bigint NOT NULL,
  occurred_at timestamptz NOT NULL,
  id bigint NOT NULL,
  payload jsonb NOT NULL,
  PRIMARY KEY (tenant_id, occurred_at, id)
) PARTITION BY RANGE (occurred_at);

CREATE TABLE app.events_2026_12 PARTITION OF app.events
  FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');
CREATE TABLE app.events_2027_01 PARTITION OF app.events
  FOR VALUES FROM ('2027-01-01') TO ('2027-02-01');
```

The primary key includes `occurred_at`, so it is enforceable per partition and globally unique only because the key contains the partition column. If the application needs a globally unique `id`, enforce it with a separate sequence or lookup, not by omitting the partition key.

## Creating and attaching partitions

For a standalone table that already holds data, add a matching `CHECK` first so `ATTACH` can skip validation:

```sql
CREATE TABLE app.events_2027_02 (LIKE app.events INCLUDING DEFAULTS INCLUDING CONSTRAINTS);
ALTER TABLE app.events_2027_02
  ADD CONSTRAINT events_2027_02_bound
  CHECK (occurred_at >= '2027-02-01' AND occurred_at < '2027-03-01');
ALTER TABLE app.events ATTACH PARTITION app.events_2027_02
  FOR VALUES FROM ('2027-02-01') TO ('2027-03-01');
ALTER TABLE app.events_2027_02 DROP CONSTRAINT events_2027_02_bound;
```

`ATTACH PARTITION` takes `SHARE UPDATE EXCLUSIVE` on the parent but `ACCESS EXCLUSIVE` on the table being attached. If a default partition exists, it is also locked and scanned unless a matching `CHECK` proves no rows belong in the new partition.

## Indexes on partitioned tables

`CREATE INDEX CONCURRENTLY` is not supported directly on a partitioned table. Create the parent index with `ONLY`, build each partition index concurrently, then attach it:

```sql
CREATE INDEX events_tenant_time_idx ON ONLY app.events (tenant_id, occurred_at DESC);
CREATE INDEX CONCURRENTLY events_2026_12_tenant_time_idx
  ON app.events_2026_12 (tenant_id, occurred_at DESC);
ALTER INDEX events_tenant_time_idx
  ATTACH PARTITION events_2026_12_tenant_time_idx;
```

The parent index stays invalid until every partition is attached; queries will not use it before then. The same pattern applies to unique and primary-key indexes: create the constraint on the parent `ONLY`, create the per-partition index, and attach. A unique index on a partition must still include the partition key.

## Retention and detach

```sql
ALTER TABLE app.events DETACH PARTITION app.events_2025_12 CONCURRENTLY;
DROP TABLE app.events_2025_12;
```

- Plain `DETACH PARTITION` takes `ACCESS EXCLUSIVE` on the parent.
- `DETACH PARTITION ... CONCURRENTLY` (14+) reduces the parent lock to `SHARE UPDATE EXCLUSIVE`, cannot run in a transaction block, and is **not allowed if the partitioned table has a default partition**.
- At most one partition can be pending detach at a time. If the operation is interrupted, `FINALIZE` completes it.
- The detached table remains a standalone table with its data and indexes; `DROP TABLE` it after the retention decision. Take a final backup if the data must be retained elsewhere.

Retention should detach a whole partition, then drop or archive it. Do not run a mass `DELETE` over the parent when a partition drop expresses the same intent.

## Default partitions

A default partition catches rows that match no explicit bound. It is convenient and hazardous:

- `ATTACH` must scan the default partition to prove no rows belong in the new partition, under `ACCESS EXCLUSIVE`.
- `DETACH CONCURRENTLY` is unavailable while a default partition exists.
- A row that belongs in a newly created partition can block the attach until it is moved.
- Every insert that misses an explicit partition pays the default route.

Prefer creating the next partition ahead of time and routing explicitly. If a default partition is required for safety, monitor it and keep it small.

## Pruning and verification

Partition pruning happens at plan and execution time when the predicate constrains the partition key. Parameterised queries can prune at execution; `EXPLAIN (ANALYZE)` shows which partitions were actually scanned and which were pruned. `enable_partition_pruning` must not be disabled.

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT count(*) FROM app.events
WHERE tenant_id = 42 AND occurred_at >= '2026-12-01' AND occurred_at < '2027-01-01';

SELECT relid::regclass, parentrelid::regclass, isleaf, level
FROM pg_partition_tree('app.events');
```

A plan that scans every partition means the predicate does not constrain the partition key, the bounds are wrong, or pruning is disabled. Fix the query or the design before adding more partitions.

## Maintenance and limits

- Each partition has its own indexes, statistics and autovacuum state. A parent-wide `ANALYZE` is not a substitute for checking partition-level age and bloat.
- Thousands of partitions can be planned efficiently only when typical queries prune to a few. Planning time and memory grow with the number of surviving partitions.
- Hash partitioning distributes writes but cannot detach a time range; resizing requires a new table and a data move.
- A partition key cannot be changed in place without moving rows between partitions. Design the key around the dominant lifecycle.
- `COPY TO` a partitioned table and other utility behaviour varies by major; verify on the target version.

## Version gates

- Declarative partitioning: PostgreSQL 10+.
- `DETACH PARTITION CONCURRENTLY` and `FINALIZE`: 14+.
- Identity columns and exclusion constraints on partitioned tables: 17+.
- `CREATE INDEX CONCURRENTLY` directly on a partitioned table: still unsupported in 19; use per-partition builds.
- `COPY TO` a partitioned table: 19+.

## Sources

- PostgreSQL 19 table partitioning, pruning, constraints and attach/detach, accessed 2026-12-07: https://www.postgresql.org/docs/19/ddl-partitioning.html
- PostgreSQL 19 `ALTER TABLE` (`ATTACH`, `DETACH`, `FINALIZE`), accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-altertable.html
- PostgreSQL 19 `CREATE INDEX` (`ONLY`, `CONCURRENTLY`, partition attachment), accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-createindex.html
- PostgreSQL 14 release notes (`DETACH PARTITION CONCURRENTLY`), accessed 2026-12-07: https://www.postgresql.org/docs/14/release-14.html
- PostgreSQL 17 release notes (identity and exclusion constraints on partitioned tables), accessed 2026-12-07: https://www.postgresql.org/docs/17/release-17.html
- PostgreSQL 19 `pg_partition_tree`, accessed 2026-12-07: https://www.postgresql.org/docs/19/functions-info.html
