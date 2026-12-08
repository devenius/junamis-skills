# Caching and keys

## Keys are cache identity

A key names one cache entry shared by every call with that key.

```ts
// Bad: same logical resource under two auto-generated keys
useFetch('/api/users')
useFetch('/api/users')

// Good: explicit shared key
useFetch('/api/users', { key: 'users' })

// Good: parameterized identity
useAsyncData(`user:${id.value}`, () => getUser(id.value))
```

`useFetch` auto-keys from URL, options and call site. `useAsyncData` auto-keys from the call site when no string key is given. Auto-keys are stable per location but invisible; prefer explicit keys in reusable composables.

## What must match across calls with the same key

Must match:

- handler function
- `deep`
- `transform`
- `pick`
- `getCachedData`
- `default`

May differ:

- `server`
- `lazy`
- `immediate`
- `dedupe`
- `watch`

Mismatched required options cause a development warning and unpredictable data.

## Reading and invalidating

```ts
const { data } = useNuxtData('user:1')     // read the cache entry
await refreshNuxtData('user:1')            // refetch
clearNuxtData('user:1')                    // drop it
const { clear } = useFetch('/api/x')       // per-composable reset
```

Refresh after a mutation; clear on logout or when the identity changes. A stale key after logout can show the previous user's data.

## Payload

- `useFetch`/`useAsyncData` results are serialized with devalue into the Nuxt payload, which is inlined in HTML or extracted to `_payload.json`.
- Only JSON-compatible shapes survive a Nitro API boundary unless you provide `toJSON` or a custom transform.
- `pick: ['id', 'title']` and `transform` reduce what crosses to the client. They do not reduce the upstream fetch.
- `experimental.payloadExtraction` modes: inlined for the first render and extracted for navigation (`'client'`), always extracted (`true`), never (`false`). Static and ISR/SWR routes produce `_payload.json`.
- Static payloads are frozen at build time. Data is stale until the next rebuild.

## Server-side caches

| Mechanism | Scope | Use |
|---|---|---|
| `routeRules` `swr` | Nitro server or proxy | Full-response cache with background revalidation |
| `routeRules` `isr` | CDN on supported hosts | Persist until TTL or next deploy |
| `defineCachedFunction`/`defineCachedHandler` (Nitro) | Server functions | Expensive upstream calls |
| KV/storage | Server | Cross-instance cache with explicit keys |
| Browser HTTP cache | Client | Headers only; not a correctness layer |

Rules:

- Cache only responses that are safe to share. Personalized data needs the user/tenant in the cache key or must not be cached.
- `Vary` on the dimensions that change the response (cookie, authorization, locale).
- Set a TTL you can justify; state what stale means to the product.
- Route rules can be applied by the hosting platform before your server sees the request. Do not use them for authorization.

## Debugging cache behavior

1. Note the URL, cookies, headers and identity.
2. Request twice; compare status, `age`, `cache-control`, `etag`, `x-nitro-cache` and body.
3. Inspect `_payload.json` for the route.
4. Clear one layer at a time: browser cache, CDN, Nitro cache, payload key.
5. Reproduce with `curl` so browser caching is not a variable.

## Smells

- One key for data that differs by user, tenant or locale.
- A cache-busting query string used as a key.
- Refreshing every key after one mutation.
- Caching an error response for a long TTL.
- Payload containing fields no template reads.
