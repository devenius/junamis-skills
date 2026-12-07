# Multi-instance caching

## When to load this reference

Load when the app runs more than one process, when `revalidateTag` updates only one replica, when cache entries vanish between serverless requests, or when a durable Redis/KV handler is being configured. This reference owns the handler contract, tag coordination and deployment scoping. Keys and tag design are in `keys-and-isolation.md`.

## Default scoping

| Store | Default location | Shared across replicas? | Survives deploy? |
|---|---|---|---|
| `use cache` (`default` handler) | In-memory LRU per process | No | No |
| `use cache: remote` | Configured `remote` handler | Yes, if the store is shared | Only while key inputs match |
| Server/ISR cache (`cacheHandler`) | Memory plus local disk | No | Generally no |
| Client router cache | Browser memory | Per browser | No |
| CDN | Edge PoPs | Yes within the CDN | Until TTL/purge |

On serverless, per-request instances make the in-memory store effectively cold. On a multi-pod Node deployment, each pod has its own copy. Both change hit rate and invalidation reach.

## Two handler contracts

| Config | API | Used by | Methods |
|---|---|---|---|
| `cacheHandlers` (plural) | `CacheHandler` from `next/cache` | `use cache`, `use cache: remote`, named handlers | `get`, `set`, `refreshTags`, `getExpiration`, `updateTags` |
| `cacheHandler` (singular) | legacy server cache class | Full route/ISR/fetch server cache | `get`, `set`, `revalidateTag`, `resetRequestCache` |

Do not mix the method sets. A `use cache` handler needs the five-method contract; an ISR handler needs the legacy class. Confirm which one is failing from the stack and config key.

## `cacheHandlers` configuration

```ts
const nextConfig = {
  cacheHandlers: {
    default: require.resolve('./cache-handlers/default.js'),
    remote: require.resolve('./cache-handlers/remote.js'),
    // optional named handler: 'use cache: sessions'
    sessions: require.resolve('./cache-handlers/sessions.js'),
  },
}
```

`default` backs `use cache`; `remote` backs `use cache: remote`; a named handler is selected by `use cache: <name>`. `use cache: private` cannot use a handler. Most apps need no handler; add one for cross-instance sharing, durability or storage constraints.

## Entry shape

```ts
interface CacheEntry {
  value: ReadableStream<Uint8Array>
  tags: string[]
  stale: number
  timestamp: number
  expire: number
  revalidate: number
}
```

- `value` is a single-use stream tied to the request that produced it. Consume it once in `set`; build a fresh stream over stored bytes in every `get`.
- Do not retain the received stream or the `pendingEntry` promise after `set` resolves; doing so holds the request alive.
- `tags` excludes soft tags. `timestamp` is milliseconds; `stale`, `expire` and `revalidate` are seconds.
- Next.js compares `timestamp` to `expire` and `revalidate`; an age check in `get` is optional except for your own eviction policy.

## Method responsibilities

| Method | Called | Must do |
|---|---|---|
| `get(cacheKey, softTags)` | Every cache read | Return an entry with a fresh stream, or `undefined` on a miss/error. Check soft-tag invalidation against the entry timestamp. |
| `set(cacheKey, pendingEntry)` | After a value is produced | Await the entry, drain the stream once, persist bytes atomically, index tags. Catch errors; a failed set must not fail the response. |
| `refreshTags()` | Once per request before the first read | Sync recent invalidation timestamps from shared storage into local state. No-op for in-memory. |
| `getExpiration(tags)` | When checking tag freshness | Return the newest revalidation timestamp, `0` if never, or `Infinity` to handle soft tags in `get`. |
| `updateTags(tags, durations)` | On `revalidateTag`/`updateTag`/`revalidatePath` | Record invalidation in shared storage. Present `durations` means stale-while-revalidate until `expire`; absent means invalidate immediately. |

`get` failures must become cache misses. The framework does not wrap `get`; an unhandled exception is a render error. `set` runs after the response is flowing, but a rejected promise still surfaces as a failed background task.

## Tag coordination across replicas

Without coordination, `revalidateTag` on pod A marks only A's local tags; pod B keeps serving stale data.

1. `updateTags` writes the invalidation timestamp to shared storage and updates the local map.
2. `refreshTags` runs once per request before the first read and pulls recent timestamps from that store.
3. `getExpiration` compares an entry's `timestamp` with the newest tag timestamp.
4. `get` returns `undefined` for an expired tag and may return `revalidate: -1` for a stale-but-servable entry.

Use a dedicated set of tag keys rather than scanning the whole keyspace. Include soft tags for `revalidatePath`; they are prefixed `_N_T_` and are not stored in an entry's `tags` array.

## Eviction, size and serialization

- Use a TTL derived from `expire`, or a size-bounded LRU. Next.js does not delete from your store.
- Serialize `Buffer`/`Map` values for external storage; a naive JSON round trip loses RSC and segment data and causes errors such as `segmentData.get is not a function`.
- Prefer atomic writes or write-then-rename so a partial entry is never read.
- Bound large entries. A page can serialize to many bytes; stream to object storage if needed.
- Account for fan-out: `.tee()` is not a way to retain a value; consume both branches before `set` resolves.

## Deployment scoping

- In-memory entries and prerendered output are scoped to a deployment.
- With Turbopack and a durable handler, entries can be reused across deploys while the cached function's code, Next.js version and statically analyzable environment values match. webpack builds include the build id, so entries are recomputed.
- Dynamic `process.env[key]` access forces the build id into the key. Read env vars by name in cached code if cross-deploy reuse matters.
- Set `deploymentId` for version-skew protection during rolling deploys; clients from an old build then hard-navigate instead of mixing payloads.
- All replicas of the same build need the same Server Actions encryption key; otherwise actions fail across instances. That is a deployment concern, covered by `nextjs-deployment`.

## CDN coordination

Next.js caches are not the CDN cache. `revalidateTag` invalidates server-side data; the edge may keep serving its copy until `s-maxage` expires. On-demand freshness therefore needs a CDN purge for both HTML and RSC variants.

- Static: `s-maxage=31536000`; ISR: `s-maxage=<revalidate>, stale-while-revalidate=...`; dynamic: `private, no-cache, no-store, max-age=0, must-revalidate`.
- Preserve `_rsc` in the cache key and forward the `rsc` header; otherwise navigation variants collide or HTML is served to an RSC request.
- Purge after the server invalidation, not before; a purge alone leaves the origin stale.

## Failure modes

| Symptom | Likely cause | Recovery |
|---|---|---|
| Entries disappear per request | Serverless in-memory store | Use `use cache: remote` or a durable handler |
| `get` throws during render | Handler error not caught | Catch and return `undefined`; log |
| `segmentData.get is not a function` | `Map`/`Buffer` lost in JSON | Use a serializer that preserves types |
| Tag purge misses a path | Soft tags not checked | Handle `softTags` in `get`/`getExpiration` |

## Operational checklist

- [ ] Store reachable from every replica; credentials rotated and scoped.
- [ ] Timeouts, retries with jitter and a circuit breaker for the store.
- [ ] `get` errors degrade to misses; `set` errors are logged, not thrown to users.
- [ ] Tag index in shared storage, with `refreshTags` on the read path.
- [ ] TTL and size bounds; alerts on growth and eviction rate.
- [ ] Serialization round-trip tested for RSC and segment data.
- [ ] CDN purge wired to the same mutation path.

## Verification

```bash
# Run two instances against the same store, or use the platform's multi-replica preview.
NEXT_PRIVATE_DEBUG_CACHE=1 pnpm start
```

1. Warm a key on instance A; read it on B and confirm a hit.
2. Mutate and invalidate on A; read on B and confirm it refreshes within the stated window.
3. Stop the store; confirm reads miss safely and writes still serve the response.
4. Deploy a new build; confirm entries are reused or invalidated as documented.

## Sources

- Next.js, "cacheHandlers", last updated 2026-10-14, https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers — accessed 2026-12-07.
- Next.js, "use cache: remote", last updated 2026-12-03, https://nextjs.org/docs/app/api-reference/directives/use-cache-remote — accessed 2026-12-07.
- Next.js, "How to self-host your Next.js application", last updated 2026-12-03, https://nextjs.org/docs/app/guides/self-hosting — accessed 2026-12-07.
- Next.js, "Using a CDN with Next.js", last updated 2026-08-25, https://nextjs.org/docs/app/guides/cdn-caching — accessed 2026-12-07.
