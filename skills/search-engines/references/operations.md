# Operating a search engine

Load when sizing, deploying, backing up, upgrading or choosing a managed service.

## Sizing inputs

Collect these before proposing hardware or a plan tier:

- document count and total bytes on disk (raw plus index);
- number of indexed fields, whether norms and doc values are enabled, and whether vectors exist;
- query rate and mix (simple lookup vs faceted vs fuzzy vs aggregations);
- indexing rate and peak bulk sizes;
- latency target at p95/p99;
- replicas required for availability;
- retention and growth over 12–24 months;
- headroom for merges, reindex (two copies), and snapshots.

Rules of thumb are not measurements. Prototype with representative data and record actual index size and latency.

## Resource model by engine

- **Elasticsearch/OpenSearch**: JVM heap is a fraction of RAM (commonly about half, with compressed oops up to roughly 31 GB; verify current guidance), and the rest is filesystem cache. Shards carry overhead: too many small shards waste heap and file handles; too few large shards limit parallelism and slow recovery. Replicas increase disk and indexing cost but improve search throughput and availability.
- **Meilisearch**: memory-mapped storage; dataset size and query concurrency drive memory. Asynchronous tasks mean indexing and search can contend; monitor the task queue.
- **Typesense**: in-memory index; RAM must hold the working set plus overhead. RocksDB parameters affect write amplification and memory. Plan for the peak document size, not the average.
- **PostgreSQL FTS**: GIN index size can approach or exceed the text it indexes. Ranking and `ts_headline` are CPU-heavy. Watch shared buffers, autovacuum on the indexed table, and the effect on OLTP latency.

## Topology

- Single node: development or a small, non-critical corpus. No availability.
- Three-node cluster with replicas: the usual minimum for production Elasticsearch/OpenSearch and Typesense HA.
- Separate coordinating/search/indexing roles: for large Elasticsearch/OpenSearch clusters; not needed at small scale.
- Read replicas: for PostgreSQL FTS read scaling; replication lag applies.
- Managed service: verify node types, storage limits, snapshot support, maintenance windows and which settings are exposed.

Do not design a multi-node cluster for a task that one node can serve, and do not run a production search on a single node without an explicit availability decision.

## Backups and restore

- Snapshot repositories for Elasticsearch/OpenSearch; verify a restore, not just a snapshot.
- Meilisearch dumps/snapshots; Typesense snapshots and cluster backups; PostgreSQL native backups/PITR.
- Keep a snapshot before any reindex, mapping change, upgrade or index deletion.
- Record the restore time; a backup that takes longer to restore than the recovery objective allows is not a valid backup.

## Upgrades

1. Read the target version's breaking changes and upgrade path.
2. Check client and plugin compatibility.
3. Snapshot.
4. Upgrade a staging cluster with production-shaped data.
5. Rehearse a rollback (often snapshot restore, since downgrades are limited).
6. Upgrade during a window, monitoring health and query latency.
7. Keep the old snapshot until the rollback window closes.

Major upgrades (Elasticsearch 8→9, OpenSearch 2→3, Meilisearch minor jumps, Typesense major jumps, PostgreSQL major) are projects, not flag flips. Some engines allow rolling upgrades across minors and limit how far back a downgrade can go (Typesense documents a bounded downgrade path).

## Managed services

Managed search removes some operations but introduces constraints:

- a lagging engine version and a restricted subset of settings/plugins;
- different security defaults and network requirements;
- query and storage limits, throttling and per-unit pricing;
- egress and cross-region latency;
- data residency and retention terms.

Read the provider's document for the exact engine version and limitations, and record them. Do not assume that "managed Elasticsearch" supports a plugin or setting from upstream docs.

## Monitoring

Track: query latency p50/p95/p99, error rate, timeout rate, zero-result rate, indexing lag, bulk rejections (especially 429/503), cluster status and shard health, heap or memory pressure, disk usage, task queue depth, and slow-query logs. Alert on user-visible signals (latency, errors, zero results) rather than only host metrics.

## Cost

Cost is driven by replicas, storage headroom, memory, and (for managed) node hours and egress. Compare the total cost of ownership including the people time to operate a self-managed cluster. A cheaper engine that needs an on-call rotation is not cheaper.
