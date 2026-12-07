# Monitoring and diagnostics

## When to load this reference

Load when choosing Redis metrics and alerts, investigating latency, evictions, memory growth, rejected connections, replica lag, persistence errors or an unexpected failover, or when a dashboard reports "healthy" while users see errors.

## Metric catalog

| Section | Metric | Meaning / action |
|---|---|---|
| `server` | `redis_version`, `uptime_in_seconds`, `run_id` | Version gate and restart detection. A changed `run_id` means a new process. |
| `clients` | `connected_clients`, `blocked_clients`, `tracking_clients`, `rejected_connections`, `maxclients` | Connection pressure, blocking, client-side caching; sustained rejects mean capacity or file-descriptor trouble. |
| `memory` | `used_memory`, `used_memory_rss`, `used_memory_peak` | Budget, fragmentation and peak headroom. |
| `memory` | `maxmemory`, `mem_fragmentation_ratio`, `mem_not_counted_for_evict` | Eviction limit, RSS overhead and buffers excluded from eviction. |
| `memory` | `used_memory_dataset_perc`, `lazyfree_pending_objects` | Payload share and backlog of asynchronous frees. |
| `persistence` | `rdb_last_bgsave_status`, `rdb_last_save_time`, `rdb_changes_since_last_save` | Snapshot health and staleness. |
| `persistence` | `aof_last_write_status`, `aof_last_bgrewrite_status`, `aof_rewrite_in_progress` | AOF health; `err` is urgent. |
| `persistence` | `aof_delayed_fsync`, `rdb_last_cow_size`, `aof_last_cow_size` | fsync stalls and fork/COW cost. |
| `stats` | `evicted_keys`, `expired_keys`, `keyspace_hits`, `keyspace_misses` | Eviction/expiry behavior and cache effectiveness. |
| `stats` | `rejected_connections`, `sync_full`, `sync_partial_ok`, `sync_partial_err` | Admission and replication resync behavior. |
| `stats` | `latest_fork_usec`, `total_forks` | Main-thread fork pause and frequency. |
| `stats` | `current_eviction_exceeded_time`, `blessed_keys` | Time over the memory limit; keys protected from eviction (8.12+). |
| `replication` | `role`, `connected_slaves`, `master_link_status` | Topology and replica connectivity. |
| `replication` | `master_last_io_seconds_ago`, `master_sync_in_progress`, per-replica `lag` | Lag and full-sync state. |
| `replication` | `master_repl_offset`, `slave_repl_offset`, `repl_backlog_histlen` | Offset progress and partial-resync coverage. |
| `cpu` | `used_cpu_sys`, `used_cpu_user`, children variants | CPU pressure from clients, fork and rewrite. |
| `commandstats` | `calls`, `usec`, `rejected_calls`, `failed_calls` per command | Which command is slow or rejected. |
| `latencystats` | `latency_percentiles_usec_<cmd>` | Per-command p50/p99/p99.9 when latency tracking is enabled. |
| `errorstats` | `errorstat_<CODE>` | Error code rates, for example `WRONGTYPE` or `OOM`. |
| `cluster` | `cluster_state`, `cluster_slots_assigned`, `cluster_slots_ok`, `cluster_size` | Slot coverage and cluster health. |
| `keyspace` | `db0:keys`, `expires`, `avg_ttl` | Dataset size and TTL coverage per database. |

`INFO` without arguments is expensive on a large instance; request a section such as `INFO memory`, `INFO replication` or `INFO commandstats`. `INFO all` includes per-command sections and is heavier still.

## Diagnostic commands

```text
INFO memory
INFO persistence
INFO replication
INFO clients
INFO stats
INFO commandstats
INFO errorstats
INFO latencystats
MEMORY STATS
MEMORY DOCTOR
SLOWLOG GET 10
SLOWLOG LEN
LATENCY LATEST
LATENCY DOCTOR
LATENCY HISTORY fork
CLIENT LIST TYPE normal
CLIENT INFO
```

- `SLOWLOG GET` shows recent slow commands; `slowlog-log-slower-than` is in microseconds, `slowlog-max-len` bounds the log. Lowering it adds overhead and can capture sensitive arguments.
- `LATENCY LATEST`/`LATENCY DOCTOR` summarize events such as `fork`, `command` and `aof-fsync-always`; `LATENCY HISTORY` shows the timeline.
- `CLIENT LIST` shows address, age, idle, flags, database, command and buffer sizes. `CLIENT KILL` is a containment tool, not a capacity fix.
- `redis-cli --latency`, `--latency-history` and `--stat` measure from a client host; they include network and are not a substitute for server-side percentiles.
- `redis-cli --bigkeys`, `--memkeys` and `--hotkeys` find large or hot keys. `--hotkeys` requires an LFU policy.
- `MONITOR` prints every command, affects performance and exposes data. Use it only in a lab or a tightly scoped incident, never as an audit log.

## Health by role

| Role | Healthy looks like | Alert on |
|---|---|---|
| Cache | Hit ratio near the expected baseline; evictions present; memory bounded | Hit ratio collapse, rejected connections, latency above SLO, memory at the limit with no headroom. |
| Session | Zero evictions; persistence `ok`; replica link up; failover tested | Any eviction, OOM write error, replica link down, restore older than the RPO. |
| Queue/stream | Backlog and pending entries bounded; consumers acking; persistence `ok` | Pending entries growing, oldest pending age above threshold, evictions, AOF error. |
| Lock/coordination | Low latency; no evictions; failover tested | Evictions, failover, latency spike, lock acquisition failures. |
| Primary store | Persistence `ok`; replicas in sync; restore drill current | Any persistence error, failover, eviction, replica lag beyond RPO. |

## Threshold derivation

Do not import fixed thresholds. Derive each one:

- **Memory:** warn at the budget minus measured COW, replication buffers and fragmentation headroom; page when the remaining headroom cannot absorb a fork. Measure `rdb_last_cow_size` and `mem_not_counted_for_evict`.
- **Evictions:** alert on any increase for a durable role; for a cache, alert only when evictions diverge from the expected baseline or the hit ratio falls.
- **Rejected connections:** any sustained rate above zero is actionable; distinguish a burst from a leak.
- **Replica lag:** set the bound from the RPO and the read-your-writes policy, not from a default.
- **Persistence:** page on `rdb_last_bgsave_status:err`, `aof_last_write_status:err`, or a snapshot older than the backup schedule.
- **Latency:** alert when p99 exceeds the SLO for a sustained window, and when a new command class appears in `SLOWLOG` or `LATENCY`.
- **Fork:** alert when `latest_fork_usec` or COW exceeds the measured baseline for the workload.
- **Cluster/Sentinel:** page on `cluster_state:fail`, uncovered slots, lost quorum, or a failover event.

Pair every alert with an action, a runbook and an owner.

## Dashboard shape

1. **Top row:** availability, errors, p99 latency, replication state, current failover.
2. **Memory:** used versus max, RSS versus used, fragmentation, peak, COW, buffers, evictions, OOM.
3. **Persistence:** last save, AOF status, rewrite progress, disk free, fsync delay.
4. **Replication:** link, lag, offsets, backlog, resyncs, failover count.
5. **Clients and commands:** connected/blocked/rejected, output buffers, top commands by time/errors, slowlog, error codes.
6. **Cluster:** slots assigned/ok, node count, balance, migration state.

## Failure patterns

| Symptom | First checks | Likely cause |
|---|---|---|
| Latency spike with normal CPU | `SLOWLOG`, `LATENCY DOCTOR`, `latest_fork_usec`, disk | Big key, fork/COW, fsync stall, blocking command. |
| Memory near limit but no evictions | `maxmemory-policy`, `volatile-*` TTL coverage, `commandstats` rejects | `noeviction` or volatile policy with no TTL keys. |
| Evictions on durable data | Policy, role mix, `INFO keyspace` | Cache and durable datasets share an instance. |
| Replica link flapping | Network, `repl-timeout`, backlog, primary CPU | Timeout too tight, backlog too small, full resync loop. |
| Writes fail with `OOM` | `maxmemory`, `used_memory`, `mem_not_counted_for_evict` | Limit reached, buffers grew, replica promotion. |
| Persistence `err` | Disk free, permissions, fsync, `dmesg` | Disk full, read-only volume, failing device. |
| Rejected connections | `maxclients`, file descriptors, pool size | Pool leak or too many app instances. |
| Cluster state fail | `CLUSTER INFO`, `CLUSTER NODES`, quorum | Lost majority, uncovered slots, network partition. |

## Sources

- Redis, *INFO* command reference and sections (checked 2026-12-07): https://redis.io/docs/latest/commands/info/
- Redis, *SLOWLOG GET*, *LATENCY DOCTOR*, *LATENCY LATEST*, *CLIENT LIST*, *MEMORY STATS* and *MEMORY DOCTOR* command reference (checked 2026-12-07): https://redis.io/docs/latest/commands/
- Redis, *Key eviction* and *Memory optimization* (checked 2026-12-07): https://redis.io/docs/latest/develop/reference/eviction/ and https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/memory-optimization/
- Redis, *Redis replication* and *Scale with Redis Cluster* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/replication/ and https://redis.io/docs/latest/operate/oss_and_stack/management/scaling/
- Redis releases, 8.12.1 latest stable on 2026-12-04 (checked 2026-12-07): https://github.com/redis/redis/releases

Version note: `latency-tracking`/`INFO latencystats` and `errorstats` are Redis 7.0+; `blessed_keys` is 8.12+. Managed services may hide or rename `INFO` fields.
