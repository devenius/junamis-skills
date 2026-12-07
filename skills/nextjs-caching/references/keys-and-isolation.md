# Cache keys and tenant isolation

## When to load this reference

Load when a cached value differs by user, tenant, locale, permission or URL input; when one identity sees another's data; or when designing keys before adding a cache. This reference owns identity and key correctness. Lifetime and invalidation APIs are in `invalidation-playbook.md`; handler topology is in `multi-instance-caching.md`.

## What forms a key

| Layer | Key inputs | Who controls them |
|---|---|---|
| `use cache` | Function id and signature, serializable arguments, captured closure values, implementation hash, environment variables read by the code, build/deployment id | The function's arguments and closure; the deploy |
| `fetch` data cache | URL and options, including `next.tags` and `revalidate`; request headers only if the cache key includes them | The call site and runtime defaults |
| ISR / full route | Route path plus generated params; soft tags for path invalidation | The route tree and `generateStaticParams` |
| Client router | Route URL and segment payload; per browser | Stale time, navigation, explicit invalidation |
| CDN | URL, query, `_rsc` variant and configured `Vary` dimensions | CDN configuration and response headers |

A `use cache` key is not a string the project writes. Capturing `userId` from an outer scope puts it in the key automatically; passing it as an argument does the same explicitly.

## Identity dimensions

| Dimension | Include when | Risk if omitted |
|---|---|---|
| Tenant / workspace | Data is owned by an organization | Cross-tenant disclosure; the highest-severity failure |
| User / session | Output differs per person | One user sees another's profile, cart or balance |
| Role / permission | The response is filtered by authorization | Stale privilege escalation or hidden data exposure |
| Locale / currency | Text, formatting or pricing differs | Wrong language or price served from a shared entry |
| URL params | The route identifies the resource | One product's page served for another |
| Search params | The result set depends on them | Wrong filter results; high-cardinality cache blow-up |
| Feature flag / experiment | Output differs by cohort | Users see the wrong variant; experiment contamination |
| Deployment | Code or data shape changed | Old payload rendered by new code |

If a dimension changes the output, it must change the key. If it does not change the output, keep it out to preserve hit rate.

## Key design rules

1. **Make identity explicit.** Pass tenant and user ids as arguments to cached functions; do not rely on an ambient request store that a cached scope cannot read.
2. **Prefer low cardinality.** Cache by category, language or tenant, then filter price, search text and pagination in memory. Every unique filter value creates an entry.
3. **Keep tags narrower than keys.** A tag may cover many keys (`tenant:42:invoices`); a key must identify one exact result.
4. **Do not key on secrets.** Never put a raw session token, API key or password hash in a key or tag; hash or omit it.
5. **Bound tag and key length.** Tags are case-sensitive and limited to 256 characters; a `cacheTag` call accepts at most 128 tags. Over-limit tags are skipped.
6. **Version the data shape.** When a response shape changes, invalidate or change the key so old entries cannot be rendered by new code.
7. **Treat deploy identity as part of the key.** In-memory entries die with the deploy; durable entries may survive only while code, env and Next.js version inputs match.

## High-cardinality example

A product list filtered by category and price should not create one entry per price:

```ts
async function getProductsByCategory(category: string) {
  'use cache: remote'
  cacheLife('hours')
  cacheTag(`category:${category}:products`)
  return db.products.findByCategory(category)
}

async function ProductList({ category, minPrice }) {
  const products = await getProductsByCategory(category)
  const filtered = minPrice
    ? products.filter((p) => p.price >= Number(minPrice))
    : products
  return <List items={filtered} />
}
```

The shared entry is keyed by category; the user-specific filter runs in memory. The same principle applies to language over user id, and to plan tier over account id.

## Directive selection

| Data class | Safe default | Acceptable alternative | Never |
|---|---|---|---|
| Public, slow-changing | `use cache` with a long profile and a tag | Static route or CDN-cached public page | Per-user key on shared content |
| Public, fast-changing | `use cache` with `minutes`/`hours` | Dynamic render with a short CDN TTL | `max` with no invalidation |
| Per-tenant, shared within tenant | `use cache` keyed by tenant id | Remote cache keyed by tenant | Unkeyed shared entry |
| Per-user | `use cache: private`, or no shared cache | Short-lived server key including user id, with a privacy review | Public shell or CDN response |
| Authorization result / permission set | Recompute at the data boundary | Very short cache tied to session validity | Long-lived shared cache |
| Secret or token | Never cache | — | Server cache, client props, logs |

`use cache: private` is request-scoped on the server: it may read request APIs, may be reused within one render or request, and is not stored in a shared server cache across production requests. The client router may retain its output for the `stale` time. It is not a substitute for authorization, and it cannot use custom cache handlers.

## Isolation checklist

- [ ] Every cached function has a named audience: public, tenant, user or secret.
- [ ] Tenant and user ids are explicit arguments where the output differs.
- [ ] No authorization decision outlives the permission or session window.
- [ ] A prerendered shell contains no private data; personal regions are suspended private/dynamic holes.
- [ ] The client payload omits internal fields and secrets even if the server cached a wider record.
- [ ] CDN responses are `private` or bypassed for authenticated/personalized routes.
- [ ] `Vary` and cookie behaviour are understood; an unkeyed header cannot change the response.
- [ ] Sign-out purges or invalidates client-held private output where the product requires it.
- [ ] A tag endpoint is authenticated and signature-checked; arbitrary tags cannot be purged by an outsider.

## Verification with two identities

1. Seed distinct data for user A and user B in the same tenant, and for tenant 1 and tenant 2.
2. Read as A; confirm the value and the cache header.
3. Read as B; confirm B never receives A's value from server cache, client router cache or CDN.
4. Mutate as A; confirm A sees the change per policy and B does not.
5. Repeat with tenant 2 to catch a key that includes user but not tenant, or the reverse.
6. Repeat on a second replica to catch per-instance cache and missing tag coordination.
7. Sign out and sign in as another user; confirm no private client payload survives.

## Anti-patterns

| Pattern | Why it fails | Fix |
|---|---|---|
| `cacheTag('data')` on everything | Any mutation purges the site | Use resource ids and a tag ownership map |
| Key includes every filter value | Near-zero hit rate and memory growth | Cache the broad dimension; filter in memory |
| User id in a tag but not the key | Invalidation is scoped, storage is not | Put identity in the key or use private caching |
| Authorization cached with the content | Permission changes later than data | Re-check authorization; shorten lifetime |
| Whole ORM row passed to a Client Component | Private fields leak into the RSC payload | Select and pass a DTO |
| Cookie read inside `use cache` | Request data cannot enter a shared scope | Extract outside; pass the value or use private |
| Public CDN cache for a session route | Shared edge serves one user's HTML | `private`/`no-store`, or cache only public fragments |
| Shared `Map` of request Promises | Cached code waits on request data; cross-request leak | Keep request state out of module scope |

## Reporting

State the key inputs, the audience, the directive, the concurrency scope (request, process, deployment, browser, edge) and the evidence from two identities. If the audience cannot be established, do not cache the value; report the missing requirement as a blocker.

## Sources

- Next.js, "use cache", last updated 2026-12-04, https://nextjs.org/docs/app/api-reference/directives/use-cache — accessed 2026-12-07.
- Next.js, "use cache: private", last updated 2026-10-15, https://nextjs.org/docs/app/api-reference/directives/use-cache-private — accessed 2026-12-07.
- Next.js, "use cache: remote", last updated 2026-12-03, https://nextjs.org/docs/app/api-reference/directives/use-cache-remote — accessed 2026-12-07.
- Next.js, "cacheTag", last updated 2026-11-16, https://nextjs.org/docs/app/api-reference/functions/cacheTag — accessed 2026-12-07.
- Next.js, "Caching", last updated 2026-12-03, https://nextjs.org/docs/app/getting-started/caching — accessed 2026-12-07.
- Next.js, "Using a CDN with Next.js", last updated 2026-08-25, https://nextjs.org/docs/app/guides/cdn-caching — accessed 2026-12-07.
