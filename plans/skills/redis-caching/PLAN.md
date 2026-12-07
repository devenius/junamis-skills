---
id: redis-caching
status: planned
kind: capability
category: data-persistence
family: redis
title: "Use Redis for caching, data structures and coordination: cache-aside or read-first, invalidation, stampede protection and consistency"
updated: 2026-12-07
---

# `redis-caching` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Operate Redis as a cache in front of a system of record. This capability owns read/write policy (cache-aside, read-through, write-through, write-behind or refresh-ahead), expiry, invalidation, negative caching, stampede and penetration protection, and the consistency contract the application exposes. It does not own the key/type model (`redis-data-model`), atomic primitives (`redis-atomicity`), server eviction and persistence (`redis-operations`) or access control (`redis-security`).

It must explicitly distinguish a Redis cache from framework and edge caches. Next.js `use cache`, `unstable_cache`, `fetch` caching, route ISR, React `cache`, a CDN and a reverse proxy each have separate storage, keys, TTLs and invalidation APIs. A correct answer identifies which layer holds which data and which invalidation must happen in which order.

## Activation boundary

- Positive: add or review a cache-aside read path for product, profile, permission or configuration data.
- Positive: debug stale data, cache stampede, hot-key overload or a cache that never hits after deploy.
- Positive: choose an invalidation strategy on write, including delete-on-commit, versioned keys or short TTLs.
- Negative: choose the Redis type/key shape for the cached value — that is `redis-data-model`.
- Negative: only Next.js `revalidateTag`, `revalidatePath` or CDN purge is involved — route to the framework/edge skill, not here.
- Negative: Redis is the primary store and the question is durability — that is `redis-operations`/family role selection.

## Topics to author

- **Cache-aside (lazy loading):** application reads cache, falls back to the database, populates with TTL; race windows and what a miss means.
- **Read-through:** cache library or provider loads on miss; where the loader runs and how failures propagate.
- **Write policies:** write-around, write-through, write-behind and delete-on-write; why write-behind needs durable queueing and ordering.
- **Invalidation:** delete after commit versus update in place, transaction/outbox integration, versioned key names, tag/index sets, TTL as the backstop, and multi-layer invalidation order.
- **Read-your-writes:** per-request cache bypass, session stickiness, version tokens and the stale window the product accepts.
- **Stampede:** request coalescing/single-flight, short-lived rebuild locks, stale-while-revalidate, probabilistic early expiration, and serving stale on loader failure.
- **Penetration and negative caching:** caching not-found results briefly, input validation, Bloom filters and the risk of caching transient errors.
- **Hot keys and large values:** local in-process cache, key sharding/read replicas, compression and payload-size limits.
- **Consistency contract:** TTL, invalidation latency, cross-region replication lag, and what clients are allowed to assume.
- **Layer separation:** Redis versus Next.js/framework/CDN caching, double caching, purge ordering and deploy-time cache versioning.
- **Observability:** hit/miss ratio per key class, latency, error rate, evictions, stale-serve count and invalidation failures.

## Likely workflow

1. **Name the source of truth and the freshness budget.** Record which data may be stale, for how long, and which reads require read-your-writes.
2. **Map every cache layer.** For Redis, framework cache, CDN and any in-process cache, record key, TTL, invalidation trigger and owner. Remove layers that do not earn their complexity.
3. **Choose the policy.** Default to cache-aside with a bounded TTL for read-heavy, tolerant data. Use read-through only when the library's failure semantics are understood. Avoid write-behind unless durability and ordering are designed.
4. **Design keys and values.** Get the key scope (tenant, environment, version) and value size from `redis-data-model`; record serialization and schema-version handling.
5. **Design invalidation.** Prefer delete-after-commit or a version bump over in-place updates. Define what happens if invalidation fails, and keep TTL as the final backstop. For multiple layers, define order and idempotency.
6. **Protect the origin.** Add single-flight or a short rebuild lease for expensive keys, negative caching for repeated misses, and a stale-serve policy for loader failure. Bound concurrency so a cold cache cannot take down the database.
7. **Verify.** Test cold start, hit, expiry, write-then-read, concurrent miss (stampede), Redis unavailable, invalidation failure and deploy with a new schema version. Measure query counts at the origin, not just cache hits.
8. **Report.** State the staleness contract, the failure mode chosen (fail-open or fail-closed), evidence and what was not tested.

## Failure modes and safety

- Invalidating or updating the cache before the database transaction commits; a rollback leaves a permanently wrong entry.
- Delete-then-repopulate races where a slow reader writes a stale value after a writer's invalidation. Prefer versioned keys or delayed double-delete with justification.
- Caching errors, empty results or authorization failures for the full TTL.
- Missing tenant or user scope in the key, serving another tenant's data.
- Unbounded TTLs ("cache forever") with no invalidation path, or TTLs so short the cache is decorative.
- Synchronized expiry of many keys causing a periodic origin stampede; add jitter.
- Rebuild locks without expiry or owner tokens; a crashed holder blocks the key indefinitely.
- Fail-closed caching turning a Redis outage into a full outage for data the database could still serve.
- Treating a framework cache and Redis as one layer: purging one, serving stale from the other.
- Deploying a new value schema without a key version, so old and new code misparse each other's entries.
- Caching per-user data at a shared/CDN layer by mistake; this is a privacy incident, not just staleness.

## Evaluation cases

- Activation positive: "Cache the product catalog read path; prices must be correct within 60 seconds of an admin edit" — expects cache-aside, TTL plus explicit invalidation, commit ordering, stampede protection and an origin query-count check.
- Activation positive: "After every deploy the database gets hammered for a minute" — expects cold-cache/stampede analysis, jitter, single-flight or warm-up, and a check that distinguishes Redis from framework caches.
- Activation negative: "Why does our Next.js page still show old content after `revalidateTag`?" — belongs to the Next.js caching skill; Redis should not activate unless a Redis layer is present.
- Activation negative: "Which Redis type should store the cached JSON?" — belongs to `redis-data-model`.
- Compatibility: an older client library without built-in read-through or a managed Redis without Lua — expects discovery and a cache-aside fallback rather than assuming the feature exists.
- Failure/security: a cache key built only from a slug on a multi-tenant site — expects tenant scoping, an incident-level finding and a purge/migration plan.
- Rubric: names the source of truth, freshness contract, every cache layer and invalidation owner, the stampede and outage behavior, and a measurable origin-load or staleness check; distinguishes Redis caching from framework caching.

## Related first-party skills

- `redis` — role and topology context; use when it is unclear whether Redis should cache at all.
- `redis-data-model` — key namespace, value shape and TTL mechanics.
- `redis-operations` — eviction policy, memory pressure and monitoring for the cache.
- `redis-atomicity` — atomic rebuild leases or compare-and-set when a plain delete/populate is insufficient.
- `redis-security` — tenant isolation, ACL key patterns and exposure of cached personal data.
- `database` — source-of-truth queries, transaction commit boundaries and read replicas.
- `backend` — request lifecycle, retries, timeouts, idempotency and degradation.
- `observability` — hit ratio, latency, error and eviction instrumentation.
- `testing` — cache-miss, stampede and outage test design.

Do not load the whole Redis family. A cache review normally needs this capability, `redis-data-model` for keys/TTL and `redis-operations` only if eviction or capacity is in scope.

## External recommendations

None. No external recommendation applies; use official Redis and framework caching documentation. If the cache sits on Supabase/Postgres, `supabase-postgres` remains a database-side optional recommendation from the `prisma`/`drizzle` families, not a Redis caching prescription.

## Reference topics

- `references/policies.md` — cache-aside, read-through, write-through/write-behind, refresh-ahead and selection criteria.
- `references/invalidation.md` — commit ordering, versioned keys, multi-layer purge order and failure handling.
- `references/stampede-and-outage.md` — single-flight, leases, probabilistic early expiry, negative caching and fail-open/closed.
- `references/layer-map.md` — Redis versus Next.js/framework/CDN caches with worked invalidation sequences.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- Redis documentation, <https://redis.io/docs/latest/> — caching patterns, expiration and eviction behavior.
- Redis command reference, <https://redis.io/docs/latest/commands/> — `SET` options, expiry commands and atomic primitives used by the chosen pattern.
- The application framework's caching documentation (for example Next.js caching and revalidation) when layer separation is in scope — verify the current API names and semantics.
- The Redis client library's documentation — serialization, retry, timeout and pipeline behavior.

Verify version, release date and page path at authoring time. Do not claim a source was reviewed without opening it and recording the date.

## Legacy knowledge to preserve

None specific. The v1.2.0 baseline had no Redis skill. Preserve general cache-consistency reasoning from `database`/`backend` where it is portable; do not carry provider configuration or installer content.

## Open questions

- Whether framework-cache comparison belongs in this capability or only in the `redis` family.
- How prescriptive to be about delayed double-delete, which is easy to apply incorrectly.
