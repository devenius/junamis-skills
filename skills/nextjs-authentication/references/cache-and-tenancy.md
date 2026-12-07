# Cache and tenancy isolation in Next.js

## When to load this reference

Load when a per-user page is cached, a session read happens inside a cached scope, two tenants might share a cache key, or a demoted or removed user can still see data. It covers App Router caching and multi-tenant data access; it does not define the authorization model or the cache backend.

## The two rules

1. **A shared cache entry must never contain data derived from one principal.** If the response, RSC payload or data function varies by user or tenant, the cache key must include that identity, or the read must stay request-time.
2. **Authentication is not tenant authorization.** Knowing who the user is does not prove membership in the tenant that owns the record. Check membership at the data layer for every tenant-scoped query.

Violating the first rule leaks across users. Violating the second leaks across tenants even when each cache entry is correctly keyed.

## Cache scopes in Next.js 16

| Scope | Can read `cookies()` / `headers()` | Where the result lives | Safe for per-user data? |
|---|---|---|---|
| Request-time render | Yes | One request | Yes, if not written to a shared cache |
| React `cache` | Yes | One React render pass | Yes, but not across Server Actions or Route Handlers |
| `use cache: private` | Yes | Request-scoped server cache; not shared across requests; client router may retain output | Yes, for request-scoped per-user data; never treat it as durable storage |
| `use cache` | No | Server cache, keyed by arguments/captures | Only if the key contains a non-sensitive principal identifier |
| `use cache: remote` | No | Durable shared cache | Only with a principal-scoped, non-sensitive key |
| `fetch` cache / CDN | No session awareness | Shared HTTP cache | Only public data or a correctly keyed private response |

Next.js 16's Cache Components guide is explicit: a plain `use cache` function cannot call `cookies()`. Either use `use cache: private` for a scope that reads the session directly, or resolve the user outside and pass the stable user id into a plain `use cache` function. Cache keys and tags are stored in plain text, so never put a token, password, raw email or other sensitive value in them.

## Recommended patterns

### Session-reading component

```tsx
async function Dashboard() {
  'use cache: private'
  const user = await getCurrentUser() // reads cookies()
  return <h1>Welcome, {user.name}</h1>
}
```

Put it behind `<Suspense>` so the rest of the page can prerender. With Cache Components, reading the session outside a boundary is a build error. Without Cache Components, a `cookies()` read still opts the route into dynamic rendering.

### User-scoped data cache

```ts
export async function getNotes() {
  const user = await requireUser()
  return getNotesByUserId(user.id) // id becomes part of the cache key
}

async function getNotesByUserId(userId: string) {
  'use cache'
  cacheTag(`notes:${userId}`)
  cacheLife('minutes')
  return db.query.notes.findMany({ where: eq(notes.userId, userId) })
}
```

Keep `getNotesByUserId` unexported. If callers can pass an arbitrary id, the "cache" becomes an authorization bypass. Tag with the same stable id so an action can call `updateTag(`notes:${userId}`)`.

### Tenant-scoped read

```ts
export async function getInvoices(tenantId: string) {
  const user = await requireUser()
  const member = await findMembership(user.id, tenantId)
  if (!member) throw new ForbiddenError()
  return listInvoices(tenantId) // query includes tenant_id
}
```

Resolve the tenant from the URL only after validating it against trusted membership data. Never take a tenant id from a client-supplied body and use it without a membership check.

## What must not be shared

- A response or RSC payload that contains a user's name, email, role, tenant list or private records.
- A `use cache` function whose arguments omit the user/tenant but whose body reads one implicitly.
- A CDN rule that caches an authenticated HTML response under a URL-only key.
- A tag or key containing a token, password, raw email or personal identifier that should not be stored in plain text.
- A session object passed as a prop to a Client Component "so the client can render faster".

If the product requires caching per user, key on an opaque stable id and verify that the cache backend isolates entries by that key. If the backend cannot guarantee isolation, do not cache.

## Revocation and stale data

A cache can keep a demoted or removed user's view alive even after the session store is updated. Make the relationship explicit:

- invalidate the user/tenant cache tags when roles or membership change;
- keep the authorization decision at read time, not only at login;
- give the cache a bounded lifetime that is no longer than the acceptable revocation delay;
- test demotion and removal, not only logout.

For stateless session claims, a version or "session epoch" in the cache key can invalidate all entries for a user without deleting them individually. Document the maximum window in which stale access is possible.

## Test matrix

| Test | Expected |
|---|---|
| User A and user B request the same URL | Different bodies; no A-only field in B's response |
| Tenant A and tenant B request the same invoice id | One succeeds, the other gets `403`/`404`; no cross-tenant row |
| Session read inside `use cache` | Build/runtime error is handled; the session moves to `use cache: private` or outside the cache |
| User id passed to a cached function | The id is part of the key and is not accepted from an untrusted caller |
| Demotion or tenant removal followed by a cached read | Access is denied within the documented window |
| Logout then back button or prefetch | No privileged data is served from a per-user cache |
| Cache tag inspection | No token, password or raw email appears in key/tag values |

## Sources

- Next.js, "How to implement authentication with Cache Components", last updated 2026-12-01. https://nextjs.org/docs/app/guides/authentication-with-cache-components — accessed 2026-12-07.
- Next.js, "How to implement authentication in Next.js" (DAL and cache notes), last updated 2026-12-03. https://nextjs.org/docs/app/guides/authentication — accessed 2026-12-07.
- Next.js, "How to think about data security in Next.js", last updated 2026-11-11. https://nextjs.org/docs/app/guides/data-security — accessed 2026-12-07.
- Next.js, "How to upgrade to version 16" (`cacheComponents` and caching APIs), last updated 2026-12-04. https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- OWASP, "Web Cache Security Cheat Sheet", living document. https://cheatsheetseries.owasp.org/cheatsheets/Web_Cache_Security_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, "Multi Tenant Security Cheat Sheet", living document. https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html — accessed 2026-12-07.
