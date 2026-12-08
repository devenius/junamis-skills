# Operations sources and version notes

## When to load this reference

Load when an operational claim depends on a BullMQ or Redis version, a documented default, a provider limitation or a dated release, or when recording evidence for a topology or deploy decision.

## Verified facts

| Fact | Value checked | Source |
|---|---|---|
| Latest JS release observed | `bullmq` 6.7.13, published 2026-12-06 | npm registry |
| Redis requirement | Redis 6.2 or newer for the default backend | docs.bullmq.io |
| PostgreSQL backend | PostgreSQL 13 or newer in current docs | docs.bullmq.io |
| Eviction policy | `maxmemory-policy noeviction` | docs.bullmq.io |
| Persistence | AOF preferred, about one second per write as a starting point | docs.bullmq.io |
| Worker retry setting | ioredis `maxRetriesPerRequest: null` | docs.bullmq.io |
| Producer fast-fail | `enableOfflineQueue: false`; Redis must be reachable at construction | docs.bullmq.io |
| Internal reconnect | Exponential, about 1 to 20 seconds for internally created ioredis | docs.bullmq.io |
| Cluster requirement | Hash-tagged prefix or queue name | docs.bullmq.io |
| Shutdown | `worker.close()` waits for active jobs in the JS SDK; no built-in timeout | docs.bullmq.io |
| Metrics storage | Per-minute counters in Redis, bounded by `maxDataPoints` | docs.bullmq.io |
| v6 | Legacy repeat APIs and `debounce` removed | docs.bullmq.io |
| Redis AOF loss | About one second with `everysec`, more on fsync/disk failure | redis.io |
| Redis replication | Asynchronous; promotion can lose acknowledged writes | redis.io |
| Sentinel scope | HA for non-sharded data; at least three independent Sentinels | redis.io |
| Cluster slots | 16,384; cross-slot multi-key operations fail | redis.io |
| Kubernetes termination | `terminationGracePeriodSeconds` bounds the pod stop | kubernetes.io |

The check date is when the page was read, not when the behavior shipped. Provider configuration and the installed package win over public docs.

## Version gates

| Version | Operational impact |
|---|---|
| BullMQ pre-2.0 | Separate `QueueScheduler` process required for delayed/stalled recovery |
| BullMQ 2.x–5.x | Scheduler not required; v5 stores legacy repeatable metadata |
| BullMQ 6.x | Legacy repeat APIs removed; deduplication replaces debounce; flow ids become UUIDs |
| Redis 6.2+ | Minimum for the current BullMQ Redis backend |
| Redis 7.x | Multi-part AOF layout; replication features vary by minor |
| PostgreSQL 13+ | Minimum for the PostgreSQL backend in current docs |
| Kubernetes 1.33+ | Verify probe and pod lifecycle fields against the cluster version |

## Discovery commands

```bash
node -p "require('bullmq/package.json').version"
redis-server --version
redis-cli INFO server
redis-cli INFO memory
redis-cli INFO persistence
redis-cli INFO replication
redis-cli INFO stats
redis-cli CONFIG GET maxmemory maxmemory-policy appendonly appendfsync save
```

On a managed service, also record the provider, tier, failover mechanism, backup retention and disabled commands. Do not assume `CONFIG GET` is available.

## Claims to avoid

- "Redis persistence makes BullMQ durable." State AOF/RDB, fsync and the failover loss window.
- "Replication protects acknowledged jobs." Replication is asynchronous.
- "Sentinel gives a consistent queue." It gives failover, not zero loss.
- "Cluster makes one hot queue scale." A queue's keys share a slot; split the queue to scale it.
- "The default eviction policy is fine." Verify `noeviction`.
- "Graceful shutdown has a built-in timeout." The JS SDK waits; the platform deadline is the bound.
- "Metrics are free." They consume Redis memory and must be bounded.
- "The provider supports CONFIG and scripts." Verify before relying on them.

## Sources

- BullMQ documentation, "Going to production" — https://docs.bullmq.io/guide/going-to-production — accessed 2026-12-08.
- BullMQ documentation, "Connections" — https://docs.bullmq.io/guide/connections — accessed 2026-12-08.
- BullMQ documentation, "Graceful shutdown" — https://docs.bullmq.io/guide/workers/graceful-shutdown — accessed 2026-12-08.
- BullMQ documentation, "Metrics" — https://docs.bullmq.io/guide/metrics/ — accessed 2026-12-08.
- BullMQ documentation, "Redis Cluster" pattern — https://docs.bullmq.io/patterns/redis-cluster — accessed 2026-12-08.
- BullMQ documentation, "Migrate from v5 to v6" — https://docs.bullmq.io/guide/migrations/migrate-from-v5-to-v6 — accessed 2026-12-08.
- npm registry, `bullmq` 6.7.13 published 2026-12-06 — https://registry.npmjs.org/bullmq — accessed 2026-12-08.
- Redis documentation, "Redis persistence" — https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/ — accessed 2026-12-08.
- Redis documentation, "Key eviction" — https://redis.io/docs/latest/develop/reference/eviction/ — accessed 2026-12-08.
- Redis documentation, "Redis replication" — https://redis.io/docs/latest/operate/oss_and_stack/management/replication/ — accessed 2026-12-08.
- Redis documentation, "High availability with Redis Sentinel" — https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/ — accessed 2026-12-08.
- Redis documentation, "Redis cluster specification" — https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ — accessed 2026-12-08.
- Kubernetes documentation, "Pod lifecycle" — https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/ — accessed 2026-12-08.
