# Role and topology

## When to load this reference

Load when you must decide what Redis is authoritative for, how much data it may lose, whether a single node, Sentinel or Cluster is justified, or how the application should behave when Redis is unavailable. Load it before any caching, key-design or operations work when the role is still unsettled.

## Classify the role first

For each key class, answer all six questions. A "no" on the rebuild path means Redis is a primary store, not a cache.

| Question | Consequence |
|---|---|
| What is the source of truth? | If Redis is the only copy, durability and backup become mandatory |
| Can the value be rebuilt? From where, and how slowly? | Rebuild cost sets the outage behavior and warm-up plan |
| What staleness is acceptable? | TTL, invalidation and replica-read policy follow |
| What loss is acceptable on failover? | RDB/AOF and replication settings follow |
| May the key be evicted? | Eviction policy and workload isolation follow |
| Who may read it? | Key namespace, ACL and network boundary follow |

| Role | Typical key shape | Authoritative | Eviction | Outage behavior |
|---|---|---|---|---|
| Cache | One entry per origin resource | No | Evictable | Serve from origin with bounded concurrency |
| Session | Session id to session record | Yes (or mirrored) | Never evict live sessions | Deny, or fall back to the primary session store |
| Rate limit | Counter per subject and window | Yes for the counter | Expire, do not evict | Allow with a local limit, or reject; decide explicitly |
| Queue / stream | Stream or list plus consumer group | Yes for in-flight work | Never evict | Producers block/fail; consumers retry and claim |
| Leaderboard | Sorted set per board | Derived | Rebuildable | Read from origin or degrade the feature |
| Lock / lease | Token with expiry | Coordination only | Never evict | Reject the critical section without a valid lease |
| Primary store | Any data type | Yes | `noeviction` | Fail writes; restore from a tested backup |

Do not mix a cache and a stateful workload on one instance with a volatile eviction policy. If sessions, locks or queue entries share an instance with cache entries, a memory spike can delete them.

## Durability budget

| Mode | What it protects | Documented loss window | Operational cost |
|---|---|---|---|
| No persistence | Nothing across a restart | Everything since the process started | Lowest; only for rebuildable data |
| RDB snapshots | Point-in-time state | Everything since the last successful save | Fork and copy-on-write; a large dataset can pause the process briefly |
| AOF `everysec` | Write stream, fsynced about once per second | About one second of writes | AOF files are larger; rewrite and fsync overhead |
| AOF `always` | Write stream, fsynced per batch | Smallest window; still not a distributed commit | Slowest write path; group commit helps concurrent writers |
| RDB + AOF | Both | AOF is used on restart when both exist | Two persistence mechanisms to monitor and back up |

AOF is opt-in; confirm `appendonly`, `appendfsync` and the multi-part AOF directory rather than assuming a default. RDB save points are configurable with `save`; a restart without a recent successful save loses the interval.

Replication does not repair the budget. Redis replication is asynchronous by default:

- `WAIT numreplicas timeout` confirms that replicas acknowledged the bytes; it does not make Redis a CP system.
- A failover promotes a replica that may not have the latest write. The loss window depends on replication lag and persistence on the promoted node.
- `min-replicas-to-write` and `min-replicas-max-lag` stop an isolated master from accepting writes after the threshold; they reduce, not eliminate, the window.
- A master with persistence disabled plus automatic restart can come back empty and cause replicas to discard their data. Disable auto-restart or keep persistence on.

Write down the answer as a number and a scenario: "on a primary failure we may lose up to N seconds of writes; we accept it because the value is a cache" or "we do not accept it, so Redis is not the system of record."

## Consistency budget

| Question | Safe default | Risk |
|---|---|---|
| May a reader see an older value than its own write? | Route read-your-writes to the primary or bypass the cache for that request | A stale replica or cache entry hides the write |
| How long may a value be stale? | Explicit TTL per key class, shorter than the product's tolerance | "Cache forever" turns a bug into permanent corruption |
| Who invalidates? | The writer, after commit, plus TTL as a backstop | Invalidation before commit leaves a wrong entry after rollback |
| Are replica reads allowed? | Only for data that tolerates lag; never for authorization or locks | A lagging replica grants or denies incorrectly |
| Is multi-region active-active? | Avoid unless conflict handling is designed; Redis Cluster is not a CRDT | Last-writer-wins or split brain |

## Topology decision

| Requirement | Standalone | Sentinel | Cluster | Managed |
|---|---|---|---|---|
| Single node is acceptable | Yes | Overkill | Overkill | Yes |
| Automatic failover, no sharding | No | Yes | Yes, but heavier | Yes |
| Dataset exceeds one node's memory | No | No | Yes | Provider-dependent |
| Cross-slot multi-key operations | Allowed | Allowed | Must share a hash slot | Check provider mode |
| Multiple logical databases | Yes | Yes | No; database 0 only | Check provider |
| Client complexity | Lowest | Needs Sentinel-aware client | Needs Cluster-aware client and redirection handling | Driver-dependent |
| Split-brain tolerance | None | Majority of Sentinels required | Majority of masters required | Provider-specific |

Sentinel runs on TCP 26379 by default, needs at least three independent processes, and uses quorum for failure detection but a majority of Sentinels to authorize a failover. It does not shard. Cluster uses 16,384 hash slots, a cluster bus on the client port plus 10,000 by default, `MOVED`/`ASK` redirection and asynchronous replication. It is unavailable on the minority side of a partition.

Do not choose Cluster to avoid designing a key. Choose it when the working set, throughput or failure domain genuinely exceeds a single primary with replicas. Do not choose a single node for data whose loss stops the product.

## Failure stance

Decide per role, not globally.

| Role | Fail-open | Fail-closed |
|---|---|---|
| Cache | Serve from origin with a concurrency cap and circuit breaker | Only when origin cannot absorb the load or data is authorization-sensitive |
| Session | Fall back to a durable session store | Deny protected access; never treat a miss as a valid anonymous session |
| Rate limit | Allow with a conservative local fallback | Reject or queue when abuse cost exceeds availability cost |
| Queue | Buffer locally only with bounded, durable storage | Reject the produce request with a retryable error |
| Lock | Not safe; the lock is not the invariant | Reject the critical section without ownership and fencing |
| Primary store | Never silently | Return an error and preserve the write path |

The default for a read cache is fail-open to the origin **only if** the origin is protected from the resulting stampede. A cache outage that becomes a database outage is a design failure, not an acceptable degradation.

## Discovery sequence

```bash
redis-server --version
redis-cli INFO server
redis-cli INFO replication
redis-cli INFO cluster
redis-cli INFO memory
redis-cli INFO persistence
redis-cli CONFIG GET maxmemory maxmemory-policy appendonly appendfsync save
redis-cli CLUSTER INFO
redis-cli -p 26379 SENTINEL masters
redis-cli CLIENT LIST
```

Read the output as a story: `redis_mode` distinguishes standalone, Sentinel and Cluster; `role` and connected replicas describe the replication tree; `cluster_enabled` and `cluster_state` describe Cluster health; `loading`, `rdb_last_bgsave_status`, `aof_last_write_status` and `aof_rewrite_in_progress` describe persistence risk.

## Sources

- Redis documentation, "Redis persistence" — https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/ — accessed 2026-12-07.
- Redis documentation, "Redis replication" — https://redis.io/docs/latest/operate/oss_and_stack/management/replication/ — accessed 2026-12-07.
- Redis documentation, "High availability with Redis Sentinel" — https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/ — accessed 2026-12-07.
- Redis documentation, "Redis cluster specification" — https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ — accessed 2026-12-07.
- Redis documentation, "Key eviction" — https://redis.io/docs/latest/develop/reference/eviction/ — accessed 2026-12-07.
- Redis Open Source releases, 8.12.1 published 2026-12-04 — https://github.com/redis/redis/releases — accessed 2026-12-07.
