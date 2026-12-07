# Redis failure modes

## When to load this reference

Load when Redis is slow, unavailable, losing data or behaving inconsistently, or when reviewing a deployment for the failures that are easy to miss: eviction of state, loss on failover, hot keys, cross-slot errors, retry storms and split brain. Use it to diagnose and route; persistence, resharding and ACL depth belong to `redis-operations` and `redis-security`.

## Triage order

1. Is the server reachable? `redis-cli PING`, then `INFO server` for role and mode.
2. Is it healthy? `INFO memory`, `INFO stats`, `INFO persistence`, `INFO replication`, `INFO cluster`.
3. Is one command or key responsible? `SLOWLOG GET 10`, `LATENCY DOCTOR`, `CLIENT LIST`.
4. Is the application amplifying the problem? Retry rate, pool wait, reconnect logs, origin load.
5. Preserve evidence before changing configuration. Record timestamps, `INFO` snapshots and the client behavior.

## Failure table

| Failure | Signal | Diagnose | Action |
|---|---|---|---|
| Memory limit reached | `OOM command not allowed`, write errors, `evicted_keys` rising | `INFO memory`, `CONFIG GET maxmemory maxmemory-policy`, `INFO stats` | Add headroom, fix the policy, remove big keys or scale; do not raise the limit blindly |
| State evicted with cache | Sessions, locks or queue entries disappear | `evicted_keys`, key TTLs, policy | Separate stateful workloads or use `noeviction`; restore affected state |
| Data lost on restart | Keys missing after crash | `INFO persistence`, `CONFIG GET appendonly appendfsync save`, last save status | Restore backup; tighten persistence or reclassify as cache |
| Data lost on failover | Recent acknowledged writes missing after promotion | `INFO replication`, replica lag, failover logs | Accept and document, or use persistence/`WAIT`/`min-replicas-to-write`; verify the residual window |
| Replica lag | Stale reads, `master_link_status: down`, growing offset | `INFO replication`, `INFO stats` | Check network, disk, big keys and output buffers; route reads to primary if freshness matters |
| Hot key | One shard or CPU saturated, p99 spike, uneven latency | `redis-cli --hotkeys` (LFU), `SLOWLOG`, per-key traffic sampling | Local cache, key sharding, read replicas or redesign the access pattern |
| Big key | Latency spike on one command, slow replication, slow deletion | `redis-cli --bigkeys`, `MEMORY USAGE <key>`, `STRLEN`/`HLEN`/`SCARD`/`ZCARD`/`XLEN` | Split the structure, trim, use `UNLINK`/lazy-free, move the operation off the hot path |
| Cross-slot error | `CROSSSLOT Keys in request don't hash to the same slot` | `CLUSTER KEYSLOT <key>` for each key | Add a shared hash tag or split the command; see `redis-data-model` |
| Resharding interruption | `TRYAGAIN`, `ASK` redirections, transient multi-key failures | `CLUSTER INFO`, `CLUSTER NODES`, migration status | Let resharding finish; retry bounded; avoid multi-key work during migration |
| Lock or lease failure | Two writers enter the critical section, or a crashed holder blocks it | Lease TTL, owner token, clock, pause duration | Fencing token, bounded lease, verify ownership on release; see `redis-atomicity` |
| Retry storm | Reconnect loop, connection count spikes, latency climbs during an incident | `INFO clients`, `CLIENT LIST`, client metrics | Cap retries, exponential backoff with jitter, circuit breaker, cap pool size |
| Connection exhaustion | `ERR max number of clients reached`, pool timeouts | `INFO clients`, `CLIENT LIST`, `CONFIG GET maxclients` | Fix leaks and pool-per-process; raise limits only with memory headroom |
| Slow command blocks server | Everything slow at once, high command latency | `SLOWLOG GET`, `LATENCY HISTORY`, `COMMAND INFO` | Remove `KEYS`, large `MGET`, long Lua or huge range commands; bound them |
| Split brain | Two masters accept writes after a partition | Sentinel/Cluster logs, `INFO replication`, epoch/role | `min-replicas-to-write`, majority quorum, reconcile and reinitialize the stale side |
| Public exposure | Unauthenticated access, unknown commands, data exfiltration | Bind address, protected mode, ACL, firewall, `CLIENT LIST` | Stop, isolate, rotate credentials, preserve evidence; route to `redis-security` |
| Fragmentation | `used_memory_rss` far above `used_memory` | `INFO memory` (`mem_fragmentation_ratio`) | Activate defrag or restart with a plan; `redis-operations` owns the decision |

## Eviction and memory

`maxmemory` limits dataset memory, but replication/AOF buffers are not included in the comparison, and RSS can exceed it because of fragmentation and allocator overhead. Leave headroom. A `volatile-*` policy evicts only keys with a TTL and behaves like `noeviction` when none are evictable; `allkeys-*` can evict sessions or queue entries. If the instance holds both cache and state, isolate them.

`INFO stats` exposes `keyspace_hits`, `keyspace_misses`, `evicted_keys` and `expired_keys`. A low hit ratio with high evictions means the working set does not fit or the policy is wrong. A high expired count may mean TTLs are too short. Do not tune `maxmemory-samples` before confirming the policy and the actual working set.

## Replication and failover

`INFO replication` on the primary lists replicas and their offsets; on a replica it shows `master_link_status` and `master_last_io_seconds_ago`. Compare offsets to estimate lag. A replica that is far behind is a poor promotion candidate and a source of stale reads.

Sentinel and Cluster failover are not instantaneous. The client must discover the new master, and the old master may accept writes until it loses quorum or is reconfigured. `min-replicas-to-write` bounds that window at the cost of refusing writes when replicas are unavailable. After any failover, verify the new topology and the actual lost offset before declaring recovery.

## Recovery rules

- Stop the amplifying path first: reduce concurrency, disable retries or open the circuit.
- Preserve `INFO`, `SLOWLOG`, `CLIENT LIST` and relevant logs before restarting or reconfiguring.
- Prefer a reversible configuration change with a rollback over an irreversible data operation.
- Never run `FLUSHALL`, `FLUSHDB`, `KEYS` or a broad `DEL` as a diagnostic; scope deletion with `SCAN` and an inventory.
- If the role, topology or failover behavior cannot be established, report `blocked` and name the missing fact.

## Sources

- Redis documentation, "Key eviction" — https://redis.io/docs/latest/develop/reference/eviction/ — accessed 2026-12-07.
- Redis documentation, "Redis replication" — https://redis.io/docs/latest/operate/oss_and_stack/management/replication/ — accessed 2026-12-07.
- Redis documentation, "Redis cluster specification" — https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ — accessed 2026-12-07.
- Redis documentation, "INFO" — https://redis.io/docs/latest/commands/info/ — accessed 2026-12-07.
- Redis documentation, "MEMORY USAGE" — https://redis.io/docs/latest/commands/memory-usage/ — accessed 2026-12-07.
- Redis documentation, "SLOWLOG GET" — https://redis.io/docs/latest/commands/slowlog-get/ — accessed 2026-12-07.
- Redis documentation, "SCAN" — https://redis.io/docs/latest/commands/scan/ — accessed 2026-12-07.
