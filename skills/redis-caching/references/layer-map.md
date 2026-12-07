# Cache layer map for Redis caching

## When to load this reference

Load when a Redis cache sits beside a framework cache, CDN or in-process cache and the invalidation sequence is unclear, or when a purge appears to work but users still see stale data. The architectural layer inventory is in the `redis` family's `layer-map.md`; this reference focuses on worked Redis-side sequences and boundaries.

## Layer comparison

| Layer | Stores | Key inputs | Audience | Invalidated by | Owned here? |
|---|---|---|---|---|---|
| Browser HTTP cache | Response bytes | URL, method, `Vary` | One browser | `Cache-Control`, validators, reload | No; `frontend-data-fetching` |
| Client memory cache | Parsed data | Library key, identity | One session | Library invalidation, refetch, sign-out | No; `frontend-data-fetching` |
| CDN / reverse proxy | HTML, JSON, RSC payloads | URL, query, `Vary`, variant | Shared edge | `s-maxage`, CDN purge, deploy | No; deployment/CDN layer |
| Framework data cache | Function/component output | Function identity, args, closure, build | Process or shared handler | `revalidateTag`, `revalidatePath`, `updateTag`, deploy | No; `nextjs-caching` |
| In-process cache | Objects/computed values | Process-local key | One process | TTL, local invalidation, restart | Partly; coherence is application-owned |
| Redis | Serialized value or Redis structure | Namespace, tenant, entity, version | All app instances | `DEL`/`UNLINK`, version bump, TTL, eviction | Yes |
| Database | Authoritative rows and engine caches | Engine-managed | All readers | Transaction, engine policy | No; `database` |

Redis owns only its row. A framework tag purge does not delete a Redis key, and a Redis delete does not purge a CDN.

## Worked sequence: public product price edit

Requirements: the admin sees the new price immediately; other users see it within 60 seconds.

1. **Commit** the price change in the database.
2. **Redis:** delete or version `product:{id}:price` and any list/count key that embeds the price. If versioning, increment `product:{id}:gen`; readers use the new generation.
3. **Framework:** revalidate the product tag or path using the installed Next.js API (for example `revalidateTag` with the profile required by that major), after verifying tag registration. This is `nextjs-caching`'s API, not Redis's.
4. **CDN:** purge the product HTML/JSON and the RSC variant if the route is edge-cached. A framework revalidation does not purge the CDN.
5. **Browser:** the next navigation revalidates; do not promise immediate freshness in an already-open tab unless the client also refetches.

Failure branches:

- Redis delete fails: log, retry, rely on the 60-second TTL.
- Framework revalidation fails: Redis is correct but the framework may serve stale; retry or shorten the tag lifetime.
- CDN purge fails: the edge may serve stale until `s-maxage`; record the purge failure.
- Database commit fails: no cache action; do not invalidate before commit.

## Worked sequence: private profile update

Requirements: the owner sees the new profile immediately; no other user may see it.

1. **Commit** the profile change.
2. **Redis:** delete `user:{id}:profile` or bump its version. Include tenant/user scope in the key.
3. **Framework:** do not store the private profile in a shared cache. If a private cache exists, invalidate only that user's entry; otherwise skip.
4. **CDN:** ensure the response is private/no-store. Never purge a shared CDN entry as the primary strategy for per-user data.
5. **Client:** update local state from the server-confirmed response, or refetch the private view.

If the profile key has no user scope, stop: this is a cross-user disclosure, not a staleness bug. Purge the shared key, add scope, and test with two users.

## Worked sequence: deploy with a new value shape

1. Add a schema version to the Redis key and to the framework key inputs, or invalidate the namespace.
2. Deploy code that can read both shapes only if a rolling deploy requires it.
3. Warm critical keys if a cold start would overload the origin.
4. Expire or delete old-version keys in scoped batches after the rollback window.
5. Purge CDN paths if the HTML/JSON shape changed.

Do not flush the whole Redis database as the deploy strategy unless a cold start is acceptable and the origin is protected. A versioned key makes the old and new shapes coexist safely.

## Double-cache audit

| Question | If no |
|---|---|
| Does each layer have a named key and audience? | It cannot be invalidated deliberately |
| Does the Redis key include tenant, user and version where needed? | Cross-identity or cross-deploy leakage |
| Does every writer invalidate every derived key? | Lists, counts and search remain stale |
| Is the framework tag registered and owned? | Revalidation is a no-op |
| Is the CDN variant key correct (`Vary`, `_rsc`)? | Purge misses one variant |
| Is the TTL shorter than the product's tolerance? | A missed invalidation becomes permanent |
| Is the origin protected from a cold start? | A purge becomes an outage |

## Who invalidates what

| Change | Redis action | Framework action | CDN action |
|---|---|---|---|
| Entity field update | Delete/version entity and derived keys | Revalidate entity tag/path | Purge entity route if public |
| List membership change | Delete list and count keys | Revalidate list tag/path | Purge list route |
| Tenant-wide change | Delete tenant key namespace (scoped) | Revalidate tenant tags | Purge tenant path prefix |
| Permission change | Delete permission/session key | Revalidate or bypass private cache | Never cache publicly |
| Deploy/value shape | New key version or namespace invalidation | Deploy-scoped entries or tag bump | Purge changed routes/assets |

## Common mistakes

- **Purging Redis and calling it done.** The framework and CDN still hold copies.
- **Purging the CDN first.** The origin and Redis may still be stale; users can repopulate the edge with old data.
- **One Redis key for public and private data.** A shared key cannot have two audiences.
- **Reusing the same tag for every entity.** A single edit becomes a site-wide purge.
- **Assuming a TTL purge is immediate.** Edge and browser caches have their own lifetimes.
- **Flushing on deploy.** A cold cache can take down the origin; version instead.
- **No evidence.** A two-user, two-tenant, two-replica test is the minimum proof of isolation.

## Verification

- Change a value, then read as the writer and as a different user: the writer sees the change within the contract; the other user sees only what policy allows.
- Repeat across two tenants and two application replicas.
- Inspect response headers (`Cache-Control`, `Vary`, `Age`, `ETag`) and confirm the CDN key includes the variant you expect.
- Confirm a failed Redis delete is visible in logs/metrics and that TTL still bounds staleness.
- Confirm a deploy with a new value shape does not let new code parse an old entry.

## Sources

- Redis documentation, "DEL" — https://redis.io/docs/latest/commands/del/ — accessed 2026-12-07.
- Redis documentation, "EXPIRE" — https://redis.io/docs/latest/commands/expire/ — accessed 2026-12-07.
- Next.js documentation, "Caching" — https://nextjs.org/docs/app/getting-started/caching — accessed 2026-12-07.
- Next.js documentation, "Revalidating" — https://nextjs.org/docs/app/getting-started/revalidating — accessed 2026-12-07.
- Next.js documentation, "Using a CDN with Next.js" — https://nextjs.org/docs/app/guides/cdn-caching — accessed 2026-12-07.
- MDN, "HTTP caching" — https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching — accessed 2026-12-07.
- RFC 9111, HTTP Caching, June 2022 — https://www.rfc-editor.org/rfc/rfc9111.html — accessed 2026-12-07.
