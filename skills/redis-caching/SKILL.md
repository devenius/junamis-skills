---
name: redis-caching
description: "Operate Redis as a cache in front of a system of record: choose cache-aside, read-through, write-through, write-behind or refresh-ahead; order invalidation after commit; protect the origin from stampedes and Redis outages; and coordinate Redis with framework, CDN and in-process caches. Use when data is stale, a cold cache overloads the database, a cache never hits, or the cache failure mode is undefined."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: redis
  category: data-persistence
  kind: capability
---

# Redis caching

## Purpose and activation

Own the Redis cache layer: read and write policy, key scope, expiry, invalidation ordering, stampede protection, negative caching, and behavior when Redis is slow or unavailable. The deliverable is a written freshness contract, an invalidation path for every writer, a bounded origin-protection strategy and a tested outage behavior.

This skill owns the **Redis layer**. Client/HTTP cache policy belongs to `frontend-data-fetching`; Next.js `use cache`, tags and ISR belong to `nextjs-caching`. A correct answer names each layer and its owner rather than treating them as one cache.

Activate this skill when:

- adding or reviewing a cache-aside read path for product, profile, permission or configuration data;
- debugging stale data, a cache stampede, hot-key overload or a cache that never hits after deploy;
- choosing an invalidation strategy on write, including delete-on-commit, versioned keys or short TTLs;
- deciding fail-open versus fail-closed when Redis is unavailable;
- a Redis cache must coexist with a framework cache, CDN or in-process cache.

## When not to use

| Concern | Use instead |
|---|---|
| Choosing the Redis type, key shape, encoding or TTL mechanics | `redis-data-model` |
| A multi-command invariant, Lua/Function, pipeline or lock | `redis-atomicity` |
| Eviction policy, memory pressure, persistence or failover depth | `redis-operations` |
| Tenant isolation, ACLs, TLS or exposure of cached personal data | `redis-security` |
| Whether Redis should cache at all, or be a primary store | `redis` |
| HTTP caching, client cache keys, retries or request cancellation | `frontend-data-fetching` |
| Next.js `use cache`, `cacheTag`, `revalidateTag`, ISR or a cache handler | `nextjs-caching` |
| Database query design, transaction boundaries or read replicas | `database`, `backend-data-access` |

If Redis is the primary store and the question is durability, stop; this is not a caching problem. If only a CDN or framework cache is stale, route to that layer.

## Project discovery

| Area | Evidence |
|---|---|
| Source of truth | Which database or service owns each cached value; commit boundary and read path |
| Freshness contract | Maximum staleness per data class; reads that require read-your-writes; what "correct within N seconds" means |
| Cache layers | Redis, in-process, framework, CDN and browser; key, TTL, audience and invalidation owner for each |
| Key classes | Tenant/user scope, cardinality, value size, serialization and schema version |
| Write paths | Every mutation that changes a cached value; transaction, outbox or event availability |
| Traffic | Read/write ratio, peak requests per second, hot keys, origin capacity and p99 latency |
| Failure behavior | Timeouts, retries, pool size, circuit breaker, fallback and what users see when Redis is down |
| Version | Redis version and client library; available commands and observability hooks |
| Acceptance | Measured origin query count, hit ratio, staleness bound and recovery behavior |

Do not accept "the cache is fast" as a requirement. Name the value that may be stale, for how long, and which user action must see its own write.

## Workflow

1. **Name the source of truth and freshness budget.** Record which data may be stale, for how long, and which reads require read-your-writes. Define the stale window the product accepts.
2. **Map every cache layer.** For Redis, framework cache, CDN and in-process cache, record key, TTL, invalidation trigger and owner. Remove layers that do not earn their complexity.
3. **Choose the policy.** Default to cache-aside with a bounded TTL for read-heavy, tolerant data. Use read-through only when the library's failure semantics are understood. Avoid write-behind unless durability and ordering are designed.
4. **Design keys and values.** Take tenant, environment, version and value size from `redis-data-model`. Record serialization and schema-version handling.
5. **Design invalidation.** Prefer delete-after-commit or a version bump over in-place updates. Define what happens if invalidation fails, and keep TTL as the final backstop.
6. **Protect the origin.** Add single-flight or a short rebuild lease for expensive keys, negative caching for repeated misses, and a stale-serve policy for loader failure. Bound concurrency so a cold cache cannot take down the database.
7. **Decide outage behavior.** Choose fail-open or fail-closed per key class; specify timeout, retry cap, circuit breaker and the user-visible result.
8. **Verify.** Test cold start, hit, expiry, write-then-read, concurrent miss, Redis unavailable, invalidation failure and deploy with a new value schema. Measure query counts at the origin, not only cache hits.
9. **Report.** State the staleness contract, the failure mode chosen, evidence, and what was not tested.

## Read and write policies

| Policy | Read path | Write path | Use when | Main risk |
|---|---|---|---|---|
| Cache-aside (lazy loading) | Read cache; on miss read origin, populate, return | Write origin, then delete/version cache | Default for read-heavy, tolerant data | Miss storm; delete race |
| Read-through | Cache library loads on miss | Depends on the library; often write-around | The library has a safe loader and timeout | Loader failure looks like a cache failure |
| Write-through | Read cache | Write cache and origin synchronously | Reads must see the new value immediately | Write latency and partial failure |
| Write-behind | Read cache | Write cache, flush to origin asynchronously | Very high write throughput with durable ordering | Data loss and reordering |
| Write-around | Read cache | Write origin, delete cache | Writes are less frequent than reads | Cold cache after write |
| Refresh-ahead | Serve current value; refresh before expiry | Background refresh | Expensive, predictable-hot keys | Refresh stampede if not coordinated |

Cache-aside is the safe default. For a write:

1. Commit the origin transaction.
2. Delete or version the Redis entry.
3. Let the next read repopulate it.
4. Keep a TTL as the backstop.

Do not update the cache before commit. If commit succeeds and invalidation fails, the TTL bounds the damage; record and retry the invalidation. If the product cannot tolerate even that window, use a versioned key or an outbox that invalidates after commit.

## Invalidation rules

| Strategy | How | Use when | Watch |
|---|---|---|---|
| Delete after commit | `DEL`/`UNLINK` the exact key after the transaction commits | Default for cache-aside | A slow reader can repopulate stale data |
| Update in place | Write the new value after commit | The new value is cheap and complete | A racing writer can overwrite a newer value |
| Versioned key | Include a version/generation in the key; bump it on write | Strong read-your-writes without deletes | Old versions must expire or be cleaned |
| Tag/index set | A set maps a tag to keys; delete members on write | Many keys per entity | The index itself can drift and grow |
| TTL only | No explicit invalidation | Data tolerates the full TTL | Staleness equals the TTL |
| Delayed double delete | Delete, wait, delete again | A known read-repopulation race | Easy to apply incorrectly; justify it |

Multi-layer order: commit origin → invalidate Redis → revalidate framework tag/path → purge CDN. Each layer must be independently safe, because a later step can fail. Never purge the CDN before the origin commit, and never assume a framework tag purge deletes a Redis key.

## Stampede, penetration and outage

**Stampede (thundering herd).** Many requests miss the same key and all hit the origin. Mitigate with request coalescing/single-flight in the process, a short Redis rebuild lease, stale-while-revalidate, or probabilistic early expiration. A rebuild lease needs an expiry and an owner token; a crashed holder must not block the key forever. Fencing and lock correctness belong to `redis-atomicity`.

**Penetration.** Repeated requests for nonexistent keys bypass the cache. Validate input, cache not-found results briefly, or use a Bloom filter where appropriate. Never cache transient errors, authorization failures or empty results for the full positive TTL.

**Avalanche.** Many keys expire together or Redis fails, so the origin receives the full load. Add TTL jitter, bound origin concurrency and use a circuit breaker. A cache outage must not become a database outage.

| Situation | Fail-open | Fail-closed |
|---|---|---|
| Public read cache | Serve from origin with a concurrency cap | Only if the origin cannot absorb the load |
| Per-user data | Serve from origin after the same authorization check | Never serve another identity's cached value |
| Authorization/permission cache | Recompute from the source of truth | Do not fail open to a cached allow |
| Session store | Fall back to a durable session store | Deny protected access if no fallback exists |
| Rate limiter | Allow with a conservative local limit | Reject when abuse cost exceeds availability cost |
| Rebuild lease | Recompute without the lease, with a concurrency cap | Reject if duplicate origin work is unacceptable |

## Correctness, security, performance and operability

**Correctness.** One key, one audience, one freshness contract. A cache miss must recompute the same value as a hit. A write must not leave a related key silently stale. Read-your-writes needs a version, a bypass or a primary read, not hope.

**Security.** Cache keys are an authorization boundary. Include tenant and user scope wherever the value differs; never cache a permission decision longer than the permission can change. Do not cache secrets, tokens or unnecessary personal data. A shared CDN or Redis entry containing per-user data is a privacy incident, not just staleness.

**Performance.** A cache only helps at a useful hit rate. High-cardinality keys, very short TTLs and per-user entries often add cost without benefit. Measure hit ratio, origin query count and p99 latency. Bound value size and concurrency; a single hot key or large payload can dominate the cache.

**Operability.** Monitor hit/miss by key class, evictions, Redis latency and errors, origin load, invalidation failures and stale-serve count. A cache behavior change is part of the deploy contract: a new value shape needs a key version or a purge. Version-dependent advice: client read-through support, Lua availability and framework APIs vary; confirm before prescribing.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Invalidate before commit | Rollback leaves a permanently wrong entry | Invalidate after commit; use an outbox if needed |
| Delete/repopulate race | A slow reader writes stale data after invalidation | Versioned key, delayed double-delete with justification, or read-your-writes bypass |
| Caching errors | A transient failure is served for the full TTL | Cache only confirmed values; use a short negative TTL for not-found |
| Missing tenant scope | One tenant sees another's data | Stop, purge the shared key, add scope, test two tenants |
| Unbounded TTL | "Cache forever" with no invalidation | Add a freshness bound and an invalidation path |
| Decorative TTL | TTL so short the cache rarely hits | Measure origin load; lengthen or remove the cache |
| Synchronized expiry | Periodic origin spike | Add jitter and single-flight rebuild |
| Rebuild lease stuck | One key never refreshes | Lease expiry, owner token, bounded wait |
| Fail-closed cache outage | Redis down becomes site down | Fail open to origin with a concurrency cap; re-check authorization |
| Double cache | Purging one layer leaves the other stale | Name every layer and its invalidation owner |
| Schema drift | New code misreads old values | Version keys or purge on deploy |

Recovery: stop the origin overload first, preserve hit/miss and error evidence, then fix the ordering or key scope. Do not flush the whole cache to fix one key; scope the deletion and verify the invalidation path.

## Verification and completion criteria

```bash
redis-cli INFO stats
redis-cli INFO memory
redis-cli TTL <key>
redis-cli GET <key>
redis-cli SLOWLOG GET 10
```

- **Cold and warm:** a cold read populates the key; a second read hits it; the origin query count is measured, not inferred.
- **Expiry:** after the TTL (with jitter), the next read repopulates and the value is correct.
- **Write-then-read:** the writer sees its own write; another reader sees the documented staleness bound.
- **Stampede:** N concurrent misses produce a bounded number of origin queries, or a documented single-flight/lease behavior.
- **Outage:** with Redis stopped or timed out, the chosen fail-open/closed behavior occurs, origin concurrency stays bounded, and the user-visible result matches the contract.
- **Invalidation failure:** a failed delete is logged and retried; TTL still bounds staleness.
- **Deploy:** a new value shape does not let new code parse an old entry.
- **Evidence:** record commands, versions, query counts and anything not exercised. Never claim an unrun check passed.

Complete when the source of truth and freshness contract are written, every cache layer has an owner and invalidation path, the origin is protected from cold-start and outage load, and the failure behavior is tested.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `redis` | The role, topology or durability budget is unsettled | Family routing |
| `redis-data-model` | The key namespace, value shape or TTL mechanics are being designed | Structure, not cache policy |
| `redis-atomicity` | A rebuild lease, compare-and-set or multi-key invariant needs atomicity | Atomic primitives |
| `redis-operations` | Eviction, memory pressure or failover behavior dominates | Server operation |
| `redis-security` | Tenant isolation, ACL key patterns or cached personal data is at risk | Access control |
| `database` / `backend-data-access` | The origin query, transaction commit or replica-read rule is the issue | Source-of-truth access |
| `backend` / `backend-resilience` | Timeouts, retries, idempotency or circuit breaking must be designed | Application failure policy |
| `frontend-data-fetching` | Browser/HTTP cache keys, client invalidation, retries or request races are the issue | Client cache policy |
| `nextjs-caching` | `use cache`, `cacheTag`, `revalidateTag`, ISR, CDN or cache handlers are the issue | Framework cache policy |
| `authentication-sessions` | The cached value is a session or authorization decision | Session policy |
| `performance` | A measured latency or hit-ratio budget is the missing input | Measurement method |

Do not load the whole Redis family. A cache review normally needs this skill, `redis-data-model` for keys/TTL, and `redis-operations` only if eviction or capacity is in scope.

## External recommendations

None. No external skill is required or bundled. Official Redis documentation, the selected client library and the framework's own caching documentation are authoritative. If the cache sits on Supabase/Postgres, `supabase-postgres` is a database-side optional recommendation from the ORM families, not a Redis caching prescription. First-party fallback: this skill and its references.

## Sources

- Redis documentation, "Key eviction" — https://redis.io/docs/latest/develop/reference/eviction/ — accessed 2026-12-07.
- Redis documentation, "EXPIRE" — https://redis.io/docs/latest/commands/expire/ — accessed 2026-12-07.
- Redis documentation, "SET" — https://redis.io/docs/latest/commands/set/ — accessed 2026-12-07.
- Redis documentation, "Redis replication" — https://redis.io/docs/latest/operate/oss_and_stack/management/replication/ — accessed 2026-12-07.
- Next.js documentation, "Caching" — https://nextjs.org/docs/app/getting-started/caching — accessed 2026-12-07.
- Next.js documentation, "Revalidating" — https://nextjs.org/docs/app/getting-started/revalidating — accessed 2026-12-07.
- MDN, "HTTP caching" — https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching — accessed 2026-12-07.
- Redis Open Source 8.12.1 release, 2026-12-04 — https://github.com/redis/redis/releases — accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Policies](references/policies.md) | Choosing cache-aside, read-through, write-through, write-behind or refresh-ahead and tracing a read/write path |
| [Invalidation](references/invalidation.md) | Ordering invalidation after commit, choosing delete/version/tag strategies, and coordinating layers |
| [Stampede and outage](references/stampede-and-outage.md) | Designing single-flight, leases, negative caching, jitter, fail-open/closed and circuit breaking |
| [Layer map](references/layer-map.md) | Comparing Redis with framework, CDN and in-process caches and writing worked purge sequences |
| [Sources](references/sources.md) | Checking command, expiry, eviction, client and framework claims against dated sources |
