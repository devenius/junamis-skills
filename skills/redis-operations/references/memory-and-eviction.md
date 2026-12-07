# Memory and eviction

## When to load this reference

Load when memory is approaching the limit, evictions are appearing, the process is OOM-killed or swapping, `used_memory` and RSS diverge, a single key is disproportionately large, or you must choose `maxmemory` and `maxmemory-policy` for a dataset with a known role.

## Memory fields that matter

| Field | Meaning | How to use it |
|---|---|---|
| `used_memory` | Bytes allocated by Redis, including dataset and overhead | Compare with the budget; not the same as process RSS. |
| `used_memory_rss` | Resident pages held by the process | Detect fragmentation, allocator retention and swap. |
| `used_memory_peak` | Highest `used_memory` seen | Size for peak, not current trough. |
| `used_memory_dataset` | Memory attributed to the dataset | If it exceeds `maxmemory`, the limit is being overshot. |
| `used_memory_overhead` | Keyspace, clients, replication and other overhead | Explains why `maxmemory` is not all payload. |
| `mem_not_counted_for_evict` | Replication/AOF buffers excluded from eviction | Leave real RAM for it; it grows during failover. |
| `mem_fragmentation_ratio` | RSS divided by `used_memory` | Sustained high values suggest fragmentation; below 1 suggests swapping. |
| `allocator_frag_ratio` | Allocator active versus allocated bytes | Distinguishes allocator waste from RSS overhead. |
| `rdb_last_cow_size`, `aof_last_cow_size` | Copy-on-write bytes during the last fork | Shows the real fork cost on this workload. |
| `lazyfree_pending_objects` | Objects awaiting asynchronous free | A growing value means deletion is lagging. |

```text
INFO memory
MEMORY STATS
MEMORY DOCTOR
MEMORY USAGE cache:product:42 SAMPLES 0
```

`MEMORY USAGE ... SAMPLES 0` samples all nested values and is accurate but can be expensive on a huge collection. Use a smaller sample for a quick estimate.

## Sizing method

1. Measure a representative sample of keys with `MEMORY USAGE`, including nested values.
2. Multiply by the key count for each key family, then add the measured per-key overhead from `MEMORY STATS`.
3. Add peak-to-average growth, replication buffers and the measured COW during fork.
4. Add failover headroom: a promoted replica needs the full dataset plus its own buffers.
5. Set `maxmemory` below available RAM, not at the host limit. Leave room for the OS, the allocator, TLS buffers and the Redis process itself.
6. Load-test at the target throughput and observe `used_memory_peak`, `rdb_last_cow_size` and latency. Do not size from average value size alone.

There is no universal bytes-per-key figure; encoding, key/value length, TTLs and the allocator dominate.

## Eviction policies

| Policy | Evicts | Use for |
|---|---|---|
| `noeviction` | Nothing; allocating writes fail when full | Sessions, queues, locks, primary data. |
| `allkeys-lru` | Least recently used keys, approximated | General cache with a hot subset. |
| `allkeys-lfu` | Least frequently used keys | Cache where frequency separates hot from cold better than recency. |
| `allkeys-random` | Random keys | Uniform access; rarely the best default. |
| `volatile-lru` / `volatile-lfu` / `volatile-random` | Only keys with a TTL | Mixed instance where durable keys have no TTL. |
| `volatile-ttl` | Keys with the shortest remaining TTL | TTLs encode eviction priority. |
| `allkeys-lrm` / `volatile-lrm` | Least recently modified (Redis 8.6+) | Read-heavy data where stale writes should go first. |

```text
CONFIG SET maxmemory 8gb
CONFIG SET maxmemory-policy allkeys-lru
CONFIG SET maxmemory-samples 10
```

- `volatile-*` behaves like `noeviction` when no keys have a TTL. A mixed instance can therefore fail writes even though it looks like it has an eviction policy.
- `allkeys-*` can evict sessions, locks or queue state if they share the instance. Separate the roles; do not rely on key naming to protect them.
- `maxmemory-samples` trades CPU for closer LRU/LFU approximation; raise it only after measuring.
- LFU adds `lfu-log-factor` and `lfu-decay-time`. A decay of `0` never decays, which can keep historically hot keys forever.
- Redis 8.12 `BLESS SET key NO-EVICT` protects selected keys. It can prevent eviction from freeing enough memory, so it is a targeted exception, not a role-separation strategy.

Replicas ignore `maxmemory` by default; the primary sends eviction `DEL`s, so a replica can exceed its configured limit. Size replicas for the primary's dataset plus buffers, or set `replica-ignore-maxmemory no` only with a clear consistency argument.

## Noeviction behavior

With `noeviction`, commands that would allocate more memory return an OOM error, while reads and deletes still work. Applications must handle this as a capacity event, not a transient error to retry forever. Alert before the limit, not after writes start failing. `INFO commandstats` shows rejected calls; `INFO stats` shows `evicted_keys` (zero under `noeviction`).

## Fragmentation and copy-on-write

RSS can stay high after keys are deleted because the allocator cannot return pages that are still partly used. This is normal; provision for peak. A ratio above roughly 1.5 with low free memory is worth investigating, but a single spike is not a diagnosis. Check `allocator_frag_ratio`, `allocator_rss_ratio`, `rss_overhead_ratio` and `MEMORY DOCTOR`.

Options:

- `activedefrag yes` with the `active-defrag-*` thresholds moves allocations to compact free space at a CPU cost.
- `MEMORY PURGE` asks the allocator to release free pages; it may not help if pages are still in use.
- A restart or RDB reload compacts memory but costs availability and restore time; do not use it as routine tuning.

Fork for RDB or AOF rewrite uses copy-on-write. The child shares pages until the parent writes; the extra RSS depends on write volume during the fork, not only dataset size. Measure `rdb_last_cow_size` and `aof_last_cow_size`, schedule saves away from peak writes, and leave headroom. `latest_fork_usec` shows the pause cost on the main thread.

## Big keys

A big key is a latency, memory, migration and backup problem. Review triggers, not hard limits: many thousands of elements, a value approaching a megabyte, or a key whose `MEMORY USAGE` dominates its family.

```bash
redis-cli --bigkeys
redis-cli --memkeys
redis-cli --hotkeys          # requires an LFU policy
redis-cli --scan --pattern 'cache:*' | head
```

- Never use `KEYS` in production; use `SCAN` with a `MATCH` and a bounded count.
- Delete with `UNLINK` so the free happens off the main thread.
- For a huge collection, iterate with `HSCAN`/`SSCAN`/`ZSCAN` and delete in bounded batches, or migrate to a sharded key layout.
- `lazyfree-lazy-user-del yes`, `lazyfree-lazy-eviction yes` and `lazyfree-lazy-expire yes` move frees to a background thread; they trade CPU and memory growth for lower latency.
- A big key also slows Cluster slot migration and RDB/AOF rewrite; fix the data model in `redis-data-model`, then re-size here.

## Capacity and failover headroom

| Component | Headroom to plan |
|---|---|
| Dataset peak | Measured peak, not current usage. |
| Fork/COW | Measured `*_last_cow_size` at realistic write rate. |
| Replication/AOF buffers | `mem_not_counted_for_evict` plus growth during resync/failover. |
| Client buffers | `client-output-buffer-limit` and slow consumers. |
| Allocator fragmentation | RSS overhead observed after a peak. |
| Failover | A promoted replica must hold the full dataset and its own buffers. |

## Failure patterns

| Symptom | Likely cause | Action |
|---|---|---|
| OOM-killed process | `maxmemory` unset or above RAM; host pressure | Set a budget, add headroom, check swap and overcommit. |
| Evictions on session data | `allkeys-*` on a mixed instance | Separate roles; migrate sessions; use `noeviction`. |
| Writes fail with OOM | `noeviction` or `volatile-*` with no TTL keys | Handle the error, add capacity, expire data or change role. |
| RSS much higher than used | Fragmentation or allocator retention after peak | Check ratios, consider active defrag, provision peak. |
| Latency spike during save | Fork/COW or disk stall | Measure fork/COW, schedule off-peak, use a faster disk. |
| Delete stalls the server | Large synchronous `DEL` | Use `UNLINK` and incremental deletion. |
| Replica OOM | Replica ignores `maxmemory`; buffers grew | Size replicas larger; monitor them as independent hosts. |

## Sources

- Redis, *Key eviction* (checked 2026-12-07): https://redis.io/docs/latest/develop/reference/eviction/
- Redis, *Memory optimization* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/memory-optimization/
- Redis, *INFO*, *MEMORY STATS*, *MEMORY USAGE*, *MEMORY DOCTOR*, *UNLINK* and *BLESS SET* command reference (checked 2026-12-07): https://redis.io/docs/latest/commands/
- Redis, *Redis replication — Maxmemory on replicas* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/replication/
- Redis releases, 8.12.1 latest stable on 2026-12-04 (checked 2026-12-07): https://github.com/redis/redis/releases

Version note: `allkeys-lrm`/`volatile-lrm` are 8.6+; `BLESS` is 8.12+. Policy names and `INFO` fields differ on managed services.
