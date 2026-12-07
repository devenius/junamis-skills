# Streaming and Suspense in Next.js

## When to load this reference

Load when a slow region should stream, when fallbacks flash or shift layout, when an error blanks a streamed page, or when streaming works locally but not in production. Load it after the route's output model is chosen in `rendering-decision-table.md`; cache lifetime remains in `nextjs-caching`.

## What actually streams

On a direct request, React renders the tree and emits HTML in chunks aligned with Suspense boundaries. The first chunk contains the static shell: layouts, navigation, primary content and each boundary's fallback. When a boundary resolves, React sends its HTML plus a script that swaps fallback for content, and the RSC payload needed for hydration. On client navigation only the RSC payload is fetched.

The shell is not "the page minus data". It is everything that renders before an async operation resolves. A slow query at the top of a layout pushes the fallback above the layout, so the shell becomes a full-page spinner. Moving the read into a leaf keeps the layout in the shell.

## Choose the boundary tool

| Tool | Scope | Navigation behaviour | Use when |
|---|---|---|---|
| `loading.tsx` | Whole page segment | Prefetched as an instant fallback | Nothing useful renders until the page's data resolves |
| `<Suspense>` around a component | Any subtree | Not prefetched by default | Most pages; gives granular reveals and keeps the shell rich |
| Nested `<Suspense>` | Progressive detail | Inner boundary appears after outer resolves | A secondary section should wait for its parent |
| `error.tsx` | Route segment | Replaces the segment on failure | Route-level failure domain |
| Component error boundary | Any subtree | Keeps siblings intact | A widget that can fail independently |

A `loading.tsx` high in the tree is a valid boundary, so the framework stops there. That is convenient but expensive: the entire page falls back instead of streaming granularly. Prefer explicit boundaries close to the runtime access.

## Boundary placement rules

1. **One boundary per user-visible wait.** The product page, reviews and recommendations are three waits, not one.
2. **Keep the shell complete.** Navigation, headings, the primary action and the LCP element should not wait on secondary data. A buy button must not sit behind a recommendations query.
3. **Do not wrap every row.** Per-item boundaries fragment the reveal, cause flicker and multiply hydration work.
4. **Do not wrap the whole app.** A single root boundary removes streaming and produces a spinner-only shell.
5. **Pair boundaries with error partners.** A rejected Promise goes to the nearest error boundary, not to the Suspense fallback.
6. **Test with a slow dependency.** Delay it and confirm the fallback appears and is replaced.

## Fallback contract

A fallback is a promise to the user about what the region will become.

- Match final dimensions, typography, spacing and media aspect ratio. Reserve space with fixed or minimum heights around the boundary.
- Preserve reading order and semantic structure. A skeleton list should be a list, not a pile of divs.
- Mark decorative placeholders `aria-hidden`; do not put fake buttons, links or inputs in a fallback.
- Announce meaningful loading without stealing focus. Avoid moving focus into content that will be replaced.
- Use `fallback={null}` only when showing nothing is intentional (analytics, hidden inputs, a decorative indicator whose space is already reserved).
- Respect reduced motion and avoid looping animations that imply progress the app cannot measure.

## Errors, status codes and recovery

Streaming commits the response when the first fallback or suspended boundary renders. Once that happens:

- a later `notFound()` cannot change the status to 404; Next.js adds `noindex` instead;
- a later `redirect()` becomes a client-side redirect;
- a thrown error is handled inside the stream by the nearest `error.tsx`; the rest of the page survives.

Do a cheap path or route check in `proxy` only; a database-backed existence or authorization check belongs in the data or route layer, never in proxy. Under Cache Components the shell may start a 200 earlier, so a request-time 404 that depends on data must be resolved before streaming or accepted as a `noindex` response. See `nextjs-middleware`.

An error boundary should log with route context, offer retry or navigation, and not swallow the error. Test a render error separately from an event-handler error; boundaries do not catch the latter.

## Bots and metadata

HTML-limited crawlers need metadata in the initial `<head>`. Next.js detects them by user agent, skips the static shell and renders dynamically so `generateMetadata` can resolve before the document is sent. Full browsers and DOM-capable crawlers may receive metadata streamed after the shell.

- Verify with the actual crawler user agent, not a generic `curl`.
- Keep data used by the build-time shell available at request time; otherwise the bot path can throw while the human path succeeds.
- Use `htmlLimitedBots` only with a documented list and a measured cost. Forcing every route dynamic for every bot is over-correction.
- For social previews and SEO policy, use `nextjs-seo`; rendering owns whether metadata can block.

## Infrastructure that defeats streaming

The server can stream while the user receives one delayed response.

| Layer | Failure | Check or fix |
|---|---|---|
| nginx or reverse proxy | Buffers by default | `X-Accel-Buffering: no`; confirm the proxy passes chunks |
| Load balancer | Buffers or spools the response | HTTP/2 or chunked support; test through the balancer |
| Serverless platform | Response streaming disabled (for example Lambda default) | Enable the platform's streaming mode or choose another target |
| Compression | Gzip/Brotli waits for enough bytes | Tune flush behaviour; test with `Accept-Encoding: identity` |
| CDN | Buffers or caches partial responses | Confirm streaming and cache-key behaviour; see `nextjs-deployment` |
| Safari/WebKit | Buffers until roughly 1024 bytes | Real pages usually exceed it; tiny demos may not |
| `curl` | Buffers output and line-flushes | Use a stream reader, not `curl`, to measure chunk timing |

Streaming support is a deployment property; local `next dev` success proves only that the code can suspend.

## Verification

Use a reader that records arrival time per chunk, and compare a normal browser request with a bot user agent.

```js
const res = await fetch(url, { headers: { 'Accept-Encoding': 'identity' } })
const reader = res.body.getReader()
const start = Date.now()
for (;;) {
  const { done, value } = await reader.read()
  if (done) break
  console.log(`${Date.now() - start}ms`, new TextDecoder().decode(value).slice(0, 120))
}
```

Expected evidence:

- an early chunk with the shell, fallbacks, preloads and metadata placement;
- later chunks that each carry a resolved boundary's HTML and payload;
- the same route with a bot user agent returning a single blocking document when blocking metadata applies;
- no hydration warning and working interaction after the final chunk;
- identical chunking through the deployed proxy and CDN, not just localhost.

## Performance effects

Streaming lowers TTFB and can lower FCP because the shell paints before data resolves. It does not reduce total server work. LCP can get worse if the LCP element sits inside a boundary; keep it in the shell or preload a known image. CLS depends on fallback dimensions. INP can improve because each boundary is a hydration unit, but too many boundaries add overhead. Measure with field or lab tooling after the structural change; do not quote an unmeasured gain.

## Version scope

- Next.js 16 with `cacheComponents` gives a prerendered static shell plus request-time holes and streaming metadata; boundaries are mandatory around uncached or runtime access or the build reports a blocking route.
- Next.js 15 and earlier use the previous static/dynamic model. `loading.tsx` and Suspense stream, but a high-level runtime API usually makes the route dynamic rather than producing a partial shell.
- Next.js 15 introduced async request APIs with a temporary sync path; Next.js 16 removed sync access. A copied example that calls `cookies()` synchronously will not run on 16.
- Do not describe experimental PPR from a Next.js 15 canary as the Next.js 16 Cache Components model. They differ in configuration and containment.

## Sources

- Next.js, "Streaming", last updated 2026-12-01, https://nextjs.org/docs/app/guides/streaming — accessed 2026-12-07.
- Next.js, "Caching", last updated 2026-12-03, https://nextjs.org/docs/app/getting-started/caching — accessed 2026-12-07.
- Next.js, "How to self-host your Next.js application", last updated 2026-12-03, https://nextjs.org/docs/app/guides/self-hosting — accessed 2026-12-07.
- Next.js, "How to upgrade to version 16", last updated 2026-12-04, https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- React, "<Suspense>", https://react.dev/reference/react/Suspense — accessed 2026-12-07.
