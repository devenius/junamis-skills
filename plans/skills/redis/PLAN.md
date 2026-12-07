---
id: redis
status: planned
kind: framework
category: data-persistence
family: redis
title: "Use Redis for caching, data structures and coordination"
updated: 2026-12-07
---

# `redis` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Redis is a networked data-structure server with its own durability, memory, eviction, replication and authorization model. This family owns the decision of *what role Redis plays* in a system and routes to the child that owns the technique. It does not own the system of record, the HTTP cache, the client library's full API, or the application's transaction semantics.

The family must keep three layers separate, because they are routinely conflated:

- **Redis cache** — an explicit key/value layer with server-side eviction, TTL and invalidation chosen by the application.
- **Framework or platform cache** — Next.js `use cache`/`unstable_cache`, the `fetch` cache, React `cache`, route-level ISR, CDN or reverse-proxy caching. These have their own keys, revalidation and deployment semantics.
- **System of record** — the database or service whose data Redis may copy. Redis is not authoritative unless the design explicitly accepts that.

Invalidating a framework cache does not invalidate a Redis key, and deleting a Redis key does not purge a CDN. A family answer must name every cache layer in the request path and who owns invalidation for each.

## Activation boundary

- Positive: choose whether Redis should back a cache, session store, rate limiter, queue/stream consumer, leaderboard or distributed lock, and which child plans apply.
- Positive: review an existing Redis deployment for an architectural gap (source-of-truth confusion, missing TTLs, eviction policy, single-node risk).
- Positive: a task mentions Redis but the correct layer might be a framework cache, CDN or database feature; the family should disambiguate before routing.
- Negative: a single key-design question belongs to `redis-data-model`; a cache-aside implementation belongs to `redis-caching`; a Lua script belongs to `redis-atomicity`.
- Negative: a task about Postgres caching, materialized views or Next.js revalidation with no Redis component belongs to `database` or the framework skill.

## Topics to author

- Role selection: cache, session store, rate limiter, ephemeral queue/stream, leaderboard, lock, primary store; the durability and consistency each role demands.
- Topology: standalone, Sentinel, Cluster, managed service; single points of failure and cross-slot constraints.
- Data-loss budget: RDB/AOF settings, async replication, failover and what a promotion can lose.
- Failure behavior: fail-open versus fail-closed, timeouts, retries, circuit breaking and degradation when Redis is unavailable.
- Consistency budget: TTL, stale reads, invalidation ownership, read-your-writes and multi-region lag.
- Layer separation from Next.js/framework/CDN caching, including double-cache and invalidation-order mistakes.
- Client choice and lifecycle: node-redis, ioredis, redis-py, go-redis, Lettuce; pool per process, TLS, timeouts, reconnect behavior.
- Capacity: memory headroom, eviction policy, big/hot keys, connection count and command latency.
- Security: exposure, ACLs, TLS, secret rotation and tenant key isolation.
- Child selection matrix and explicit composition with database, backend, security, observability, reliability and testing.

## Likely workflow

1. **Classify the role.** State what Redis is authoritative for and what it merely copies. If the answer is "nothing is authoritative but Redis", stop and design the source of truth first.
2. **Inventory the layers.** List Redis, framework cache, CDN and database caches in the request path; record key scope, TTL and invalidation trigger for each.
3. **Discover the deployment.** Record server major/minor version, topology (standalone/Sentinel/Cluster/managed), `maxmemory`, `maxmemory-policy`, persistence, replica count, TLS and ACL mode, client library and pool settings.
4. **Set the budgets.** Name acceptable staleness, acceptable data loss on failover, p99 latency and behavior when Redis is down. These decide cache versus store and fail-open versus fail-closed.
5. **Select children.** Use the matrix below; load only the ones the task needs. A read-only cache review normally needs `redis-caching`, `redis-data-model` and `redis-operations`, not `redis-atomicity`.
6. **Change the smallest thing.** Prefer configuration, TTL or key-scope changes before new structures or scripts. Never run `FLUSHALL`, `FLUSHDB`, `KEYS` or a production `CONFIG SET` without explicit approval and a rollback.
7. **Verify.** Exercise hit/miss, invalidation, Redis-down, failover or eviction on a disposable instance or fixture; inspect `INFO`, `SLOWLOG` and client metrics. Report what was not exercised.

### Child selection matrix

| Child | Select when | Do not select when |
|---|---|---|
| `redis-data-model` | Choosing keys, types, TTLs, cardinality or Cluster hash tags. | The structure is fixed and only caching policy is in question. |
| `redis-caching` | Redis fronts a system of record and invalidation/stampede/consistency matter. | Redis is a durable primary store or a coordination primitive. |
| `redis-atomicity` | A multi-command invariant, Lua/Function, pipeline or lock is required. | A single native command already provides atomicity. |
| `redis-operations` | Capacity, eviction, persistence, replication, failover, upgrade or monitoring. | Purely application-level key or cache logic. |
| `redis-security` | Exposure, ACL, TLS, secret management or tenant isolation. | The instance is already private and the task is data modeling. |

## Failure modes and safety

- Treating Redis as durable because persistence is enabled; AOF `everysec` and async replication both have loss windows.
- No `maxmemory` or `noeviction`, causing writes to fail, or an eviction policy that deletes sessions/locks along with cache entries.
- Unbounded key growth, missing TTLs, or TTLs without jitter causing synchronized expiry and stampedes.
- Cache key collisions across tenants, environments or schema versions, returning another tenant's data.
- Cross-slot multi-key commands on Cluster, or scripts that assume all keys share a node.
- Distributed locks without expiry, owner tokens or fencing; a paused client can mutate after its lease expires.
- `KEYS`, `FLUSHALL`, `FLUSHDB`, `CONFIG SET` or `DEBUG` used in production; block or ACL-restrict these.
- Retry storms and reconnect loops when Redis is slow; unbounded client pools exhausting server connections.
- Invalidation before the database commit, or invalidating only one of several cache layers.
- Do not use production credentials or data in tests. Stop and report when version, topology or failover behavior cannot be established.

## Evaluation cases

- Activation positive: "Should product page data be cached in Redis, Next.js `use cache`, or both?" — expects layer separation, ownership of invalidation, and a routing to `redis-caching` only if Redis is actually used.
- Activation positive: "We use Redis for sessions and caching on one node" — expects role separation, data-loss and eviction analysis, and selection of `redis-operations`/`redis-security`.
- Activation negative: "Add a TTL to the `session:{id}` key" — belongs to `redis-data-model`, not the family.
- Activation negative: "Configure Next.js `revalidateTag` for the marketing page" — belongs to the Next.js caching skill; no Redis family activation.
- Compatibility: a project on an older Redis major or a managed service with restricted commands — expects version/topology discovery before recommending Functions, ACL syntax or Cluster behavior.
- Failure/security: a public Redis endpoint with no auth used as a cache — expects a stop, exposure assessment and `redis-security` routing rather than an application-level fix.
- Rubric: names the authoritative store, every cache layer and its invalidation owner, the failure and data-loss budgets, and the exact child plans selected; avoids treating a framework cache and Redis as one system.

## Related first-party skills

- `database` — source of truth, schema, transactions and query behavior that Redis must not silently replace.
- `backend` — request lifecycle, timeouts, retries, idempotency and degradation when Redis is unavailable.
- `security` — secret handling and threat modeling; `security-secrets` owns credential storage and rotation.
- `observability` — metrics, logs and traces for hit ratio, latency, errors and eviction.
- `reliability` — failover, incident response and rollback; this family does not restate incident procedure.
- `testing` — integration and failure-injection strategy for cache and coordination behavior.
- `typescript`/`nodejs` or `python` — only when client API details matter; not required for conceptual routing.

Do not load every child or every cross-domain skill. Family and parent links are advisory, not transitive dependencies.

## External recommendations

`supabase-postgres` is not listed for this family. No external recommendation applies by default; use official Redis documentation and the client library's own docs. If the deployment is a managed service, its provider documentation takes precedence for unsupported commands, persistence and failover.

## Reference topics

- `references/role-and-topology.md` — role selection, durability/consistency budgets, standalone/Sentinel/Cluster decision tables and failure behavior.
- `references/layer-map.md` — Redis versus framework, CDN and database caches, with invalidation-order checklists.
- `references/failure-modes.md` — eviction, data loss, hot keys, cross-slot errors, lock and retry failures with diagnostics.
- `references/sources.md` — primary sources, versions and verification dates.

## Sources and discovery targets

- Redis documentation, <https://redis.io/docs/latest/> — data types, commands, patterns, persistence, eviction, replication, Cluster and ACL pages.
- Redis command reference, <https://redis.io/docs/latest/commands/> — per-command complexity, atomicity and version availability.
- Redis releases, <https://github.com/redis/redis/releases> — version-gated features and behavior changes.
- The selected client library's official documentation (node-redis, ioredis, redis-py, go-redis, Lettuce) — pooling, reconnect and TLS behavior.
- Managed-service documentation when applicable — supported commands, persistence, failover and limits.

Verify the current version, release date and page path at authoring time. Do not cite a source as reviewed until it has been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; the v1.2.0 baseline had no Redis skill. Preserve portable database and backend guidance from `database` and `backend`, but do not import installer, provider or runtime configuration.

## Open questions

- Whether the family should include a short client-library comparison or defer entirely to language skills.
- How much managed-service (ElastiCache, Memorystore, Azure Cache, Upstash) variance belongs in the family versus an operations reference.
