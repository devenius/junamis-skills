# Measurement protocol for Next.js performance

## When to load this reference

Load when you are planning a performance investigation, choosing between field and lab evidence, defending a before/after claim, or reviewing a report that names a metric without a reproducible protocol.

## Field versus lab

Field data describes real users; lab data describes one synthetic run. Use field data to decide whether a route matters, and lab data to find the mechanism. Never substitute one for the other.

| Metric | Field source | Lab proxy | Good target (p75) | Common Next.js lever |
|---|---|---|---|---|
| LCP | CrUX, RUM via `useReportWebVitals` or analytics | Lighthouse LCP | ≤ 2.5 s | LCP image discovery, `sizes`, preload/priority, TTFB, render-blocking CSS/fonts |
| INP | RUM with real interactions | Total Blocking Time (TBT) | ≤ 200 ms | Client bundle, hydration, long tasks, third-party scripts |
| CLS | CrUX, RUM | Lighthouse CLS | ≤ 0.1 | Image dimensions, font fallback metrics, Suspense fallback size |
| TTFB | RUM navigation timing | Lighthouse/server timing | Diagnostic, not a Core Web Vital | Cache hit rate, server render, streaming, proxy buffering |
| FCP | RUM | Lighthouse FCP | Diagnostic | Render-blocking resources, font/script strategy |

Core Web Vitals are assessed at the 75th percentile, segmented by mobile and desktop. A route passes only when all applicable Core Web Vitals meet the target for that segment. Lab tools cannot measure INP because they have no real interaction; TBT is a proxy, not an INP result.

## Baseline run sheet

Record every field before the first run. If two runs differ on any of them, they are not comparable.

1. **Commit and build.** Git SHA, `next`/`react` versions, package-manager lockfile, production build command, Turbopack or webpack, output mode.
2. **Environment.** Local `next start`, staging, preview or production; CDN and proxy in front; region; compression enabled.
3. **Route and state.** Exact URL, authentication role, data volume, empty/populated state, cold or warm cache.
4. **Client.** Device or emulation, CPU throttling multiplier, network profile (latency, download, upload), browser version, extensions disabled.
5. **Run count.** At least three runs for lab; use the median and range. For field, state the query window and sample size.
6. **Artefacts.** Lighthouse JSON/HTML, browser trace, bundle snapshot, server log excerpt and the commands used.
7. **Data handling.** Traces and RSC payloads can contain personal data, tokens and internal URLs. Store them with restricted access and delete on a stated schedule.

A useful baseline names one primary metric and one guard metric. Example: primary LCP, guard INP, on `/products/[slug]` at mobile p75, with the hero image as the candidate cause. If the guard regresses, the change is not a win.

## Attribution by layer

| Layer | Evidence | Next check |
|---|---|---|
| Network/TTFB | Navigation timing, server timing, cache headers, proxy logs | Cache status, upstream latency, buffering, region |
| Server render | Server logs, trace spans, time to first byte versus time to last byte | Sequential awaits, serialization, repeated queries, cache misses |
| Client bundle | Bundle analyser import chain, compressed route bytes | `"use client"` boundaries, duplicate deps, barrel imports, optional widgets |
| RSC payload | Response size for navigation/prefetch requests, serialized props | Whole entities, large arrays, duplicated data, over-fetching |
| Images/fonts | Resource timing, `srcset` selection, preload links, font requests | `sizes`, dimensions, format, quality, preload count, subsets |
| Hydration/interaction | Long tasks, main-thread trace, React profiling track | Client component scope, third-party scripts, expensive initial render |
| Streaming | TTFB versus first meaningful content, chunk timestamps | Suspense placement, proxy/CDN buffering, compression |
| Cache | `Cache-Control`, cache hit ratio, origin request count | Cache policy and tag invalidation; coordinate with `nextjs-caching` |

Stop at the first layer that explains the user-visible delay. A large bundle that loads after the LCP element is not the LCP cause.

## Interpreting a delta

- Report median and range for lab runs, and the percentile plus window for field data.
- State the noise floor you observed. A 40 ms change with a 120 ms range is inconclusive.
- Separate first-visit and repeat-visit behaviour. A warm-cache benchmark can hide the cold path users actually hit.
- Separate the route under test from the rest of the site. A change that helps one route and regresses navigation is a trade-off, not a clean win.
- Report transfer size and request count, not only compressed bytes. Next.js 16 prefetching can issue more small requests with lower total transfer.
- Do not compare `next build` route-size tables across majors. Next.js 16 removed `size` and `First Load JS`; the old numbers measured different things.

## Report template

```
Claim:        LCP on /products/[slug] improved from 4.5 s to 2.4 s (mobile p75 lab)
Baseline:     commit abc123, Next.js 16.x, Turbopack build, local next start, 4x CPU, Slow 4G, cold cache
Change:       hero uses next/image preload + accurate sizes; source resized to 1600px; CDN cache TTL aligned
Result:       median 2.4 s, range 2.2-2.7 s over 5 runs; previous median 4.5 s, range 4.2-4.9 s
Guard:        INP unchanged within noise; CLS 0.02; route JS unchanged
Not measured: field p75 for the mobile segment; production CDN behaviour in APAC
Artefacts:    traces/abc123-product-mobile.json, lighthouse/abc123-product.json
Rollback:     revert image props and CDN rule; no data migration
```

## Version gates

- **Next.js 16.** Turbopack is the default for build and dev. A custom webpack config fails the default build; use `--webpack` or migrate. The build output no longer reports `size` or `First Load JS`.
- **Next.js 16.** `next experimental-analyze` exists from 16.1; the stable `next analyze` and `next analyze export` commands arrive in 16.4. Older versions need a webpack analyser or a module-graph alternative.
- **Next.js 16.** `next/image` deprecates `priority` in favour of `preload`. On 15 and earlier, `priority` is the API. A protocol written for one version must not be applied silently to the other.
- **Next.js 15.** `fetch` and Route Handler `GET` are not cached by default. A baseline captured on 14 may not represent a 15 or 16 cache state.
- **Next.js 16.** Prefetching is incremental and deduplicates layouts, producing more requests with lower total bytes. Record request count as well as transfer size.

## Sources

- Next.js, *How to upgrade to version 16* (last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-16
- Next.js, *useReportWebVitals* (last updated 2026-11-10; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/functions/use-report-web-vitals
- Next.js, *Production checklist* (last updated 2026-11-25; checked 2026-12-07): https://nextjs.org/docs/app/guides/production-checklist
- Next.js, *Optimizing package bundling* (last updated 2026-10-07; checked 2026-12-07): https://nextjs.org/docs/app/guides/package-bundling
- web.dev, *Web Vitals* (last updated 2024-10-31; checked 2026-12-07): https://web.dev/articles/vitals
- Chrome for Developers, *Lighthouse overview* (checked 2026-12-07): https://developer.chrome.com/docs/lighthouse/overview
