# Cache layer map

## When to load this reference

Load when a request path contains more than one cache or when someone says "we invalidated the cache" without naming which one. This reference assigns storage, key scope, lifetime and invalidation ownership per layer. It does not choose cache-aside versus write-through; that belongs to `redis-caching`, and framework APIs belong to `nextjs-caching` or `frontend-data-fetching`.

## The three layers people conflate

| Layer | Owns | Does not own |
|---|---|---|
| Redis cache | An explicit key/value copy with server-side TTL, eviction and application-chosen invalidation | HTTP revalidation, framework tags or the source of truth |
| Framework/platform cache | `use cache`, `unstable_cache`, `fetch` cache, route ISR, React `cache`, CDN or reverse-proxy entries with their own keys and revalidation APIs | Redis keys or database transactions |
| System of record | The authoritative row, document or service response | Any cache copy |

Invalidating a framework tag does not delete a Redis key. Deleting a Redis key does not purge a CDN. A database commit does not invalidate either cache by itself.

## Inventory table

Fill one row per layer in the actual request path. Remove rows that do not exist in the deployment; do not list a layer because a framework supports it.

| Layer | Stores | Key inputs | Scope | Lifetime | Invalidated by |
|---|---|---|---|---|---|
| Browser memory/state | Parsed response or normalized entity | Route, query, identity, store key | One tab/session | Until eviction, reload or sign-out | Client mutation, refetch, reload |
| Browser HTTP cache | Response bytes | URL, method, `Vary` dimensions | One browser | `Cache-Control`, validators | Expiry, revalidation, hard reload |
| CDN / reverse proxy | HTML, JSON, assets, RSC payloads | URL, query, `Vary`, variant headers | Shared edge/pop | `s-maxage`, stale directives, purge | CDN purge, expiry, deploy |
| Framework data cache | Serialized function or component output | Function identity, arguments, closure, build/deploy | Process or shared handler | Framework profile or tag TTL | Framework tag/path API, deploy |
| In-process cache | Objects, computed values, negative results | Process-local key | One process | Explicit TTL/size | Process restart, local invalidation |
| Redis | Serialized value or native structure | Namespace, tenant, entity, version, optional hash tag | Shared across app instances | TTL and eviction | Application delete/version bump, expiry, eviction |
| Database cache | Buffer pool, plan cache, materialized view | Engine-managed | Database | Engine policy or refresh | Engine, `REFRESH`, write activity |

If a row has no owner, it has no invalidation policy. That is a finding.

## Ownership rules

1. **One writer owns each invalidation.** The service that commits the change is responsible for every downstream copy it can reach. A reader must not be the only invalidator.
2. **Commit first, then invalidate.** A cache updated before the transaction commits can survive a rollback as a permanently wrong value.
3. **Every layer is independently correct.** Redis must be correct if the CDN is purged; the CDN must be correct if Redis is cold. Do not make one cache's correctness depend on another's purge succeeding.
4. **TTL is the backstop, not the primary policy.** A bounded TTL limits the damage of a missed invalidation; it does not replace one.
5. **Deploy identity is part of the key or the purge.** A response-shape change with an unchanged cache key lets new code read an old payload.
6. **Tenant and user scope are explicit at every shared layer.** A shared CDN or Redis entry that contains per-user data is a disclosure, not a staleness bug.

## Ownership matrix

| Change | Redis | Framework cache | CDN | Browser |
|---|---|---|---|---|
| Price edited by admin | Delete or version the price key after commit | Revalidate the product tag/path | Purge product HTML/JSON variants | Revalidate on next navigation |
| User changes their profile | Delete that user's key | Revalidate the private route or skip shared cache | Do not cache private content | Update local state or refetch |
| Tenant is renamed | Delete tenant-scoped keys | Revalidate tenant tags | Purge tenant paths if public | Refetch on next view |
| Deploy changes a DTO | New key version or full flush by namespace | Deploy-scoped entries or tag bump | Purge changed routes/assets | New document or revalidation |
| Permission revoked | Delete the permission/session key | Do not serve a cached authorization decision | Never cache it publicly | Re-check at the server boundary |

## Worked sequences

**Product price edit.** Commit the database transaction. Delete the Redis product key (or increment a version embedded in the key). Revalidate the framework tag that covers the product. Purge the CDN path if the page is publicly cached. The next read repopulates each layer. If the CDN purge fails, the TTL still bounds the stale price; record the purge failure and retry it.

**Per-tenant purge.** Identify every key class for the tenant: `t:{tenant}:product:*`, the tenant's framework tags, and any CDN path prefix. Invalidate Redis first, then revalidate the framework tag, then purge the CDN. Each layer must still be independently safe, because a later step can fail. Never purge the CDN before the origin commit.

**Deploy with a new value shape.** Add a schema version to the Redis key and the framework key inputs, or invalidate the whole namespace. Deploy code that can read both shapes only if a rolling deploy requires it; otherwise switch atomically and accept a cold cache. Never let new code parse an old serialized value silently.

## Anti-patterns

| Pattern | Why it fails | Replacement |
|---|---|---|
| "We cleared the cache" after changing one layer | Other layers still serve the old value | Name every layer and its purge API |
| Redis in front of an already-correct CDN response | Two keys, two TTLs, no added benefit | Keep one layer unless it serves a different audience or latency budget |
| Framework cache in front of per-user Redis data | The framework key may omit identity | Make the framework entry private or remove it |
| CDN purge as the only invalidation | Purge can fail, be regional or lag | Redis/framework invalidation plus TTL backstop |
| Cache key without deploy/schema version | New code misreads old payloads | Version the key or purge on deploy |
| Invalidation before commit | Rollback leaves a wrong entry | Invalidate after commit, or use an outbox |
| Purge one region | Other regions keep serving stale data | Region-aware purge or short TTL with documented lag |

## Discovery checklist

```bash
# Redis inventory: key classes, TTLs, memory, evictions
redis-cli --scan --pattern 't:*' --count 100
redis-cli INFO keyspace
redis-cli INFO stats
redis-cli TTL <sample-key>
redis-cli MEMORY USAGE <sample-key>

# HTTP layer evidence
curl -sI https://<host>/<path> | grep -iE 'cache-control|age|vary|etag|x-cache|cf-cache'
```

Then inspect the framework configuration and the mutation paths. A cache is only understood when you can name its key, audience, lifetime and invalidation trigger. If a layer cannot be named, it cannot be owned.

## Sources

- Redis documentation, "Key eviction" — https://redis.io/docs/latest/develop/reference/eviction/ — accessed 2026-12-07.
- Redis documentation, "EXPIRE" — https://redis.io/docs/latest/commands/expire/ — accessed 2026-12-07.
- Next.js documentation, "Caching" — https://nextjs.org/docs/app/getting-started/caching — accessed 2026-12-07.
- Next.js documentation, "Using a CDN with Next.js" — https://nextjs.org/docs/app/guides/cdn-caching — accessed 2026-12-07.
- MDN, "HTTP caching" — https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching — accessed 2026-12-07.
- RFC 9111, HTTP Caching, June 2022 — https://www.rfc-editor.org/rfc/rfc9111.html — accessed 2026-12-07.
