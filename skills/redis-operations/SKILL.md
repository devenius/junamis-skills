---
name: redis-operations
description: "Operate Redis for availability and a stated loss window: classify cache versus durable data, size memory and choose an eviction policy, select RDB/AOF and prove restore, plan replication, Sentinel or Cluster failover, rebalance slots, and instrument memory, latency, persistence and replica health. Use when Redis evicts the wrong data, loses writes on failover, runs out of memory, or has never been restored from backup."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: redis
  category: data-persistence
  kind: capability
---

# Redis operations

## Purpose and activation

Own whether Redis stays available and what is lost when it does not. The deliverable is a per-dataset role, a memory and eviction policy, a durability choice with a measured loss window, a failover design, a tested restore drill, and the metrics that distinguish healthy from degraded.

Activate when the task is to:

- size memory, choose `maxmemory-policy`, or diagnose evictions, OOM errors, fragmentation or a big key;
- choose RDB, AOF or both, schedule backups, or prove that a restore works;
- design replication, Sentinel or Cluster failover, resharding or a major-version upgrade;
- interpret `INFO`, `SLOWLOG`, `LATENCY`, connected clients, rejected connections or replica lag;
- decide whether Redis may hold sessions, queues, locks or primary data at all.

## When not to use

- **Key or value shape makes memory too large.** Use `redis-data-model` for cardinality, encoding and big-key design; return here for capacity and eviction.
- **Cache invalidation, stampede or outage policy.** Use `redis-caching`.
- **Transaction, script or lock correctness.** Use `redis-atomicity`; this skill covers the server-side latency and replication consequences.
- **TLS, ACLs, exposure or secret rotation.** Use `redis-security`.
- **Application retries, timeouts or circuit breakers.** Use `backend` and `backend-resilience`.
- **A general backup, RTO/RPO or incident process.** Use `database`, `reliability` and `reliability-incident-response`; this skill supplies Redis-specific mechanics and evidence.
- **Dashboards, alert routing or a metrics platform.** Use `observability`; this skill names the signals.
- **A provider's managed failover internals.** Use the provider documentation; do not assume self-hosted `CONFIG` or Sentinel commands exist.

## Project discovery

Establish before changing a policy or promising a recovery objective:

| Area | What to find |
|---|---|
| Version | `redis-server --version`, `INFO server` (`redis_version`, `redis_git_sha1`), `MODULE LIST` (name and version), and whether this is Redis Open Source, Enterprise/Cloud, managed or a Redis-compatible fork. From Redis 8, bundled modules follow the server version; a fork may expose a different module set. |
| Role | For each dataset: cache, session, queue/stream, lock/coordination or primary store. Record acceptable loss, staleness and eviction tolerance. |
| Topology | Standalone, Sentinel, Cluster or managed; shard count; replica count; client discovery and reconnect behavior. |
| Memory | `maxmemory`, `maxmemory-policy`, `maxmemory-samples`, `INFO memory`, peak versus current, `mem_fragmentation_ratio`, `mem_not_counted_for_evict`. |
| Persistence | RDB save points, AOF on/off, `appendfsync`, rewrite settings, disk type, free space, `INFO persistence` status. |
| Replication | `INFO replication`, link status, offsets, lag, backlog size, `min-replicas-to-write`, `WAIT`/`WAITAOF` usage. |
| Clients | Pool sizes, `maxclients`, `connected_clients`, `blocked_clients`, output-buffer limits, reconnect storms. |
| Provider | Supported configuration, failover SLA, backup retention, restore procedure, maintenance windows, disabled commands. |
| Objectives | RTO, RPO, tolerable stale reads, peak headroom and the failure that must be survivable. |
| Evidence | Recent evictions, OOM errors, failovers, restore tests, latency incidents, disk-full events and rejected connections. |

Record whether each finding is observed, configured or assumed. A provider console value and a live `INFO` value can disagree.

## Workflow

1. **Classify each dataset by role.** Cache may lose data and evict; sessions, queues, locks and primary data may not. Record the acceptable loss window and stale-read tolerance in writing.
2. **Discover the deployment.** Version, topology, memory, persistence, replicas, clients, provider limits and the exact commands available.
3. **Set memory policy per role.** Bound cache memory and accept eviction. For durable roles use `noeviction`, alert on write errors, and keep headroom for copy-on-write, replication buffers and fragmentation. Do not let a cache dataset evict sessions.
4. **Choose durability from the loss budget.** RDB for coarse snapshots, AOF for a small write window, both for backup plus replay. State the window in seconds or writes, including fsync failure and failover, not "durable".
5. **Schedule and verify backups.** Copy snapshots off-host, encrypt them, monitor freshness, and restore into an isolated instance on a schedule. A backup that has never been restored is a hypothesis.
6. **Design failover.** Choose Sentinel, Cluster or the provider mechanism; set quorum/majority, timeouts, client discovery and reconnect. Bound split-brain writes with `min-replicas-to-write` where appropriate. Test a real promotion, not only the configuration.
7. **Instrument by role.** Alert on memory headroom, unexpected evictions, rejected connections, replication link/lag, persistence errors, latency and failover events. Define "healthy" per dataset.
8. **Plan change.** For upgrades, resharding or policy changes, write the order, compatibility window, canary, verification and rollback limit. Prefer replica-first and reversible steps.
9. **Report.** State measured or assumed capacity, the loss window, eviction behavior, tested failures, untested paths, and the owner of each residual risk.

### Role matrix

| Role | Memory policy | Persistence | Availability | Non-negotiable |
|---|---|---|---|---|
| Cache | `allkeys-lru` or `allkeys-lfu`, bounded `maxmemory` | None or RDB for warmup | Replicas optional | Eviction is expected; never store sessions here. |
| Session | `noeviction` or a dedicated instance | AOF `everysec` at minimum | Replicas plus tested failover | A cache flush must not log everyone out. |
| Queue/stream | `noeviction` | AOF `everysec`/`always`, replicas | Failover plus client reconnect | At-least-once; consumers idempotent; test backlog. |
| Lock/coordination | `noeviction`, dedicated instance | AOF; state the loss window | Low-latency failover | Lock loss is a correctness risk; use fencing. |
| Primary store | `noeviction` | AOF plus RDB backups, replicas | Failover plus restore drill | Challenge whether Redis is the right store. |

### Durability options

| Option | Loss window | Cost / limit |
|---|---|---|
| No persistence | Everything since start | Only acceptable for rebuildable cache. |
| RDB snapshots | Up to the last save point | Fork/COW spikes; compact backup; slow restore at scale. |
| AOF `everysec` | Roughly the last second, more on fsync failure or disk stall | Replay cost; rewrite I/O; multi-part AOF since 7.0. |
| AOF `always` | At most the in-flight write, subject to disk and OS | High fsync cost; group commit helps but latency rises. |
| AOF `no` | OS-dependent, often tens of seconds | Fast but weak; not a durability promise. |
| Replica + `WAIT` | Narrows the window; does not guarantee no loss | Latency and availability trade-off. |
| Replica + `WAITAOF` (7.2+) | Waits for AOF fsync locally/on replicas | Still not consensus; failover can lose an acknowledged write. |

## Memory, eviction and persistence

**Memory accounting.** `used_memory` is allocator-accounted dataset plus overhead; `used_memory_rss` is resident pages. A rising gap can be fragmentation, allocator retention or copy-on-write. Provision for peak, not average: the allocator may not return freed pages, and a fork during RDB/AOF rewrite can temporarily duplicate pages. `mem_fragmentation_ratio` is RSS divided by used memory; it is misleading after a large peak and can be below 1 when swapping. Check `allocator_frag_ratio`, `used_memory_peak`, `mem_not_counted_for_evict` and `rdb_last_cow_size`/`aof_last_cow_size` together.

**Eviction.** `noeviction` rejects allocating writes when the limit is reached but still serves reads and deletes. `allkeys-*` may evict any key; `volatile-*` only keys with a TTL and behave like `noeviction` when none have one. Redis 8.6 adds `allkeys-lrm` and `volatile-lrm`; Redis 8.12 adds `BLESS` to protect selected keys, which is not a substitute for separating roles. Replicas ignore `maxmemory` by default (`replica-ignore-maxmemory yes`), so size replicas for the primary's dataset plus buffers.

**Big keys.** A single large collection inflates latency, rewrite time, migration time and delete time. Find them with `redis-cli --bigkeys`, `--memkeys`, `--hotkeys` (LFU) and `MEMORY USAGE key SAMPLES n`; delete with `UNLINK`, and remove large collections incrementally with `SCAN` plus bounded `HDEL`/`SREM`/`ZREM`/`LPOP`. Never run `KEYS` on a production instance.

**Persistence.** RDB is a compact point-in-time snapshot; AOF logs writes and, since 7.0, uses a multi-part base plus incremental files and a manifest. `appendfsync everysec` is the usual balance; `always` is much slower; `no` delegates to the OS. AOF rewrite uses fork and copy-on-write. Check `rdb_last_bgsave_status`, `aof_last_bgrewrite_status`, `aof_last_write_status`, `aof_rewrite_in_progress`, `aof_delayed_fsync` and free disk. Disk full can turn writes into errors or stop persistence depending on configuration.

**Backup and restore.** Copying an RDB while the server runs is safe because the file is written under a temporary name and renamed atomically. For AOF, pause automatic rewrites and copy the whole `appenddirname` directory, or use hard links. Redis 8.10 adds `BACKUP START`/`LIST`/`SEAL`/`CLEANUP` for a self-contained multi-part backup and `preload-file` to restore it. Verify with `redis-check-rdb`, `redis-check-aof`, key counts, sampled values and TTLs in an isolated instance. A newer Redis can load an older RDB; the reverse is not generally true.

**Do not treat an RDB/AOF as a portable interchange format.** RDB layouts and command sets diverge between Redis and Redis-compatible engines: a Redis 7.4+ RDB may be refused by Valkey, and a Valkey RDB may be refused by Redis. AOF replays commands, so any command or module missing on the target breaks the restore. Cross-engine restore is a migration with a compatibility check and a rollback, not a backup drill; the fork comparison belongs to `redis-alternatives`.

## Replication, topology and failover

Redis replication is asynchronous. A primary acknowledges a write before replicas confirm it, so a promotion can lose acknowledged writes. `WAIT` waits for replica acknowledgement of the current connection's prior writes; `WAITAOF` waits for AOF fsync on the local instance and/or replicas. Neither makes Redis strongly consistent.

| Topology | Use when | Failure behavior |
|---|---|---|
| Standalone | Cache or development | No automatic failover; restart from persistence. |
| Primary + replicas | Read scaling and manual failover | Promotion is manual; data loss window depends on replication and persistence. |
| Sentinel | Non-cluster high availability | Quorum detects failure; majority elects a leader; clients discover the new primary. |
| Cluster | Dataset exceeds one node or needs sharding | Slot-based sharding; majority of masters elects; `MOVED`/`ASK` during changes. |
| Managed service | Provider operates HA and backups | Provider-specific failover and limits; verify, do not assume Sentinel commands. |

**Sentinel.** Deploy at least three Sentinels on independently failing hosts. Quorum detects failure; a majority authorizes failover. `down-after-milliseconds`, `failover-timeout`, `parallel-syncs` and `replica-priority` control detection, retries, resync load and candidate order. Clients must be Sentinel-aware and resolve the master by name. Use `SENTINEL CKQUORUM` in monitoring.

**Cluster.** 16,384 slots, at least three masters, a replica per master, and the cluster bus on `port + 10000` unless overridden. `cluster-node-timeout` bounds failure detection and the window in which an isolated master keeps accepting writes. `cluster-require-full-coverage yes` stops writes when slots are uncovered; `cluster-allow-reads-when-down` controls reads during a failed state. Manual `CLUSTER FAILOVER` is safer than a crash failover because it waits for the replica to catch up. Reshard with `redis-cli --cluster reshard` or `rebalance`; verify with `--cluster check`.

**Split brain.** In a partition, the minority side eventually stops accepting writes in Cluster after the node timeout; in Sentinel, an old primary can keep accepting writes unless `min-replicas-to-write`/`min-replicas-max-lag` make it refuse. When the partition heals, the old primary becomes a replica and its divergent writes are discarded. There is no merge. Treat split-brain writes as lost and reconcile at the application layer.

## Monitoring and alerting

| Signal | Why it matters | Alert shape |
|---|---|---|
| `used_memory` / `maxmemory` | Headroom for COW, buffers and growth | Warn before the budget; page on sustained near-limit. |
| `evicted_keys` | Eviction is data loss for durable roles | Alert on any increase for session/queue/primary; baseline for cache. |
| `keyspace_hits`/`misses` | Cache effectiveness | Trend against the expected hit ratio. |
| `rejected_connections` | `maxclients` or file-descriptor exhaustion | Any sustained increase. |
| `blocked_clients` | Blocking commands or slow consumers | Alert on abnormal growth. |
| `master_link_status`, `master_last_io_seconds_ago` | Replica health and lag | Alert on down or lag beyond the stated bound. |
| `rdb_last_bgsave_status`, `aof_last_write_status` | Persistence is failing | Page on `err`; check disk and permissions. |
| `mem_fragmentation_ratio` | Allocator/RSS pressure | Alert on sustained rise with low free memory, not a single spike. |
| `latency_percentiles_usec_*`, `SLOWLOG`, `LATENCY DOCTOR` | User-visible latency and slow commands | Alert on p99 above the SLO and on new slow-command classes. |
| Failover count and `+switch-master`/cluster state | Availability events | Page on unexpected failover; review every event. |

Do not copy thresholds from a blog. Derive them from the memory budget, the SLO, the replica lag budget and the observed baseline. A threshold that fires on normal traffic trains operators to ignore alerts.

## Correctness, security, performance and operations

**Correctness.** A cache and a durable dataset must not share an eviction policy. A replica read can be stale; do not use it for read-your-writes. A restored backup is a point in time; commands after it are lost unless the AOF covers them. Cluster multi-key operations require one slot.

**Security.** Persistence files contain the full dataset and may contain secrets; encrypt backups and restrict access. Replication and cluster traffic need TLS when they cross an untrusted network. Admin commands (`CONFIG`, `FLUSHALL`, `DEBUG`, `MODULE`, `SHUTDOWN`) must not be available to application users. See `redis-security`.

**Performance.** Fork/COW during RDB/AOF rewrite can raise latency and memory. Big-key deletes and `KEYS` block the server. Replica resync and slot migration consume network and CPU. TLS adds overhead. Measure p99 and fork time before and after a change; do not claim an improvement without a measurement.

**Operations.** Keep headroom for failover: a promoted replica needs the full dataset plus buffers. Test restore and failover on a schedule. Record the exact version, topology and provider behavior for every claim. A configuration is not evidence of resilience until a drill passes.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| `maxmemory` unset or above RAM | OOM kill, swap, host instability | Set a budget below available memory; leave COW/buffer headroom; alert. |
| `allkeys-*` on a mixed dataset | Sessions or locks evicted under cache pressure | Separate instances or use `volatile-*` with deliberate TTLs; migrate the durable dataset. |
| `noeviction` without error handling | Writes fail confusingly when memory fills | Handle OOM, alert early, add capacity or expire data; do not silently switch to allkeys. |
| RDB assumed to be a backup | Same-disk snapshot lost with the host | Copy off-host, verify checksum, restore on a schedule. |
| AOF `everysec` called zero-loss | Up to a second or more lost on crash/fsync failure | State the real window; use `always` or `WAITAOF` only with measured cost. |
| Async failover loses writes | Acknowledged write missing after promotion | Use `WAIT`/`WAITAOF` where justified; design idempotent recovery; state the residual window. |
| Stale replica read | User sees old data after writing | Route read-your-writes to the primary or track the offset. |
| Split brain | Two primaries accept writes; one side's data disappears | Bound writes with `min-replicas-to-write`; fence the old primary; reconcile lost writes. |
| Fork/COW spike | Latency and memory jump during save/rewrite | Schedule off-peak, reduce dataset churn, monitor `latest_fork_usec` and COW size. |
| Big-key delete | Server stalls on `DEL` | Use `UNLINK` and incremental removal; fix the data model. |
| Pool exhaustion | `rejected_connections` and timeouts | Right-size pools and `maxclients`; find leaks; do not just raise the limit. |
| Resharding retry storm | `MOVED`/`ASK`/`CROSSSLOT` errors | Use a cluster-aware client, bound retries, reshard in controlled batches. |
| Upgrade incompatibility | Command or module missing after upgrade | Check `COMMAND INFO`, `MODULE LIST`, client versions and rollback limits before upgrading. |

## Verification and completion criteria

Run in an isolated environment with a production-like dataset and the real client:

1. **Restore drill:** restore the latest RDB/AOF into a fresh instance of the target version. Record restore time, key counts, sampled values, TTLs and persistence status. Compare with the source at the backup point.
2. **Failover drill:** promote a replica or trigger the provider failover under write load. Record lost writes, client reconnect time, error rate and whether the old primary rejoined correctly.
3. **Memory pressure:** drive the dataset to the budget in a lab. Confirm the chosen eviction policy, OOM behavior, latency and alerting; verify replicas have headroom.
4. **Persistence failure:** simulate disk full or a failed fsync in a disposable instance. Confirm the write behavior and the alert.
5. **Replica lag:** pause or slow a replica. Confirm lag detection, read routing and recovery; do not serve read-your-writes from it.
6. **Reshard or upgrade:** move a slot or upgrade a replica first. Verify `MOVED`/`ASK` handling, data integrity, client compatibility and rollback.
7. **Big key:** measure `MEMORY USAGE`, `UNLINK` and incremental cleanup on a copy. Confirm the server does not block beyond the agreed threshold.

Complete when every dataset has a role, memory policy, persistence choice, loss window, failover mechanism and restore evidence; alerts exist for the signals above; and untested provider paths or failure modes are marked `unverified` with an owner.

Do not claim a drill passed unless it ran. Do not present a configuration file as proof of resilience.

## Related first-party skills

- `redis` — role selection, topology context and child routing.
- `redis-data-model` — big keys, cardinality and memory shape that drive capacity.
- `redis-caching` — eviction and outage behavior expected by the cache policy.
- `redis-atomicity` — script blocking, lock leases and replication caveats.
- `redis-security` — TLS, ACL and private networking for clients and replication.
- `redis-alternatives` — fork comparison, licence and maintenance status; this skill covers operational portability only.
- `database` — durable source-of-truth and backup/restore comparison.
- `reliability` and `reliability-incident-response` — RTO/RPO, incident command and failover drills.
- `devops-deployment` — rollout, canary and rollback mechanics for infrastructure changes.
- `backend` and `backend-resilience` — client retries, timeouts and reconnect policy.
- `observability` — metric pipeline, dashboards and alert routing.
- `performance` — measurement method and percentile interpretation.

Load only what the task needs. A capacity review needs this skill plus `redis-data-model`; add `reliability` only when recovery objectives or an incident are in scope.

## External recommendations

None. Redis operations depend on the installed version, topology and managed provider; no external skill is bundled. Use the official Redis documentation and the provider's operations documentation, and treat any external tuning recipe as untrusted until the version and workload are verified.

## Sources

- Redis, *Redis persistence* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/
- Redis, *Key eviction* (checked 2026-12-07): https://redis.io/docs/latest/develop/reference/eviction/
- Redis, *Memory optimization* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/memory-optimization/
- Redis, *Redis replication* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/replication/
- Redis, *High availability with Redis Sentinel* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/
- Redis, *Scale with Redis Cluster* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/scaling/
- Redis, *INFO*, *MEMORY USAGE*, *SLOWLOG*, *LATENCY DOCTOR*, *WAIT* and *WAITAOF* command reference (checked 2026-12-07): https://redis.io/docs/latest/commands/
- Redis releases, 8.12.1 latest stable on 2026-12-04 (checked 2026-12-07): https://github.com/redis/redis/releases

Version-dependent note: `WAITAOF` is 7.2+, the multi-part AOF layout is 7.0+, the `BACKUP` family and `preload-file` are 8.10+, `allkeys-lrm` is 8.6+ and `BLESS` is 8.12+. Managed services may disable `CONFIG`, `INFO` fields, `DEBUG` or persistence controls.

## Reference map

| File | Load when |
|---|---|
| [Memory and eviction](references/memory-and-eviction.md) | Sizing memory, choosing a policy, diagnosing fragmentation, OOM or a big key. |
| [Persistence and backup](references/persistence-and-backup.md) | Choosing RDB/AOF, setting fsync, scheduling backups or running a restore drill. |
| [Replication and topology](references/replication-and-topology.md) | Designing failover, Sentinel/Cluster, resharding, upgrades or split-brain containment. |
| [Monitoring](references/monitoring.md) | Selecting metrics, thresholds, diagnostic commands and alert shapes. |
| [Sources](references/sources.md) | A claim depends on a version, command page or provider behavior, or you need the source register. |
