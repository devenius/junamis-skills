# Invalidation

## When to load this reference

Load when designing what happens after a write, debugging a cache that serves stale data after a successful mutation, or coordinating Redis with framework and CDN layers. Policy selection is in `policies.md`; stampede and outage behavior is in `stampede-and-outage.md`.

## The ordering rule

**Commit the system of record first, then invalidate the cache.**

| Order | Rollback outcome | Crash outcome |
|---|---|---|
| Cache update, then commit | Commit fails, cache holds a value the origin never had | Cache may be ahead of the origin |
| Commit, then cache delete | Cache stale until delete/TTL; origin is correct | Delete can be retried; TTL bounds the window |
| Commit, then cache update | Cache may be overwritten by a racing writer | Cache may be newer or older than the origin |
| Cache and origin in one transaction | Not possible across Redis and a database without a distributed protocol | Must be designed with an outbox or saga |

A delete after commit is the safest default because it removes the value rather than asserting a new one. An update after commit can be overwritten by a slower writer; a delete has the same race but a smaller wrong-value surface.

## Strategies

| Strategy | Operation | Strength | Weakness |
|---|---|---|---|
| Delete exact key | `DEL`/`UNLINK` after commit | Simple, idempotent | A slow reader can repopulate old data |
| Delete related keys | Delete entity, list and count keys | Keeps derived views consistent | Easy to miss a key; use a documented key catalog |
| Versioned key | Increment a generation in the key | No delete race; old values age out | Old keys must expire/clean up; readers must use the new version |
| Tag/index set | A set stores keys for an entity; delete members | Handles many derived keys | Index can drift; deleting the index is also an invalidation |
| TTL only | No explicit invalidation | Simple, bounded staleness | Not suitable for read-your-writes |
| Delayed double delete | Delete, wait, delete again | Closes a known repopulate race | Timing-dependent; justify and bound the wait |

## The delete/repopulate race

```text
Reader A: GET miss
Reader A: origin read -> old value
Writer B: origin commit -> new value
Writer B: DEL key
Reader A: SET key old value          # stale value restored
```

The stale value survives until the next invalidation or TTL. Mitigations:

1. **Versioned key.** The writer increments `gen:{entity}`; readers use `data:{entity}:{gen}`. Reader A writes to the old generation, which is no longer read. Expire old generations.
2. **Delayed double delete.** Writer deletes, waits longer than the maximum read-repopulate window, deletes again. It is a heuristic; a slow reader can still win.
3. **Read-through with a per-key version check.** The reader compares the origin version before writing and skips the write if it changed. This needs an origin version column and an atomic compare in Redis.
4. **Short TTL plus accept.** For tolerant data, let the stale value expire; document the window.

Do not apply delayed double delete by default. It adds latency, a timer and a failure mode; use it only when the race is measured and the TTL is too long to tolerate.

## Transaction and outbox integration

If the cache invalidation must happen reliably after commit, write an outbox row in the same database transaction. A relay then deletes/versions the cache and marks the outbox row done.

| Step | Failure | Recovery |
|---|---|---|
| Commit origin + outbox | Transaction rolls back | Nothing to invalidate |
| Relay reads outbox | Relay crashes | Retry from the outbox |
| Delete/version cache | Redis unavailable | Retry with backoff; TTL backstop |
| Mark outbox done | Crash after delete | Repeat the delete; idempotent |

An outbox is the right tool when "invalidate after commit" must survive a process crash. It is overkill for a cache whose TTL is already acceptable. The outbox design belongs to `backend-business-logic`; this reference only defines the cache step.

## Multi-layer order

For a request path with Redis, a framework cache and a CDN:

1. Commit the origin.
2. Delete or version the Redis entry.
3. Revalidate the framework tag/path.
4. Purge the CDN path or wait for its TTL.

Each step must be independently safe. If step 3 fails, Redis is already correct but the framework may serve stale; if step 4 fails, the CDN may serve stale until its TTL. Record each failure and retry where the API is idempotent.

Do not purge the CDN before the origin commit. Do not assume a framework tag purge deletes a Redis key. Do not assume a Redis delete purges a CDN. The layers have separate keys and separate owners.

## Key catalogs and derived views

An entity usually has more than one cached representation:

- detail: `product:{id}`
- list: `category:{id}:products`
- count: `category:{id}:count`
- search: `search:{queryHash}`

A write to the product must invalidate every representation that contains it. Maintain a key catalog or tag index:

```text
SADD tag:product:42 product:42 category:9:products category:9:count
```

On write, read the set members and delete them, then delete the tag set. The index itself can become stale if a process crashes between the data write and the index update; TTLs and a periodic reconciliation keep it bounded. Do not build an unbounded index that is never pruned.

## Failure handling

| Failure | Action |
|---|---|
| Redis timeout on delete | Retry with a bounded backoff; do not block the user response indefinitely |
| Redis unavailable | Log the invalidation, rely on TTL, and repair when Redis returns |
| Delete returns 0 (key absent) | Treat as success; the key may already be gone |
| Wrong type on delete | Investigate key collision; do not ignore |
| Partial multi-key delete | Retry the remaining keys; use a version bump to make the whole set stale at once |
| Framework tag revalidation fails | Retry or purge the route; CDN TTL is the last resort |
| CDN purge fails | Retry, shorten TTL, or serve with a versioned URL |

Invalidation is part of the write path's contract. If it cannot be made reliable, shorten the TTL and state the staleness bound instead of claiming immediate consistency.

## Deploy invalidation

A deploy can change the serialized shape, the key derivation or the meaning of a field.

- Add a schema version to the key or the value envelope.
- During a rolling deploy, read both old and new shapes or use a new key generation.
- After the old code is gone, expire or delete old keys in scoped batches.
- Do not rely on a cache flush as the deploy strategy unless a cold start is acceptable and the origin is protected.

## Checklist

- [ ] Every writer invalidates after commit.
- [ ] Every derived key is in the key catalog or tag index.
- [ ] The delete/repopulate race is understood; a mitigation is chosen only if needed.
- [ ] TTL is the backstop and is shorter than the product's tolerance.
- [ ] Failed invalidation is logged, retried and visible.
- [ ] Multi-layer order is documented and each layer is independently safe.
- [ ] A value-shape change has a key version or a purge plan.
- [ ] Two-tenant and two-user tests prove no cross-identity stale read.

## Sources

- Redis documentation, "DEL" — https://redis.io/docs/latest/commands/del/ — accessed 2026-12-07.
- Redis documentation, "UNLINK" — https://redis.io/docs/latest/commands/unlink/ — accessed 2026-12-07.
- Redis documentation, "EXPIRE" — https://redis.io/docs/latest/commands/expire/ — accessed 2026-12-07.
- Redis documentation, "SET" — https://redis.io/docs/latest/commands/set/ — accessed 2026-12-07.
- Next.js documentation, "Revalidating" (framework layer) — https://nextjs.org/docs/app/getting-started/revalidating — accessed 2026-12-07.
- Next.js documentation, "Using a CDN with Next.js" — https://nextjs.org/docs/app/guides/cdn-caching — accessed 2026-12-07.
- RFC 9111, HTTP Caching, June 2022 — https://www.rfc-editor.org/rfc/rfc9111.html — accessed 2026-12-07.
