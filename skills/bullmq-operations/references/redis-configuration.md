# Redis configuration for BullMQ

## When to load this reference

Load when setting eviction, persistence, memory headroom or key prefixes for a BullMQ deployment, or when jobs vanish under memory pressure or after a restart. Load it before changing a shared Redis policy.

## Non-negotiables

| Setting | Value | Why |
|---|---|---|
| `maxmemory-policy` | `noeviction` | Any eviction policy can delete jobs, locks or delayed state |
| Persistence | AOF preferred; RDB at minimum | A restart without persistence loses queued work |
| `maxmemory` | Below available memory with headroom | Fork/COW and buffers need room |
| Prefix | Explicit and environment-scoped | Prevents collisions and cross-environment consumption |
| Cluster placement | Hash tag in prefix or queue name | BullMQ spans keys |

BullMQ's production guidance is explicit: enable persistence (preferably AOF), use `noeviction`, reconnect automatically, log errors, alert on failures and backlog, shut down gracefully, remove finished jobs, keep sensitive data out of payloads and prevent unhandled exceptions from killing workers.

## Eviction

`noeviction` rejects allocating writes when memory is full but still serves reads and deletes. That is the correct failure mode for a queue: producers and workers see an error instead of silently losing jobs.

- `allkeys-*` can evict any key, including active locks.
- `volatile-*` only evicts keys with a TTL; BullMQ keys generally do not rely on TTL eviction, so the policy is not a safe queue policy.
- A cache and a queue on the same instance will eventually conflict. Separate them by instance, database or at least by policy and capacity.
- Eviction is data loss for a queue. Alert on `evicted_keys` increasing.

## Persistence

| Mode | Loss window | Cost |
|---|---|---|
| None | Everything since start | Never acceptable for durable work |
| RDB | Since the last successful snapshot | Fork/COW spike; compact file |
| AOF `everysec` | About the last second, more on fsync failure or disk stall | Replay and rewrite I/O |
| AOF `always` | At most the in-flight write, subject to disk | Higher fsync latency |
| AOF `no` | OS-dependent, often tens of seconds | Weak durability |

The documented BullMQ recommendation is AOF, usually with about one second per write being enough, subject to benchmarking. The exact loss window is a Redis property, not a BullMQ guarantee.

Verify:

```bash
redis-cli CONFIG GET appendonly appendfsync save maxmemory maxmemory-policy
redis-cli INFO persistence
redis-cli INFO memory
redis-cli INFO stats
```

Record `rdb_last_bgsave_status`, `aof_last_write_status`, `aof_last_bgrewrite_status`, `evicted_keys` and free disk. A green config is not a restore drill.

## Memory shape

Queue memory is driven by:

- payload size times queued and retained jobs;
- delayed and scheduled jobs waiting for promotion;
- completed and failed sets without removal policy;
- locks and job metadata;
- Redis overhead and fragmentation.

Set `removeOnComplete` and `removeOnFail` to a count or age that matches triage needs. A failed job kept forever is both memory and a compliance question. Measure with `INFO memory` and sampled `MEMORY USAGE` on queue keys; do not run `KEYS` on production.

## Prefixes

`prefix` namespaces every queue key. It must match across producers, workers, events, dashboards and cleanup tooling.

| Situation | Prefix |
|---|---|
| One app, one environment | `myapp` or `myapp-prod` |
| Shared Redis, multiple environments | `myapp-prod`, `myapp-staging` |
| Multiple apps | `billing-prod`, `search-prod` |
| Redis Cluster | `{billing-prod}` or queue name `{billing}` |

Changing a prefix does not migrate data. It creates an empty queue and leaves the old keys orphaned. Audit every producer and worker before changing it, and plan cleanup of the old prefix separately.

## Cluster and scripts

BullMQ uses Lua scripts that touch multiple keys. On Cluster those keys must share a hash slot. Use one hash tag per queue and distinct tags per queue. Do not use `{}` with an empty tag.

Managed services may disable scripts, `CONFIG`, `INFO` fields or persistence controls. Verify the provider contract; do not assume self-hosted behavior.

## Change safety

- Do not change `maxmemory-policy` on a shared instance without the owner and a rollback.
- Do not disable persistence to improve latency on a queue that carries durable work.
- Do not flush a database to "reset" a queue; use scoped `clean` or `obliterate` with approval.
- Do not raise `maxmemory` as the only response to growth; find the retention or payload cause.
- Record the before/after values and the verification command.

## Checklist

- [ ] `maxmemory-policy` is `noeviction`.
- [ ] AOF or a documented RDB policy is enabled and verified.
- [ ] Memory headroom covers fork, buffers and growth.
- [ ] Removal policy bounds completed and failed sets.
- [ ] Prefix is explicit and environment-scoped.
- [ ] Cluster prefixes are hash-tagged.
- [ ] Eviction and persistence failures alert.
- [ ] A restore drill has been run or is marked unverified.

## Sources

- BullMQ documentation, "Going to production" — https://docs.bullmq.io/guide/going-to-production — accessed 2026-12-08.
- BullMQ documentation, "Auto-removal of jobs" — https://docs.bullmq.io/guide/queues/auto-removal-of-jobs — accessed 2026-12-08.
- BullMQ documentation, "Redis Cluster" pattern — https://docs.bullmq.io/patterns/redis-cluster — accessed 2026-12-08.
- Redis documentation, "Redis persistence" — https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/ — accessed 2026-12-08.
- Redis documentation, "Key eviction" — https://redis.io/docs/latest/develop/reference/eviction/ — accessed 2026-12-08.
- Redis documentation, "Memory optimization" — https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/memory-optimization/ — accessed 2026-12-08.
