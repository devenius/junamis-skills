# Cache policies

## When to load this reference

Load when choosing between cache-aside, read-through, write-through, write-behind, write-around and refresh-ahead, or when tracing a read/write path to find where a stale value can enter. Invalidation ordering is in `invalidation.md`; stampede and outage behavior is in `stampede-and-outage.md`.

## Selection matrix

| Policy | Origin read | Origin write | Consistency | Durability of cache | Choose when |
|---|---|---|---|---|---|
| Cache-aside | On miss | Before delete/version | Eventual, bounded by TTL | Not required | Default for read-heavy, tolerant data |
| Read-through | Cache library on miss | Library-dependent | Eventual | Not required | The library loader is reliable and observable |
| Write-through | Cache hit first | Cache and origin synchronously | Stronger on success | Cache is a copy | Reads must see the write immediately |
| Write-behind | Cache hit first | Cache now, origin later | Eventual with a lag | Requires durable queue/ordering | Very high write throughput, loss is acceptable or designed |
| Write-around | On miss | Origin, then delete cache | Eventual | Not required | Writes are rarer than reads and a cold cache is acceptable |
| Refresh-ahead | Cache hit; background refresh | Same as the underlying policy | Eventual | Not required | Expensive, predictable-hot keys |

Do not choose a policy because it sounds stronger. Write-through still has a partial-failure window between the cache write and the origin commit; write-behind adds a data-loss window that must be designed, not assumed away.

## Cache-aside

The default. The application owns both the read fallback and the invalidation.

```text
read(key):
  value = GET key
  if value is not null: return decode(value)
  value = origin.read()
  SET key encode(value) EX ttl          # no NX: replace a stale value
  return value

write(key, value):
  origin.commit(value)                  # commit first
  DEL key                               # or bump a version embedded in the key
```

Rules:

- Populate without `NX` after a miss. `SET ... NX` can leave an older value in place if another writer populated between the read and the set.
- If the origin returns not-found, use a short negative entry, not the positive TTL.
- If the origin errors, do not cache the error.
- If the delete fails after commit, the TTL is the backstop; log, alert and retry.
- On a read miss, protect the origin with single-flight or a rebuild lease when the key is expensive.

A cache-aside read can race with a write: reader misses, reads the old origin value, writer commits and deletes, reader then writes the old value. Versioned keys or a delayed second delete reduce this window; see `invalidation.md`.

## Read-through

The cache library or provider executes the loader on a miss. The application calls one API and does not write the fallback itself.

Use it when:

- the library exposes a bounded loader timeout and a clear error path;
- loader failures propagate as errors or misses according to a documented contract;
- the library does not stampede on a cold key (or you add single-flight around it);
- you can observe loader latency separately from cache latency.

Do not use read-through when the loader can block indefinitely, when the library caches errors, or when a managed cache's server-side loader has different consistency than the application expects. Read-through changes where the fallback runs, not the underlying consistency.

## Write-through

Write the cache and the origin synchronously, then return success only when both are acceptable.

| Order | Effect of failure |
|---|---|
| Origin first, then cache | Origin committed, cache stale until delete/TTL; retry the cache step |
| Cache first, then origin | Cache contains a value the origin rejected; must invalidate on failure |
| Both in one transaction | Not possible across Redis and a database without a distributed transaction; use an outbox or accept a window |

Write-through is reasonable for small, read-heavy values where a stale read after a successful write is unacceptable and the origin can absorb the extra write latency. It is not a substitute for a transaction. Decide which failure is worse and make the compensation explicit.

## Write-behind

Write the cache immediately and flush to the origin asynchronously. This is the only policy that can acknowledge a write before the system of record has it.

Requirements:

1. A durable queue or change log, not an in-memory list.
2. Ordering per key, or a version/compare-and-set so an older flush cannot overwrite a newer value.
3. Idempotent origin writes keyed by an operation id.
4. A replay path after a crash, and a bound on how long a value may exist only in the cache.
5. A reconciliation job that detects and repairs divergence.

If any requirement is missing, use write-through or cache-aside. A write-behind cache is a primary-store design with a cache in front, and it belongs to the `redis` family's durability discussion, not a casual optimization.

## Write-around and delete-on-write

Write the origin, then delete the cache entry. The next read repopulates it. This avoids writing a value that may never be read, and it is the usual companion to cache-aside.

The failure window is the delete itself. If the delete fails, a stale entry survives until TTL. A version bump embedded in the key avoids the delete entirely: the writer increments a generation, and readers use the new key.

## Refresh-ahead

Refresh a hot key before it expires so readers never see a miss.

```text
read(key):
  value, remaining = GET key, PTTL key
  if value exists and remaining < refresh_threshold:
      enqueue_background_refresh(key)   # single-flight
  return value or wait for refresh
```

Use it for expensive, predictable keys. Guard the refresh with single-flight or a lease; otherwise every reader triggers a refresh at the same threshold. Do not refresh a key whose origin is failing; serve the current value within a documented stale window instead.

## Policy decision points

| Situation | Safe default | Alternative | Decide by |
|---|---|---|---|
| Read-heavy, tolerant data | Cache-aside + TTL | Read-through | Library reliability and loader timeout |
| Read-after-write required | Versioned key or bypass | Write-through | Origin latency and failure compensation |
| Very high write rate | Write-behind with a durable log | Write-through | Acceptable loss and replay design |
| Expensive hot key | Refresh-ahead with single-flight | Short TTL + stale-while-revalidate | Origin capacity and staleness budget |
| Writes rarely read | Write-around | Cache-aside | Read/write ratio |
| Not-found requests | Short negative TTL | Bloom filter | False-positive tolerance |
| Permission or session data | No shared cache; re-check at boundary | Very short TTL with explicit invalidation | Security window |

## Sources

- Redis documentation, "SET" — https://redis.io/docs/latest/commands/set/ — accessed 2026-12-07.
- Redis documentation, "EXPIRE" — https://redis.io/docs/latest/commands/expire/ — accessed 2026-12-07.
- Redis documentation, "GETEX" — https://redis.io/docs/latest/commands/getex/ — accessed 2026-12-07.
- Redis documentation, "Key eviction" — https://redis.io/docs/latest/develop/reference/eviction/ — accessed 2026-12-07.
- Redis documentation, "Redis replication" — https://redis.io/docs/latest/operate/oss_and_stack/management/replication/ — accessed 2026-12-07.
- Next.js documentation, "Caching" (framework layer, for boundary) — https://nextjs.org/docs/app/getting-started/caching — accessed 2026-12-07.
