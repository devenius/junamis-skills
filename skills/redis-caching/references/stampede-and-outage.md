# Stampede and outage

## When to load this reference

Load when a cold cache or a popular key overloads the origin, when many keys expire at once, when repeated misses for nonexistent data bypass the cache, or when Redis is unavailable and the application's behavior is undefined. Invalidation ordering is in `invalidation.md`; key/TTL mechanics are in `redis-data-model`.

## Failure shapes

| Shape | Trigger | Symptom |
|---|---|---|
| Stampede / thundering herd | One hot key expires or is deleted; many requests miss together | Origin query spike, rising p99, connection pool saturation |
| Cold start | Deploy, flush or new key version | Sustained origin load until the cache warms |
| Avalanche | Many keys share an expiry, or Redis fails | Broad origin overload, not one key |
| Penetration | Requests for nonexistent or invalid ids | Cache never hits; origin does pointless work |
| Hot key | One key or shard receives disproportionate traffic | One Redis shard or one origin row saturated |
| Redis outage | Timeout, failover, network partition | Timeouts, retries, fail-open flood or fail-closed errors |

## Mitigation matrix

| Technique | Addresses | Cost | Caveat |
|---|---|---|---|
| In-process single-flight | Stampede within one process | Small memory, request wait | Does not coordinate across instances |
| Redis rebuild lease | Stampede across instances | One extra key and round trip | Lease expiry, owner token, holder pause |
| Stale-while-revalidate | Stampede and latency | Serves stale within a bound | Requires a stale window the product accepts |
| Randomized early refresh | Synchronized expiry | Background work | Not a correctness mechanism |
| TTL jitter | Avalanche | Slightly variable freshness | Extends the nominal TTL |
| Negative caching | Penetration | A short-lived tombstone | Can hide newly created data; keep it short |
| Input validation | Penetration | Application work | Does not help valid but absent ids |
| Local cache for hot keys | Hot key read load | Coherence cost | Must be scoped and expire |
| Concurrency cap / circuit breaker | Outage amplification | Some requests fail fast | Needs a user-visible fallback |

## Single-flight

Coalesce concurrent misses for the same key inside one process:

```text
inflight = map[key] -> promise
read(key):
  if hit: return hit
  if inflight[key]: return inflight[key]
  inflight[key] = load_and_populate(key).finally(delete inflight[key])
  return inflight[key]
```

The map must be keyed by the full cache key, including tenant and version. Clear the entry on both success and failure; a leaked promise blocks the key forever. Single-flight reduces duplicate work but does not coordinate multiple application instances.

## Redis rebuild lease

For cross-instance coordination, use a short-lived lease:

```text
token = random()
if SET rebuild:<key> token NX PX lease_ms:
    try:
        value = origin.read()
        SET key value EX ttl_ms
    finally:
        release_if_owner(rebuild:<key>, token)
else:
    wait briefly with jitter, re-read the cache, then fall back
```

Release only if the token still matches:

```lua
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
else
  return 0
end
```

Rules:

- The lease is an optimization, not a correctness lock. A paused holder can lose the lease and still write; versioned keys or compare-and-set are needed if that matters.
- The lease must expire. A crashed holder must not block the key indefinitely.
- Waiters need a bounded wait and a fallback. If the lease holder fails, one waiter should be allowed to retry, with a concurrency cap.
- Do not use the rebuild lease as a distributed lock for business invariants; that belongs to `redis-atomicity`.
- Size `lease_ms` above the expected origin latency but below the user-facing timeout, and measure rather than guessing.

## Stale-while-revalidate

Serve the current value while one request refreshes it in the background. The cache needs a stale marker: either a value envelope with `freshUntil`/`staleUntil`, or a second key. The product must accept the stale window.

```text
entry = decode(GET key)
if entry is fresh: return entry.value
if entry is stale and refresh lease acquired:
    enqueue refresh; return entry.value
if entry is beyond staleUntil: recompute synchronously
```

Do not serve stale past the documented bound, and do not serve stale for authorization decisions unless the policy explicitly allows it.

## Probabilistic early refresh

Instead of refreshing exactly at expiry, recompute with a probability that rises as the TTL approaches zero. The effect is that one early request refreshes the key while the rest continue to hit it.

Use a randomized threshold or a probabilistic formula with a tunable factor, tuned so the expected refresh happens before expiry. This smooths synchronized expiry but does not replace a TTL, a lease or a stale bound. Keep the formula out of authorization or financial correctness paths.

## TTL jitter

```text
ttl = base_ttl + random(0, jitter_window)
```

Apply jitter to large groups of keys with the same lifetime, not to hard business deadlines. Document the maximum effective staleness, which is `base_ttl + jitter_window`. A cache with a 60-second budget can tolerate seconds of jitter; a token with a 60-second validity may not.

## Negative caching

Cache "not found" briefly to stop repeated origin queries:

- Use a distinct value or envelope, not a null that looks like a miss.
- Use a much shorter TTL than positive entries.
- Scope by tenant and input exactly like a positive key.
- Invalidate the negative entry when the entity is created.
- Never cache transient errors, timeouts, authorization failures or rate-limit responses as negative data.

If a Bloom filter is used for penetration, account for false positives: a valid id may be rejected. Keep the filter rebuilt and bounded; it is an optimization, not the source of truth.

## Outage behavior

Choose per key class, and write it down before the incident.

| Key class | Recommended default | Reason |
|---|---|---|
| Public read cache | Fail-open to origin with a concurrency cap and circuit breaker | Origin can serve, but must be protected from the full load |
| Per-user read cache | Fail-open after the same authorization check | A cache miss must not bypass authorization |
| Permission/authorization | Fail-closed or recompute from the source of truth | A stale allow is a security incident |
| Session | Fall back to a durable session store, or deny protected access | A miss must not become an anonymous session |
| Rate limiter | Conservative local fallback or reject | Both choices are product/abuse trade-offs |
| Rebuild lease | Recompute with bounded concurrency | Availability over duplicate work |

A cache outage must not become an origin outage. When Redis is down:

1. Fail fast with a short timeout; do not queue requests behind a dead connection.
2. Cap retries and add jitter; a reconnect storm is worse than the original failure.
3. Limit concurrent origin reads with a semaphore or bulkhead.
4. Open the circuit on repeated failures and probe with a small trickle.
5. Return the documented degraded response, not an unhandled 500.

## Verification scenarios

| Scenario | Expected evidence |
|---|---|
| Cold key with N concurrent readers | Origin query count is 1 (single-flight) or bounded by the lease policy |
| Popular key expires | No synchronized origin spike; stale/refresh behavior matches the contract |
| Many keys expire together | Jitter spreads the load; origin concurrency stays under the cap |
| Nonexistent id repeated | One origin read, then a short negative hit |
| Redis stopped | Fail-open/closed behavior matches the table; origin stays within capacity |
| Redis slow (added latency) | Timeout fires, circuit opens, no unbounded retry growth |
| Lease holder crashes | Lease expires and another reader refreshes within the bound |
| Deploy with a new key version | Cold start is bounded; old keys do not serve new code |

Record actual query counts and latencies from the origin and client, not only Redis hit/miss counters. A cache can report a high hit ratio while one key class stampedes.

## Sources

- Redis documentation, "SET" (`NX`, `PX`, `EX`) — https://redis.io/docs/latest/commands/set/ — accessed 2026-12-07.
- Redis documentation, "EXPIRE" — https://redis.io/docs/latest/commands/expire/ — accessed 2026-12-07.
- Redis documentation, "Key eviction" — https://redis.io/docs/latest/develop/reference/eviction/ — accessed 2026-12-07.
- Redis documentation, "Redis replication" — https://redis.io/docs/latest/operate/oss_and_stack/management/replication/ — accessed 2026-12-07.
- Next.js documentation, "Caching" (framework cache boundary) — https://nextjs.org/docs/app/getting-started/caching — accessed 2026-12-07.
- Google SRE Book, "Handling Overload" — https://sre.google/sre-book/handling-overload/ — accessed 2026-12-07.
