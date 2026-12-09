---
name: clickhouse
description: "Use for ClickHouse analytical data work: modelling denormalized event and metric tables, choosing MergeTree engines and ordering keys, designing batched ingestion, building incremental or refreshable materialized views, planning replication and sharding, and deciding deliberately where ClickHouse should not replace PostgreSQL or MySQL. Discovers the server version, topology and existing table engines before recommending DDL."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: database
  category: data-persistence
  kind: capability
---

# ClickHouse

## Purpose and activation

Produce an evidence-backed ClickHouse design for analytical data: a table model whose ordering key matches the queries, an ingestion path that respects how parts are written, materializations that are correct under insert-time semantics, and a replication/sharding plan that matches the actual topology. ClickHouse is a column-oriented OLAP database optimized for large scans and high-throughput appends, not a general-purpose OLTP database. Keep that boundary explicit.

This is authored as one capability in the `database` family. A separate ClickHouse family is justified only if a second distinct concern emerges later (for example dedicated operations or ingestion capabilities); do not split pre-emptively.

Activate when:

- event, log, metric, clickstream or telemetry data is being stored or queried in ClickHouse;
- a MergeTree table needs an ordering key, partition key or engine choice;
- ingestion is slow, creates too many parts, or must handle duplicates and retries;
- a materialized view is wrong, stale, or missing historical data;
- replication, ClickHouse Keeper or a Distributed table is being designed or debugged;
- someone proposes ClickHouse for a workload and the real question is whether it fits;
- a PostgreSQL or MySQL workload is being migrated to ClickHouse.

## When not to use

- **The application's transactional source of truth**: use `database` or the matching PostgreSQL/MySQL capability. ClickHouse has no general OLTP transaction model.
- **A single SQL dialect question**: use `sql`.
- **Time-series on PostgreSQL**: use `timescaledb` when the deployment is already PostgreSQL and the need is chunking, retention and continuous aggregates.
- **Generic schema modelling before an engine is chosen**: use `database-modeling`.
- **A slow query on an existing analytical table**: use `database-performance` plus this skill's discovery; the ClickHouse-specific ordering-key diagnosis stays here.
- **Streaming infrastructure around the database** (Kafka operation, queue design): use the message-queue or streaming skill; ClickHouse is the sink, not the broker.
- **Dashboard/BI semantics and metric definitions**: use the application or analytics skill; this skill owns storage and query shape.

## Project discovery

Establish from the running system, not from memory:

| Area | Evidence to collect |
|---|---|
| Version | `SELECT version();` and the edition. As of 2026-12-09, 26.11 is the current stable line (26.11.14.9) and 26.8 is the LTS line; do not assume those in a project. |
| Deployment | Self-managed OSS or ClickHouse Cloud. Cloud manages replication differently and may not support every feature. |
| Topology | `SELECT * FROM system.clusters;`, shards, replicas, `internal_replication`, Keeper/ZooKeeper endpoints. |
| Tables | `SELECT database, table, engine, sorting_key, primary_key, partition_key FROM system.tables WHERE database NOT IN ('system','information_schema','INFORMATION_SCHEMA');` |
| Parts | `SELECT table, count() AS parts, sum(rows) AS rows, formatReadableSize(sum(bytes_on_disk)) AS size FROM system.parts WHERE active GROUP BY table ORDER BY parts DESC LIMIT 10;` |
| Replication | `SELECT * FROM system.replicas;`, read-only flags, absolute delay, queue size. |
| Mutations | `SELECT * FROM system.mutations WHERE NOT is_done;` |
| Ingestion | Producer, batch size, format, retries, deduplication expectations, async versus sync insert, exactly-once claims. |
| Workload | Dominant queries, filters, group-by keys, joins, time ranges, concurrency, latency budget, data volume and growth. |
| Retention | TTL, partition granularity, legal hold, archival tier. |
| Access | Users, roles, TLS, network exposure, who can create tables or mutate data. |
| Acceptance | The observable result: query latency at a percentile, bytes read reduced, parts bounded, replication lag under a limit, duplicate rate. |

## Workflow

1. **Discover version, edition and topology.** Read `system.tables`, `system.clusters` and `system.replicas`. Never assume a Cloud-managed engine behaves like self-hosted OSS.
2. **Decide whether ClickHouse fits.** It fits append-heavy analytical scans over large data where a few queries read many rows and aggregate. It does not fit high-frequency single-row updates, unique constraints, multi-statement OLTP transactions or point lookups. If the workload is transactional, stop and route to PostgreSQL/MySQL.
3. **Choose the grain and denormalize.** Model the analytical event first. ClickHouse is a columnar store with no foreign keys and expensive joins; flatten dimensions at ingest time, use dictionaries for small lookups, and keep only the joins that are measured cheap.
4. **Choose the engine.** `MergeTree` for immutable facts. `ReplacingMergeTree` (with a version column) for latest-row semantics. `SummingMergeTree`/`AggregatingMergeTree` for materialized rollups. Specialized engines such as `CollapsingMergeTree` only when the application can maintain the sign logic.
5. **Design `ORDER BY` first.** It is the sort key and defaults the primary key. Put the columns used by the most selective common filters first, roughly ascending by cardinality, balancing filter benefit against compression. Use `PARTITION BY` only for data lifecycle, typically month, and never for query speed.
6. **Design ingestion in batches.** Many small inserts create many parts and merge pressure. Batch to a reasonable block, use one insert per source batch, and make retries idempotent or accept duplicates with a documented query-time strategy. Choose async insert deliberately and know when it does not deduplicate.
7. **Materialize with the right semantics.** An incremental materialized view is an insert trigger into a target table, not a snapshot; it only fires on the left-most source table and does not backfill. Use a refreshable materialized view when a full recompute is required. Backfill separately from creating the view.
8. **Plan replication and sharding separately.** Replication copies a table's parts within a shard via `ReplicatedMergeTree` and Keeper. Sharding splits rows across shards, usually behind a `Distributed` table. Set `internal_replication = true` when the underlying tables are replicated.
9. **Set retention with TTL.** Prefer TTL on a time column and partition-aligned deletion. Verify TTL runs during merges, so expired data may be visible until a merge or an explicit optimize.
10. **Verify with measurements.** Compare `EXPLAIN`, `system.query_log` read rows/bytes, parts before and after, and replication lag. A faster wall-clock time without fewer bytes read is not a proven schema improvement.

## Correctness, security, performance and operability

### Correctness

- The primary key is not unique. Nothing prevents duplicate rows; deduplication is best-effort in merges or in insert blocks, not a constraint.
- There are no foreign keys; referential integrity is the ingestion pipeline's job.
- `ReplacingMergeTree` removes duplicates only during merges. Query with `FINAL` or an explicit `argMax` when correctness matters, and accept the cost.
- Updates are asynchronous by nature: `ALTER TABLE ... UPDATE` mutations rewrite parts in the background and are not atomic across parts. Lightweight `UPDATE` creates patch parts and adds read overhead. Design append-only facts instead.
- Multi-statement transactions are experimental and limited to specific table engines and settings; do not promise them. Inserts are atomic per block, not across the application.
- Materialized views fire per inserted block. A view with a join sees the newly inserted rows on the left and the current right table, so dimension order matters. `GROUP BY` in a view feeding a `SummingMergeTree`/`AggregatingMergeTree` should line up with the target `ORDER BY`.

### Security

- Do not expose the HTTP (8123) or native (9000) ports to untrusted networks. Terminate TLS, restrict network access, and use least-privilege ClickHouse users and roles.
- The default user with no password is a deployment hazard. Set credentials before the server is reachable.
- ClickHouse Keeper holds replica metadata and can be a control-plane compromise. Restrict who reaches it and enable its authentication.
- Query results and table data may be more sensitive than the source system: denormalized tables duplicate personal data. Apply row policies, column grants and retention to the analytical copy too.
- Materialized views execute with the creator's privileges. Review who can create or alter them.

### Performance

- `ORDER BY` determines index usefulness and compression. A key that starts with a high-cardinality column that is never filtered wastes the sparse index.
- Sparse indexes read whole granules (default 8192 rows). A point lookup is therefore not a ClickHouse strength.
- Avoid `Nullable` unless null is semantically distinct; it costs an extra column and filters.
- Use precise integer types, `LowCardinality` for low-cardinality strings, and codecs only after measuring.
- Joins should be few and small on the right side; prefer dictionaries or pre-joined denormalized tables.
- Too many parts hurts merges. Monitor part counts and merge queue rather than only disk.
- `FINAL` and patch-on-read have measurable overhead; use them deliberately.
- Partitioning too finely multiplies parts and slows merges. Month is usually enough.

### Operability

- Replication is asynchronous and multi-master; a read from another replica can miss a recent insert. `insert_quorum` trades latency for durability. `select_sequential_consistency` is a costly exception, not a default.
- ClickHouse Keeper unavailability makes replicated tables read-only. Alert on it.
- Backup via the documented backup mechanism or filesystem/cloud snapshot; a replica is not a backup.
- Upgrade through the LTS line when stability matters, read release notes, and test materialized views and replicated tables after upgrade.
- Track disk, parts, merges, mutation queue, replication queue and Keeper latency.

## Failure modes and recovery

- **Using ClickHouse as the OLTP primary.** Retries, unique keys and multi-row transactions do not behave as expected. Stop and route the transactional path to PostgreSQL/MySQL; keep ClickHouse as an analytical sink.
- **One insert per event.** Thousands of tiny parts overwhelm merges. Batch producers, buffer at the edge, and monitor parts.
- **Ordering key chosen by intuition.** Queries still scan everything. Compare read rows and bytes with `system.query_log` before and after.
- **Materialized view treated as a snapshot.** It only saw rows inserted after creation and only from the left-most table. Backfill the target table and recreate the view if needed.
- **Assuming replication equals backup.** A bad `ALTER` or `DROP` propagates to every replica. Keep independent backups.
- **Assuming sharding is automatic.** A `Distributed` table without a correct sharding key or with `internal_replication = false` writes duplicates or skew. Verify the cluster definition and the write path.
- **Depending on mutations for regular updates.** The queue grows and `SELECT` degrades. Prefer append-only models and `ReplacingMergeTree`.
- **Expecting immediate consistency.** Background merges and asynchronous replication mean `FINAL`, quorum or consistent routing may be required.
- **Reporting unverified benchmarks.** Never invent throughput, compression or latency numbers. Mark the work `blocked` and name the missing dataset, version or access.

Recovery: stop ingestion if parts or the mutation queue are out of control; keep Keeper healthy; restore from an independent backup if metadata is lost; detach broken parts rather than deleting them; and re-verify replication and views after recovery.

## Verification and completion criteria

The task is complete when the version, edition and topology are recorded; the ClickHouse-versus-OLTP decision is explicit; every table has an engine, ordering key and partition rationale tied to queries; ingestion is batched with a duplicate strategy; materializations have a backfill plan; replication and sharding are distinguished; and retention is justified.

```sql
SELECT version();
SELECT * FROM system.clusters;
SELECT database, table, engine, sorting_key, partition_key
FROM system.tables
WHERE database NOT IN ('system', 'information_schema', 'INFORMATION_SCHEMA');
SELECT table, count() AS parts, sum(rows) AS rows,
       formatReadableSize(sum(bytes_on_disk)) AS size
FROM system.parts WHERE active GROUP BY table ORDER BY parts DESC LIMIT 10;
SELECT * FROM system.replicas;
SELECT * FROM system.mutations WHERE NOT is_done;
EXPLAIN SELECT ...;
-- After running the query, compare read_rows and read_bytes.
SELECT query, read_rows, read_bytes, query_duration_ms
FROM system.query_log WHERE type = 'QueryFinish' ORDER BY event_time DESC LIMIT 10;
```

Prove the acceptance path on representative data: run the dashboard query before and after, show fewer bytes read; insert a retry of the same batch and count resulting rows; stop a replica and confirm the documented read behaviour; check TTL on a scratch partition. If no server is available, set `status: blocked` and name the version, data and access needed. Never claim a check passed unless it ran.

## Related first-party skills

Load on demand; none is mandatory.

- `database`: engine selection and cross-cutting persistence rules when the choice is still open.
- `database-modeling`: grain, keys, relationships and normalization before denormalizing for ClickHouse.
- `database-performance`: measurement method and query-review discipline.
- `sql`: dialect and statement semantics that are not ClickHouse-specific.
- `postgresql`, `postgresql-queries`, `postgresql-operations`: when the transactional source of truth stays on PostgreSQL.
- `timescaledb`: the PostgreSQL time-series alternative when the workload wants one database and chunk-level retention.
- `database-reliability`, `database-security`, `database-transactions`: cross-engine depth this skill deliberately does not duplicate.
- `observability`: when ClickHouse is the metrics/log store behind an observability stack.

## External recommendations

None. `catalog/external-skills.yaml` has no verified external Agent Skill for ClickHouse. Use the official ClickHouse documentation and never install or bundle external skill content.

## Sources

- ClickHouse releases, current stable patch 26.11.14.9 (2026-12-08), LTS line 26.8.59.11, accessed 2026-12-09: https://github.com/ClickHouse/ClickHouse/releases
- ClickHouse license (Apache-2.0), accessed 2026-12-09: https://raw.githubusercontent.com/ClickHouse/ClickHouse/master/LICENSE
- MergeTree table engine reference, accessed 2026-12-09: https://clickhouse.com/docs/en/engines/table-engines/mergetree-family/mergetree
- Schema design guide (denormalization, sparse indexes, no foreign keys, joins sparingly), accessed 2026-12-09: https://clickhouse.com/docs/guides/clickhouse/data-modelling/schema-design
- Incremental materialized views (insert-trigger semantics, left-most source, target table), accessed 2026-12-09: https://clickhouse.com/docs/en/materialized-view
- Replicated table engines, accessed 2026-12-09: https://clickhouse.com/docs/en/engines/table-engines/mergetree-family/replication
- Distributed table engine, accessed 2026-12-09: https://clickhouse.com/docs/en/engines/table-engines/special/distributed
- Updates in ClickHouse (mutations, lightweight updates, replacing engines), accessed 2026-12-09: https://clickhouse.com/docs/concepts/features/operations/update/overview
- Transaction statements (experimental and limited), accessed 2026-12-09: https://clickhouse.com/docs/reference/statements/transactions
- Migrating from PostgreSQL appendix (eventual consistency, shards versus replicas, ACID limits), accessed 2026-12-09: https://clickhouse.com/docs/get-started/migrate/postgres/appendix

## Reference map

- [MergeTree modelling](references/merge-tree-modeling.md): load when choosing an engine, ordering key, partition key or denormalized schema.
- [Ingestion and materialized views](references/ingestion-and-materialized-views.md): load when designing writes, deduplication, backfills or incremental/refreshable views.
- [Replication and sharding](references/replication-and-sharding.md): load when planning a cluster, Keeper, Distributed tables or recovery.
- [Sources](references/sources.md): load when recording evidence or checking a version, license or URL claim.
