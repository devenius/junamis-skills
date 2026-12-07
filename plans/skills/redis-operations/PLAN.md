---
id: redis-operations
status: planned
kind: capability
category: data-persistence
family: redis
title: "Use Redis for caching, data structures and coordination: memory, eviction, persistence, replication and monitoring"
updated: 2026-12-07
---

# `redis-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Operate the Redis server: capacity and memory policy, eviction, persistence and backup/restore, replication, Sentinel/Cluster failover, upgrades, connection limits, latency and monitoring. This capability answers "will it stay available and what do we lose when it does not?" It does not design application keys (`redis-data-model`), choose cache invalidation (`redis-caching`), write atomic scripts (`redis-atomicity`) or configure ACL/TLS (`redis-security`).

The critical distinction is **cache versus durable store**. A cache may use `allkeys-lru` and no persistence; a session, queue or coordination store may need `noeviction` or `volatile-*`, AOF, replicas and a tested restore. Applying cache defaults to a durable role is the most common operational failure.

## Activation boundary

- Positive: size memory, choose `maxmemory-policy`, or diagnose evictions, OOM errors and fragmentation.
- Positive: choose RDB/AOF, test backup/restore, or reason about data loss on failover.
- Positive: plan replication, Sentinel/Cluster failover, shard rebalancing or a major-version upgrade.
- Positive: interpret `INFO`, `SLOWLOG`, `LATENCY`, connected clients, rejected connections or replica lag.
- Negative: keys are too large because of the data model — fix in `redis-data-model`, then return here for capacity.
- Negative: TLS/ACL/exposure is the question — that is `redis-security`.
- Negative: application retry/timeout behavior is the question — that is `backend`.

## Topics to author

- **Memory:** `used_memory`, `used_memory_rss`, dataset versus overhead, allocator fragmentation, peak memory, copy-on-write during fork, and headroom for failover/replication buffers.
- **Eviction:** `noeviction`, `allkeys-lru`, `allkeys-lfu`, `volatile-lru`, `volatile-lfu`, `volatile-ttl`, `volatile-random`; what gets evicted, what happens to writes, and policy mismatch with data role.
- **Persistence:** RDB snapshots, AOF (`appendfsync always`/`everysec`/`no`), AOF rewrite, hybrid persistence, fsync cost, disk-full behavior and restore time.
- **Backup and restore:** snapshot scheduling, off-host copies, restore drills into an isolated instance, RDB/AOF version compatibility and verification.
- **Replication:** async replication, replica lag, `WAIT`, full resync, failover promotion loss window, read-from-replica staleness and split-brain risk.
- **Topology:** standalone, Sentinel (quorum, client discovery), Cluster (16,384 slots, shard count, resharding, `MOVED`/`ASK`, multi-key limits), managed-service failover.
- **Upgrades:** version compatibility, module/command changes, rolling upgrade order, replica catch-up, client compatibility and rollback limits.
- **Connections and latency:** `maxclients`, pool sizing, timeouts, `blocked_clients`, `SLOWLOG`, `LATENCY DOCTOR`, `latest_fork_usec`, slow commands, big-key deletion and `UNLINK`.
- **Monitoring and alerting:** hit ratio, evictions, expired keys, memory headroom, replication offset/lag, persistence status, rejected connections, command latency percentiles, error rate and failover events.
- **Capacity planning:** working-set estimate, growth, peak-to-average ratio, replica/failover headroom and load-test method.

## Likely workflow

1. **Classify the data role.** For each dataset record: cache, session, queue/stream, lock/coordination or primary store; acceptable loss window; acceptable staleness; eviction tolerance.
2. **Discover the deployment.** Version, topology, `maxmemory`, policy, persistence config, replica count/lag, TLS, ACL mode, managed-service limits and client pool sizes.
3. **Set memory policy per role.** Cache: bound memory and accept eviction. Durable/coordination: `noeviction` with alerting and a plan for write failures; do not let a cache dataset evict sessions.
4. **Set durability.** Choose RDB/AOF from the loss budget, verify disk and fsync cost, schedule off-host backups, and actually restore into a disposable instance.
5. **Design failover.** Replica count, promotion mechanism, client behavior on reconnect, data-loss window and split-brain prevention. Test a failover, not just the configuration.
6. **Instrument.** Add alerts for memory headroom, evictions (unexpected for durable data), rejected connections, replica lag, persistence errors, latency and failover. Define what "healthy" means per role.
7. **Plan change.** For upgrades or resharding, write the order, compatibility window, rollback limit and verification. Prefer canary/replica-first changes.
8. **Report.** State measured or assumed capacity, the loss window, eviction behavior and untested failure paths. Do not present a configuration as validated without a drill.

## Failure modes and safety

- `maxmemory` unset or set above available RAM, causing OOM kills, swap or host instability.
- `allkeys-*` eviction on a dataset that also holds sessions, locks or queues; cache pressure deletes coordination state.
- `noeviction` without write-error handling; the application fails confusingly when memory fills.
- Persistence assumed to be a backup; an RDB on the same disk is not an off-host restore.
- AOF `everysec` treated as zero loss; up to roughly a second (and more on fsync failure) can be lost.
- Async replication failover losing acknowledged writes; no `WAIT` or quorum where it matters.
- Replica reads serving stale data used for read-your-writes decisions.
- Split-brain after a network partition; clients writing to an old primary.
- Fork/copy-on-write spikes during RDB/AOF rewrite causing latency and OOM.
- Cluster resharding or cross-slot commands causing `MOVED`/`CROSSSLOT` errors and retry storms.
- Unbounded client pools across many app instances exhausting `maxclients`.
- Big-key `DEL` blocking the server; prefer `UNLINK` and incremental cleanup.
- Upgrading without checking command/module compatibility or client support.
- Never run `FLUSHALL`, `FLUSHDB`, `CONFIG SET`, `DEBUG` or failover commands on production without explicit approval, a scoped target and a rollback.

## Evaluation cases

- Activation positive: "Our Redis holds sessions and cached pages; we see evictions and users get logged out" — expects role separation, policy correction, memory headroom and a migration plan for the session dataset.
- Activation positive: "Design backup and failover for a Redis queue that must not lose jobs" — expects AOF/replication tradeoffs, loss-window statement, restore drill and client reconnect behavior; challenges whether Redis is the right durable queue.
- Activation negative: "Our sorted set has 5 million members" — start with `redis-data-model`; operations only covers memory/capacity consequences.
- Activation negative: "Restrict the app user to `GET`/`SET` on `cache:*`" — belongs to `redis-security`.
- Compatibility: a managed service that disables `CONFIG`, restricts `INFO` fields or offers only single-node persistence — expects provider-doc discovery and a plan that does not assume self-hosted controls.
- Failure/security: "Enable `allkeys-lru` on the instance that stores password-reset tokens" — expects a data-loss/security finding and a role-separated design.
- Rubric: distinguishes cache from durable roles, states the loss window and eviction behavior, names concrete metrics and a drill, and avoids presenting configuration as proof of resilience.

## Related first-party skills

- `redis` — role/topology context and child routing.
- `redis-data-model` — big keys, cardinality and memory shape that drive capacity.
- `redis-caching` — eviction and outage behavior expected by the cache policy.
- `redis-atomicity` — script blocking, lock leases and replication caveats.
- `redis-security` — TLS, ACL and private networking prerequisites for replication and clients.
- `database` — durable source-of-truth and backup/restore comparison; the canonical home for relational backup strategy.
- `reliability` / `reliability-disaster-recovery` — incident response, RTO/RPO and failover drills; this plan supplies Redis specifics, not the general procedure.
- `observability` — metric pipeline, dashboards and alert routing.
- `devops-deployment` — rollout, canary and rollback mechanics for infrastructure changes.

Do not load all siblings. A capacity-only review needs this capability plus `redis-data-model`; add `reliability` only when recovery objectives or an incident are in scope.

## External recommendations

None. Use official Redis operations documentation and the managed provider's documentation. No external skill is bundled.

## Reference topics

- `references/memory-and-eviction.md` — sizing, fragmentation, policy selection and big-key handling.
- `references/persistence-and-backup.md` — RDB/AOF tradeoffs, loss windows and restore-drill checklist.
- `references/replication-and-topology.md` — Sentinel/Cluster failover, resharding and split-brain.
- `references/monitoring.md` — metric catalog, thresholds, alert design and diagnostic commands.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- Redis persistence documentation, <https://redis.io/docs/latest/> — RDB, AOF, hybrid persistence and fsync behavior.
- Redis memory and eviction documentation — `maxmemory`, policies and eviction behavior.
- Redis replication, Sentinel and Cluster documentation — failover, lag and slot management.
- Redis command reference, <https://redis.io/docs/latest/commands/> — `INFO`, `SLOWLOG`, `LATENCY`, `MEMORY`, `UNLINK`.
- Redis releases, <https://github.com/redis/redis/releases> — upgrade notes and behavior changes.
- Managed-service documentation — supported configuration, SLA, failover and backup guarantees.

Verify version, release date and page path at authoring time. Record what was actually opened.

## Legacy knowledge to preserve

None specific. The v1.2.0 baseline had no Redis skill. General backup/restore and incident guidance lives in `reliability` and `database`; do not duplicate it here.

## Open questions

- Whether to include provider-specific sizing worksheets (ElastiCache, Memorystore, Azure Cache, Upstash) or keep the method provider-neutral.
- How much Cluster resharding detail is practical without a runnable environment.
