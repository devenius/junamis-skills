# Data waterfalls, streaming and prefetching

## When to load this reference

Load when TTFB or first meaningful content is slow, a dashboard waits on sequential queries, a page shows a full-page spinner, streaming is configured but users see one delayed response, or prefetching may be adding origin load.

## Diagnose the waterfall

A waterfall is a chain of waits, not necessarily a database problem. Trace request start and end times on the server and in the browser.

| Pattern | Evidence | Fix |
|---|---|---|
| Sequential awaits in one component | Second query starts after first resolves | Start independent promises together |
| Parent awaits before rendering child | Child request starts only after parent data arrives | Pass a promise down or call a preload function earlier |
| Nested component fetches in effects | Child cannot start until parent renders | Move fetching to the server boundary or lift it |
| Duplicate reads per request | Same query appears several times in logs | Wrap the accessor in React `cache` |
| Serialized layout + page access | Layout awaits request data before children render | Push the access down into a Suspense boundary |
| Cache miss on every request | Cache status/headers show miss or revalidation | Fix cache policy with `nextjs-caching` |
| Proxy buffers the response | Server chunks exist but client receives one block | Configure streaming end to end |

## Parallelise independent work

```tsx
// Start both requests before awaiting either.
const artistPromise = getArtist(username)
const albumsPromise = getAlbums(username)
const [artist, albums] = await Promise.all([artistPromise, albumsPromise])
```

Guidance:

- Call the async functions before the first `await`. Creating a promise starts the work; awaiting immediately serialises it.
- Use `Promise.all` when every result is required. Use `Promise.allSettled` when one failure should not discard the others, then render partial data with an explicit state.
- Watch connection-pool pressure. Parallel queries can exhaust a small pool; measure the database and the server, not only the route.
- Server Components and layouts render in parallel by default, but a parent that awaits before returning children still blocks them.

## Deduplicate request-scoped reads

`fetch` requests with identical URL and options are memoised within a React render. ORM/database calls are not. Wrap them:

```ts
import { cache } from 'react'

export const getUser = cache(async (id: string) => {
  return db.users.findFirst({ where: { id } })
})
```

`React.cache` is request-scoped: it does not persist across requests and is not a replacement for a data cache. It prevents the same request from doing the same read twice when several components need the user.

If a read is slow and shared across requests, decide with `nextjs-caching` whether to cache it and for how long.

## Preload before blocking work

When a component will render after another check, start its data early and reuse the same memoised request:

```ts
export const preload = (id: string) => {
  void getItem(id)
}

export default async function Item({ id }: { id: string }) {
  const item = await getItem(id)
  return <div>{item.name}</div>
}
```

Call `preload(id)` before the blocking check. The request runs while the check runs, and the component reuses it. Only preload work that is safe to start speculatively and has no user-visible side effect.

## Place Suspense deliberately

| Boundary | Shell includes | Trade-off |
|---|---|---|
| Root `loading.tsx` | Layout and full-page skeleton | Simple, but hides granular streaming and can delay all content |
| Route-segment `loading.tsx` | Parent layout, segment skeleton | Covers the segment; a layout awaiting data above it still blocks |
| `<Suspense>` around one slow region | Everything above the boundary, including real headings and navigation | Best perceived performance when the fallback matches the final layout |
| `<Suspense>` inside the LCP element | Fallback in place of the hero/heading | Delays LCP; keep the LCP element outside or above the boundary |
| No boundary around an uncached read | Nothing below the access can prerender | Build may fail with a blocking-route error; add a boundary or cache |

Rules:

- Put the boundary close to the slow access so more real content stays in the shell.
- Give visible content a fallback with the same dimensions as the result. `fallback={null}` is appropriate only for non-visual work or when a blank region is intentional.
- Wrap each independent slow region in its own boundary so fast regions are not held back.
- Keep error handling outside the boundary. A component that throws mid-stream is caught by the nearest `error.js` or error boundary, and the rest of the page remains.
- Do not add a boundary you do not need. React may show its fallback under slow networks or a busy CPU.

## Understand the HTTP contract

- Streaming starts when a fallback renders or a component suspends. Once the first chunk is sent, the status code and headers are committed.
- A mid-stream `notFound()` cannot become an HTTP 404; Next.js injects a `noindex` meta tag instead. Put a fast existence check before the boundary when a real 404 matters.
- A mid-stream `redirect()` becomes a client-side redirect.
- Bots and crawlers that cannot process streamed metadata may receive a dynamically rendered document. Ensure build-time data is also available at request time, or the crawler path can fail.

## Verify streaming through the real path

A server log showing chunked writes is not enough. Test through the proxy, load balancer and CDN.

```js
const res = await fetch(url, { headers: { 'Accept-Encoding': 'identity' } })
const reader = res.body.getReader()
const decoder = new TextDecoder()
const start = Date.now()
for (;;) {
  const { done, value } = await reader.read()
  if (done) break
  console.log(`+${Date.now() - start}ms`, decoder.decode(value).length)
}
```

- Disable compression for the observation so gzip/brotli does not obscure chunk timing; then test again with compression enabled.
- nginx buffers by default. `X-Accel-Buffering: no` is the documented response header, but the whole chain must cooperate.
- Some load balancers and serverless modes buffer unless response streaming is explicitly enabled. AWS Lambda needs response streaming mode; it is not the default.
- Compression can hold small chunks until it has enough data. If first paint is late, check the compression flush behaviour.
- Test a bot user agent separately; blocking metadata collection produces a different response shape.

## Prefetching trade-offs

- `<Link>` prefetches in production when it enters the viewport. Static routes prefetch the full route; dynamic routes prefetch down to the nearest `loading.tsx` boundary by default.
- Next.js 16 deduplicates shared layouts and prefetches incrementally: more requests, lower total transfer. Measure request count and origin cost, not only bytes.
- With Partial Prefetching enabled, the default prefetches the per-route App Shell; `prefetch={true}` also renders cached content that depends on the link's URL data and costs a server invocation per link.
- Disable or narrow prefetch on expensive, rarely used links. A navigation menu with hundreds of links can create a prefetch storm.
- Prefetching is a navigation optimisation. It does not fix a slow first load, and it can make server load worse when cache hit rates are low.

## Caching interaction

A cache miss often looks like a code waterfall: the route waits, then renders quickly on the second request. Before restructuring components, check:

- whether the data request is cached, and for how long;
- whether the route is static, dynamic or partially prerendered;
- whether the cache is per-instance and the request landed on a cold replica;
- whether a tag invalidation or deploy cleared the cache;
- whether the measured run was warm or cold.

Coordinate the fix with `nextjs-caching`. Do not add Suspense to hide a cache-miss problem that a correct cache policy would remove.

## Report

Record the critical path before and after, the server-side start/end timestamps, the streaming chunk timeline through production infrastructure, and the user-visible metric. If TTFB improved but LCP did not, the bottleneck was not the shell. If streaming works locally but not in production, report the buffering layer as the finding rather than claiming a win.

## Sources

- Next.js, *Streaming* (last updated 2026-12-01; checked 2026-12-07): https://nextjs.org/docs/app/guides/streaming
- Next.js, *Fetching Data* (last updated 2026-09-01; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/fetching-data
- Next.js, *Caching* (last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/caching
- Next.js, *Link Component* (last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/components/link
- Next.js, *Self-hosting* (last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/guides/self-hosting
- Next.js, *How to upgrade to version 16* (last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-16
