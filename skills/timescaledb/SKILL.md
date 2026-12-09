---
name: timescaledb
description: "Use for time-series and event data on PostgreSQL with TimescaleDB: designing hypertables and chunk intervals, building continuous aggregates and retention policies, choosing columnstore compression, auditing the Apache-2 versus TSL edition split, or planning TimescaleDB and PostgreSQL version upgrades together. Discovers the installed PostgreSQL and TimescaleDB versions, license mode and topology before recommending DDL or policies."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: postgresql
  category: data-persistence
  kind: capability
---

# TimescaleDB

## Purpose and activation

Deliver a time-series design and operating procedure on top of PostgreSQL that is correct for the installed TimescaleDB edition and version. TimescaleDB is a PostgreSQL extension, not a separate database: it inherits PostgreSQL's roles, backup model, MVCC and failure modes, then adds hypertable chunking, continuous aggregates, retention jobs and columnstore compression. The edition decides which of those exist, so never advise a feature before reading the license mode.

Activate when:

- metrics, sensor readings, events, logs or financial ticks are stored in PostgreSQL and grow without bound;
- a table needs time-based partitioning, downsampling, retention or compression;
- a continuous aggregate is stale, too expensive to refresh, or returns unexpected rows;
- chunk count, chunk interval or compression settings are suspected of hurting planning or ingestion;
- TimescaleDB and PostgreSQL must be upgraded, or a dump/restore crosses extension versions;
- someone proposes TimescaleDB and the real question is whether plain PostgreSQL is enough.

Deactivate once the task is a single ordinary PostgreSQL concern (one slow query, one role grant, one backup) and route it to the owning PostgreSQL capability.

## When not to use

- **General PostgreSQL schema, query, lock, security or backup work**: use `postgresql-schema`, `postgresql-queries`, `postgresql-concurrency`, `postgresql-security` or `postgresql-operations`; this skill adds only the TimescaleDB layer.
- **Choosing between analytical engines or modelling a warehouse**: use `database` or `database-modeling`; TimescaleDB is one candidate, not the default.
- **Large-scale columnar OLAP with heavy aggregation over raw event tables**: evaluate `clickhouse` as well; TimescaleDB stays inside PostgreSQL's execution model.
- **Application-level time-series formatting, time zones or metric semantics**: use `database-modeling` and the application skill.
- **A live outage**: stabilize with `reliability-incident-response` first; resume extension work after recovery.
- **Redis time series or in-memory counters**: use the Redis capability that owns them.

## Project discovery

Record evidence; every later recommendation must trace to a query result or a primary source. Complete this table first.

| Area | Evidence to collect |
|---|---|
| PostgreSQL version | `SHOW server_version;`, `SHOW server_version_num;` and the exact minor. |
| TimescaleDB version | `SELECT extversion FROM pg_extension WHERE extname = 'timescaledb';` and the packaged version. |
| Edition and license mode | `SHOW timescaledb.license;` returns `timescale` or `apache`; query `pg_settings` for `source`, `sourcefile` and `sourceline`. |
| Load path | `shared_preload_libraries`, whether a restart is allowed, background worker count, and any telemetry or loader settings the project records. |
| Hypertables | `SELECT * FROM timescaledb_information.hypertables;`, dimensions, chunk interval, number of chunks. |
| Aggregates and jobs | `SELECT * FROM timescaledb_information.continuous_aggregates;`, `SELECT * FROM timescaledb_information.jobs;`, `SELECT * FROM timescaledb_information.job_stats;`. |
| Storage state | `SELECT * FROM timescaledb_information.chunks LIMIT 20;`, compressed versus uncompressed chunks, disk growth. |
| Workload | Insert rate and batching, query shapes and time ranges, dashboards, retention period, legal hold, read/write ratio. |
| Topology | Primary/replica, pooler, managed platform, extension allowlist, backup method and last restore test. |
| Change process | Migration tool, maintenance window, who may run extension updates, application versions in flight. |
| Acceptance | Observable result: refresh lag under a bound, retention enforced, query reads fewer chunks, upgrade completed with jobs healthy. |

Managed platforms may not expose superuser, `shared_preload_libraries` or extension installation. Confirm what the platform allows before proposing it.

## Workflow

1. **Establish versions, edition and license.** Read the extension version, PostgreSQL minor and `timescaledb.license`. The Apache 2 edition omits continuous aggregates, retention, columnstore and the job scheduler; the Community edition is TSL-licensed. Never present an unavailable feature as implemented.
2. **Decide whether TimescaleDB is warranted.** Plain PostgreSQL is often enough for a time-ordered table that fits comfortably on one server: a B-tree on time, BRIN for large append-only ranges, declarative partitioning and `pg_partman`, and a materialized view refreshed on a schedule may cover it. Choose TimescaleDB when chunk-level retention, incremental aggregate refresh, compression or chunk pruning is a real requirement, not by default.
3. **Model the hypertable.** Use a `NOT NULL` time column (`timestamptz` with an explicit zone policy), a chunk interval sized so a chunk's hot portion fits memory while still pruning well, and space dimensions only with an observed access pattern. Start from the time dimension; add hash dimensions when a tenant or device filter is proven.
4. **Design indexes against queries.** Time-descending access, tenant/device equality, and the aggregate predicates. Every extra index costs insert throughput and storage per chunk. Verify with `EXPLAIN` on representative ranges rather than assuming an index is used.
5. **Build continuous aggregates deliberately.** Define the aggregate with `time_bucket`, create it `WITH NO DATA`, backfill, then add a refresh policy. Continuous aggregates are materialized hypertables with an invalidation engine; they are incrementally refreshed, not magically current. Real-time aggregates are disabled by default since 2.13, so a query sees materialized data only unless real-time is enabled.
6. **Order retention after aggregation.** Add the retention policy only once the downsampled continuous aggregate exists; retention drops whole chunks, so align it with chunk boundaries and confirm no legal hold. Refresh must keep ahead of retention or summaries lose raw buckets permanently.
7. **Add columnstore compression after query patterns are known.** Choose `segmentby` for the equality columns and an order that matches the dominant time-range scan. Compression is a storage and scan optimization, not a licence to keep raw data forever. Validate insert and update behaviour on the installed version.
8. **Plan upgrades as a pair.** Upgrade TimescaleDB before the PostgreSQL minor when the release notes require it, restart if the loader changed, and test on a restore of production. For logical dump/restore use `timescaledb_pre_restore()` and `timescaledb_post_restore()` around the restore.
9. **Verify and report.** Capture chunk counts, refresh lag, job status, compression ratio, query read volume and restore evidence. Separate measured facts from assumptions and state what was not exercised.

## Correctness, security, performance and operability

### Correctness and data safety

- A hypertable is still a PostgreSQL table: constraints, foreign keys, triggers and MVCC apply. Chunk creation happens on insert, so a failing insert can leave a partially created chunk set; check logs rather than assuming atomicity of every background operation.
- Retention operates on chunks, not rows. A chunk is dropped only when all of its data is inside the retention range, so data older than the nominal cutoff can remain until the whole chunk expires. State the real worst-case disk bound.
- Continuous aggregates track changes to their source hypertable. Changes to a joined plain PostgreSQL table are not tracked; a join-backed aggregate needs its own refresh plan when the dimension changes.
- Compression settings are part of the schema. Changing `segmentby` or ordering affects future compression and may require recompression; budget the rewrite and its lock/IO impact.
- Treat applied migrations as immutable. Extension updates are migrations: record the before and after versions and the restore point.

### Security and licensing

- PostgreSQL roles, `GRANT`s and row-level security remain the security boundary. The extension does not add a second user model; do not install it as a superuser-connected application role.
- The TSL Community edition may be used on your own infrastructure for free, but it may not be offered as a database-as-a-service or time-sharing service. The Apache 2 edition is unrestricted but feature-limited. Licence obligations belong in the design record, not only in a README.
- Treat dumps, connection strings and aggregate definitions as code and potentially sensitive; a continuous aggregate can materialize data from tables with narrower access.
- Extension installation and update require elevated database privileges. Restrict who can run `CREATE EXTENSION` and `ALTER EXTENSION`.

### Performance

- Chunk count is a planning cost. Too many small chunks slows planning and increases catalog pressure; too few large chunks weakens pruning and makes retention coarse. Measure both.
- Compression helps cold scans but adds decompression CPU for selective point queries and complicates DML. Segment by the columns used in `WHERE` before optimizing for raw ratio.
- Background jobs (refresh, retention, compression) compete with application traffic. Bound their scheduling, monitor `job_stats`, and do not run a full backfill during peak write load.
- `EXPLAIN (ANALYZE, BUFFERS)` on the real query is the evidence. TimescaleDB may add custom scan nodes; read chunk exclusion from the actual plan rather than guessing.

### Operability

- Physical backups and PITR include the extension's catalog and chunks; restore into the same extension version family and test it. Logical dumps need the pre/post restore functions.
- A PostgreSQL minor upgrade can break TimescaleDB background jobs if TimescaleDB is not upgraded first. Follow the release notes for the exact minor pair.
- Monitor: chunk count and growth, job failures and last success, refresh lag, compression ratio, disk headroom, autovacuum age, replication lag and lock waits on chunks.
- Version-dependent advice: PostgreSQL support floors, real-time aggregate defaults, compression versus the newer columnstore naming, and continuous-aggregate JOIN support all changed across releases. State the floor and check it on the installed server.

## Failure modes and recovery

- **Reading the license mode after the design.** A plan built on continuous aggregates or retention fails on the Apache edition. Check `timescaledb.license` first; rewrite for plain PostgreSQL partitioning and scheduled jobs if the feature is unavailable.
- **Upgrading PostgreSQL before TimescaleDB.** The scheduler can fail every job on newer minors. Stop the upgrade, apply the compatible TimescaleDB patch, restart if required, then resume PostgreSQL.
- **Assuming a continuous aggregate is current.** Since 2.13 real-time aggregation is off by default; queries return materialized data. Check the refresh policy and lag, refresh explicitly when freshness is required, and say which mode is in use.
- **Retention before downsampling.** Dropping raw chunks destroys the only copy of old data. Create and backfill the aggregate first, verify it, then enable retention.
- **Unbounded backfill at peak.** A single refresh over a large range can saturate IO and hold back inserts. Bound the range, schedule in batches, and monitor.
- **Restoring a dump without the extension hooks.** The restore can fail or leave jobs and metadata inconsistent. Use the pre/post restore functions and re-create policies from the migration record.
- **Treating compression as free.** A poorly chosen order-by inflates decompression and slows selective queries; a policy that compresses chunks still being updated causes churn.
- **Reporting unverified numbers.** Never invent benchmark figures, compression ratios or supported version pairs. Mark the work `blocked` and name the missing environment or measurement.

Recovery: stop at the agreed threshold, keep the last verified backup, and prefer a forward repair (compatible extension patch, re-created policy) over hand-editing extension catalogs. If a recommendation depends on an unverified platform limit, label it as an assumption and give the check that would confirm it.

## Verification and completion criteria

The task is complete when the version, edition and license mode are recorded from evidence; the TimescaleDB-versus-plain-PostgreSQL decision is justified; hypertable, aggregate, retention and compression settings each have a measured rationale; upgrade ordering is explicit; and a restore path exists for every irreversible step.

Capture, as applicable:

```sql
SELECT extversion FROM pg_extension WHERE extname = 'timescaledb';
SHOW timescaledb.license;
SHOW server_version;
SELECT * FROM timescaledb_information.hypertables;
SELECT * FROM timescaledb_information.continuous_aggregates;
SELECT * FROM timescaledb_information.jobs;
SELECT * FROM timescaledb_information.job_stats;
SELECT * FROM timescaledb_information.chunks LIMIT 20;
EXPLAIN (ANALYZE, BUFFERS) SELECT ...;
```

Also prove the acceptance path: insert at the expected rate, refresh the aggregate, run the dashboard query and confirm the chunks read; check retention on a scratch copy before it runs in production; restore a backup on an isolated instance and compare the extension version. If no server is available, set `status: blocked` and name the version, data and access needed. Never claim a check passed unless it ran.

## Related first-party skills

Load on demand; none is mandatory.

- `postgresql`: the family entry for cross-concern PostgreSQL work and version discovery.
- `postgresql-schema`: table design, indexes, constraints, partitioning and DDL lock discipline that the hypertable inherits.
- `postgresql-operations`: backup/PITR, replication, autovacuum, monitoring and major upgrades.
- `postgresql-queries`: plan reading and index selection when a chunked query is slow.
- `database-modeling`: grain, keys, time semantics and normalization before choosing the engine.
- `database-migrations`: expand/contract rollout of extension and schema changes.
- `clickhouse`: when the analytical workload outgrows PostgreSQL execution and a columnar engine is being compared.
- `database-performance`, `database-reliability`, `database-security`: cross-engine depth this skill deliberately does not duplicate.

## External recommendations

None. `catalog/external-skills.yaml` has no verified external Agent Skill for TimescaleDB or PostgreSQL time-series work. Use official Tiger Data and PostgreSQL documentation, and never install or bundle external skill content.

## Sources

- TimescaleDB releases, latest 2.32.2 (2026-12-01), including PostgreSQL compatibility notes for 2.32.0 and 2.32.1, accessed 2026-12-09: https://github.com/timescale/timescaledb/releases
- Compare TimescaleDB editions (Apache 2 versus Community/TSL feature matrix; `SHOW timescaledb.license`), accessed 2026-12-09: https://www.tigerdata.com/docs/get-started/choose-your-path/timescaledb-editions
- Timescale License (TSL) agreement, effective 2025-06-17, accessed 2026-12-09: https://www.tigerdata.com/legal/licenses
- Understand hypertables, accessed 2026-12-09: https://docs.timescale.com/use-timescale/latest/hypertables/
- Understand continuous aggregates, including the 2.13 real-time default change, accessed 2026-12-09: https://docs.timescale.com/use-timescale/latest/continuous-aggregates/
- Understand data retention (chunk-level deletion), accessed 2026-12-09: https://docs.timescale.com/use-timescale/latest/data-retention/
- PostgreSQL documentation for the underlying server behaviour, accessed 2026-12-09: https://www.postgresql.org/docs/current/

## Reference map

- [Schema and hypertables](references/schema-and-hypertables.md): load when designing a hypertable, choosing chunk intervals, dimensions or indexes.
- [Continuous aggregates and retention](references/continuous-aggregates-and-retention.md): load when building or debugging downsampling and data lifecycle.
- [Compression and operations](references/compression-and-operations.md): load when adding columnstore compression, planning upgrades, backup/restore or monitoring.
- [Sources](references/sources.md): load when recording evidence or checking a version, license or URL claim.
