---
name: nextjs-performance
description: "Measure and improve delivered Next.js performance at framework boundaries: Core Web Vitals, client bundles, RSC payload, images, fonts, scripts, data waterfalls, streaming and prefetching. Use when a route is slow or a bundle grew; starts from a production baseline and requires re-measurement rather than claiming unmeasured gains."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nextjs
  category: full-stack
  kind: capability
---

# Next.js performance

Next.js performance work is an evidence task. A route that looks heavy may be fast for users; a component that feels slow may be waiting on a cache miss, a font request or a proxy that buffers the response. The framework also changes the optimisation surface between majors, so an API that helped in Next.js 14 can be deprecated, renamed or removed in 16. Measure the installed version before recommending a change.

## Purpose and activation

Activate when the task is to:

- explain why a Next.js route misses LCP, INP, CLS or TTFB targets and reduce the measured cost;
- audit what ships to the browser after a client bundle or RSC payload grew;
- fix image, font or third-party-script delivery on a specific route;
- remove a server data waterfall or decide where a Suspense boundary belongs;
- validate that a proposed optimisation moved a named metric without regressing another route.

Outcome: a reproducible baseline, an attributed bottleneck, the smallest behaviour-preserving change, a re-measurement using the same protocol, and a regression guard or a stated measurement gap.

## When not to use

- **Rendering strategy is the question.** Whether a route should be static, dynamic, PPR or client-rendered belongs to `nextjs-rendering`; this skill measures the chosen mode.
- **Cache policy is the question.** Freshness, tags, revalidation and `use cache` semantics belong to `nextjs-caching`. Cache hits are often the largest win, so coordinate rather than duplicate.
- **Query shape or indexes are the question.** Use `nextjs-data-access` for query design and `database-performance` (planned) for database tuning.
- **The bottleneck is the Node process, memory or CPU capacity.** Use `nodejs-performance` or `performance-capacity` (planned).
- **The complaint is React render cost inside a client subtree.** Use `react-performance`; return here for route payload and delivery evidence.
- **The task is to set budgets or thresholds.** Use `performance` and `performance-budgets`; this skill consumes them.
- **Accessibility, correctness or security is the real defect.** Fix that first. Never trade semantics, authorization or CSP for a speed number.
- **No production-like build or no reproducible route exists.** Create the scenario first; do not optimise from a development build or an anecdote.

## Project discovery

Record these before editing:

| Area | What to capture |
|---|---|
| Versions | `next`, `react`, `react-dom`, Node, browser support and lockfile. Read the installed version, not the latest docs. |
| Build | Turbopack or webpack, `next build` command, output mode, deployment target and whether a CDN/proxy sits in front. |
| Router | App Router or Pages Router, `"use client"` entry points, Suspense/`loading.tsx` boundaries and any `cacheComponents` setting. |
| Route and scenario | Exact URL, device class, network profile, cache state and the user action that matters. Name one primary metric. |
| Evidence | Field RUM or CrUX, Lighthouse trace, bundle report, server timing and prior reviews. Record commit, window and environment. |
| Constraints | Production profiling approval, PII in traces, representative data, change freeze and rollback path. |
| Acceptance | Target metric or explicit `unset`, allowed variance, owner and the route that must not regress. |

If the project has no field data, say so. Lab data cannot prove an INP improvement because Lighthouse has no real interaction; use it for loading and layout, and label the gap.

## Workflow

1. **Turn the complaint into a measurement.** "The product page is slow" becomes "mobile LCP is 4.5 s at p75 on the production build for `/products/[slug]`, with a 1.2 MB hero image". Include route, build, commit and cache state.
2. **Capture a production baseline.** Build with the project's production command, serve it as close to production as possible, and run the scenario at least three times. Keep the median, range and raw trace or report. Do not baseline on `next dev`.
3. **Attribute the cost.** Separate TTFB/server render, network transfer, client bundle parse and execution, hydration, image/font discovery, and third-party work. Use a browser trace for user-visible latency and server logs/timing for render cost.
4. **Find the dominant cause.** Decide whether the route is slow because of a cache miss, a blocking server await, too much client JavaScript, an oversized LCP asset, render-blocking CSS/fonts, a script, or interaction work. "The bundle is big" is not a cause until it is on the critical path.
5. **Remove work before micro-optimising.** Fewer client components, fewer bytes, fewer round trips and better cache hits usually beat tuning. Keep client boundaries as deep as the interactivity allows.
6. **Restructure data and shell.** Parallelise independent reads, deduplicate request-scoped work, and put slow independent regions behind Suspense without hiding errors. Check that streaming actually reaches the browser.
7. **Fix assets and scripts.** Correct image dimensions, `sizes` and LCP preload; subset fonts; choose script strategies and consent gating. Verify each change against the baseline.
8. **Re-measure and guard.** Repeat the same protocol, report the delta with spread and remaining unknowns, and add a stable budget or regression check only where the project can maintain it.

### Measurement rules

- Field data answers "are users affected"; lab data answers "what in this build is slow". Report both when available and never present one as the other.
- Use the 75th percentile for Core Web Vitals, segmented by mobile and desktop. A single fast run is not a result.
- Record device, CPU throttling, network profile, browser, cache state and whether the run was cold or warm. Changing any of them invalidates a direct comparison.
- Prefer the production build and a production-like origin. A local `next start` without the CDN can still be useful, but label the missing layer.
- Save artefacts by commit: trace, bundle snapshot, Lighthouse JSON and the commands used. Delete or restrict traces that contain personal data.
- Treat a delta inside run-to-run variance as inconclusive. Do not round it into a win.

### Version gates

| Version or change | Consequence for this work |
|---|---|
| Next.js 16 | Turbopack is the default for `next dev` and `next build`. A custom webpack config fails the default build; use `--webpack` to opt out, or migrate the config. `turbopack` is top-level, not `experimental.turbopack`. |
| Next.js 16 | `next build` no longer prints `size` or `First Load JS`. Do not compare build tables across versions; re-baseline with a bundle analyser and real-route measurement. |
| Next.js 16 | `next experimental-analyze` is available from 16.1; the stable `next analyze` and `next analyze export` arrive in 16.4. Use the command that matches the installed minor; older projects need `@next/bundle-analyzer` with a webpack build or another module-graph inspection. |
| Next.js 16 | `next/image` deprecates `priority`; use `preload` for a known LCP image, or `loading="eager"` only to disable lazy loading. On 15 and earlier, `priority` remains the API. |
| Next.js 16 | Image defaults changed: `minimumCacheTTL` is 4 hours, `imageSizes` no longer includes 16, `qualities` defaults to `[75]`, local query strings need `localPatterns.search`, local-IP optimisation is blocked unless explicitly allowed, and `maximumRedirects` defaults to 3. |
| Next.js 16 | Prefetching is incremental and layout-deduplicated: expect more requests with lower total transfer. Measure request count and server cost, not only bytes. |
| Next.js 16 | `cacheComponents: true` replaces the experimental PPR, `dynamicIO` and `useCache` flags. Enabling it can surface uncached-data build errors; do not flip it as a performance flag. |
| Next.js 15 | `fetch` and Route Handler `GET` are not cached by default, and client router cache defaults changed. A cache-miss diagnosis must name the installed version. |
| Next.js 13–14 | App Router and Server Components exist, but streaming, caching, image and prefetch defaults differ. Use the installed docs and re-baseline after an upgrade. |

### Bottleneck to first check

| Symptom | First check | Likely smallest fix |
|---|---|---|
| LCP image is the largest element and starts late | Preload/eager state, `sizes`, source dimensions, format and CDN cache | Correct `sizes`, preload the real LCP image, serve an appropriately sized modern format, fix cache headers |
| High TTFB with a fast client | Server render logs, sequential awaits, cache status, proxy buffering | Cache the result where policy allows, parallelise independent reads, stream the shell |
| Route JS grows after adding a widget | Bundle analyser import chain and `"use client"` entries | Move static work to a Server Component, lazy-load optional UI, trim duplicate dependencies |
| Good lab LCP, poor field LCP | Field segment, device/network, CDN geography, cache hit rate | Measure the real segment; fix delivery or cache before changing component code |
| Page paints but interaction is slow | Long tasks, hydration and third-party scripts | Split hydration with Suspense, reduce client work, defer scripts; confirm with a trace |
| Layout jumps as content arrives | Suspense fallback dimensions, image dimensions, font swap | Reserve space, match skeleton size, use `next/font` fallback metrics |
| Fast warm run, slow first visit | Cold cache and build-time prerender path | Re-test cold; distinguish cache-miss cost from code cost |

### Bundles, boundaries and payload

- List every `"use client"` entry and what it imports. A provider, date library or icon barrel at the root can put the same dependency in every route.
- Inspect the route's initial client graph, duplicate versions, barrel imports and polyfills. Prefer a server-rendered result over shipping a library that only formats markup.
- Lazy-load UI that is not needed for the first interaction: modals, editors, maps, charts and below-the-fold widgets. Add a real loading state and verify the extra request does not delay critical UI.
- Measure the RSC payload as well as JavaScript. Passing whole entities, large arrays or duplicated serialised data sends bytes to the browser even when no client component renders them.
- Keep the static shell meaningful. Move slow independent work behind Suspense, but do not stream a trivial component while the actual bottleneck remains above the boundary.
- A custom loader or client-only widget can make the bundle look smaller while moving the cost to a later request. Count total bytes and requests for the user journey.

### Images, fonts and scripts

- Give every image intrinsic dimensions or a positioned `fill` container. Use `sizes` when CSS makes the image responsive; without it the browser may download a viewport-width candidate.
- Preload one LCP image, not every image. Multiple preloads compete for bandwidth. On Next.js 16 use `preload`; on earlier versions use `priority`; verify the emitted `<link>` and the actual LCP element.
- Serve remote images only through specific `remotePatterns` or a trusted loader. Avoid global `unoptimized`; it removes the framework's resizing and format negotiation.
- Use `next/font` for self-hosting, subsetting and fallback metrics. Load only the families, weights and axes the design uses; a second family is another request.
- Choose script strategy by need: `beforeInteractive` only for critical consent/bot scripts in the root layout, `afterInteractive` for analytics/tag managers, `lazyOnload` for chat and social widgets. Gate non-essential scripts on consent.
- A third-party tag manager can add more scripts than the app itself. Audit the network waterfall and the main-thread cost, not only the initial tag.

### Waterfalls and streaming

- Sequential awaits are the common server-side waterfall. Start independent promises together and await them with `Promise.all`; use `Promise.allSettled` when partial failure is acceptable.
- Use React `cache` for request-scoped deduplication of ORM/database reads, and the framework's request memoisation for identical `fetch` calls. Deduplication is not a cross-request cache.
- Preload data before a blocking check when the component will render, then reuse the same memoised request. Do not start speculative work with side effects.
- Place Suspense close to the slow access so the shell keeps useful content. A `loading.tsx` high in the tree gives a full-page skeleton and can hide granular streaming.
- Check the HTTP contract: once the first chunk is sent the status code is committed, so a mid-stream `notFound()` cannot become a 404. Put existence checks before the boundary where a real 404 matters.
- Verify streaming through the real proxy or CDN. `X-Accel-Buffering: no` helps nginx, but load balancers, compression and serverless response modes can still buffer. Use a timed chunk reader, not a single `curl` total.
- Keep LCP elements outside Suspense where possible. A hero image inside a boundary waits for the swap even if it is preloaded.

## Correctness, accessibility, security and operations

**Correctness.** Preserve rendered output and data semantics. After a boundary or caching change, test direct load, client navigation, reload, error and empty states. Confirm that deduplication does not leak one user's data into another request and that a streamed error still reaches the nearest error boundary.

**Accessibility.** Performance work must not remove semantics, focus management or announcements. Skeletons need accessible loading states; deferred widgets need keyboard access and focus handling; layout-shift fixes must not hide content from assistive technology. Respect reduced motion when adding transitions.

**Security.** Traces, bundle reports and RSC payloads can contain tokens, personal data, internal URLs and source. Collect the minimum and restrict access. Do not weaken CSP, Trusted Types, authorization or rate limits for speed. Image allowlists and script consent are security controls, not only performance settings.

**Operations.** Define rollback before release. Monitor the field metric and error rate after deploy, not only a synthetic run. Keep budgets version-pinned; a flaky gate gets disabled. Record CDN, compression and cache configuration because they change the measured result.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Optimising without a baseline | Stop, reproduce the route on a production build, capture field or lab evidence, then restart at attribution |
| Comparing build output across majors | Discard the comparison; re-baseline with a bundle analyser and route metrics on the installed version |
| Measuring in development | Rebuild for production, repeat the scenario, discard the development numbers |
| Boundary creep from a provider or utility | Move the boundary down, split the provider, remove the heavy import from the root graph, re-measure route JS |
| Preloading many images | Keep preload for the single LCP candidate; lazy-load the rest and verify the emitted links |
| Missing `sizes` on a responsive image | Add breakpoint-accurate `sizes`, check the chosen `srcset` candidate and total image bytes |
| `unoptimized` applied globally | Restore optimisation, handle SVGs/GIFs individually, and check remote allowlists |
| Suspense theatre | Move the boundary to the real bottleneck or fix the data access; do not report streaming as a win if TTFB is unchanged |
| Prefetch storm | Measure request count and origin load; disable or narrow prefetch on expensive links |
| Benchmarking a warm cache | Re-run cold and warm, label both, and do not attribute cache behaviour to code |
| Improvement claimed from one run | Repeat at least three times, report median and range, mark a delta inside noise inconclusive |
| Blocked or unverified work | State the missing environment, approval or field data and what remains unknown |

## Verification and completion criteria

Use project-native commands and keep evidence:

- Build: the production build command; record Next.js, React, bundler and output mode.
- Bundle: `next experimental-analyze` (16.1–16.3) or `next analyze` (16.4+), or the webpack analyser; record compressed size, route scope and largest import chains.
- Lab: Lighthouse or a browser trace for the named route; record run count, device, throttling and cache state.
- Field: RUM or CrUX query for the same route and segment; record window and percentile.
- Streaming: timed chunk reader through the real proxy/CDN; record TTFB and first meaningful content.
- Behaviour: focused functional tests, then the project's full test, type-check and accessibility checks.
- Regression: an existing budget or gate observed on a real run, or a labelled proposal that has not run.

Complete when:

- the baseline and result use the same route, build, device and cache state;
- the cost is attributed to a layer and a specific request, chunk or asset;
- one change explains the delta, with spread and a stated noise floor;
- correctness, keyboard access, announcements and layout stability are unchanged or re-approved;
- the report names remaining bottlenecks, rollback and unverified environments;
- no metric, benchmark or check is invented or claimed as run without evidence.

## Related first-party skills

Load only what the task needs; this capability is usable without the rest of the family.

- `nextjs` — family context and version discovery.
- `nextjs-rendering` — output mode, PPR/Cache Components and Suspense architecture; this skill measures and tunes the result.
- `nextjs-caching` — cache policy, tags and revalidation; a cache hit is often the largest lever.
- `nextjs-data-access` — query shape, connection behaviour and request-scoped deduplication.
- `nextjs-deployment` — CDN, compression, streaming infrastructure and runtime limits.
- `nextjs-seo` — metadata, social images and crawler behaviour with their own performance constraints.
- `performance` and `performance-budgets` — metric definitions, thresholds and budget practice.
- `performance-profiling` (planned) — generic profiling methodology when the cost is outside Next.js boundaries.
- `react-performance` — component render and commit cost after the route payload is understood.
- `frontend-performance` (planned) — browser-level delivery and rendering outside the framework.
- `nodejs-performance` — server process cost when self-hosting.
- `playwright-flows` (planned) — repeatable browser measurement where the project has it.

## External recommendations

None. Performance work depends on measurement and the project's infrastructure, and no optional external skill is required. Do not load a vendor performance skill unless the user explicitly opts in, its licence is checked and its version matches the installed platform.

## Sources

- Next.js, *How to upgrade to version 16* (page last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-16
- Next.js, *Image Component* (page last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/components/image
- Next.js, *Font Module* (page last updated 2026-11-23; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/components/font
- Next.js, *Script Component* (page last updated 2026-11-23; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/components/script
- Next.js, *Optimizing package bundling* (page last updated 2026-10-07; checked 2026-12-07): https://nextjs.org/docs/app/guides/package-bundling
- Next.js, *How to lazy load Client Components and libraries* (page last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/guides/lazy-loading
- Next.js, *Streaming* (page last updated 2026-12-01; checked 2026-12-07): https://nextjs.org/docs/app/guides/streaming
- Next.js, *Fetching Data* (page last updated 2026-09-01; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/fetching-data
- Next.js, *Caching* (page last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/caching
- Next.js, *useReportWebVitals* (page last updated 2026-11-10; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/functions/use-report-web-vitals
- Next.js, *Production checklist* (page last updated 2026-11-25; checked 2026-12-07): https://nextjs.org/docs/app/guides/production-checklist
- web.dev, *Web Vitals* (page last updated 2024-10-31; checked 2026-12-07): https://web.dev/articles/vitals
- Chrome for Developers, *Lighthouse overview* (checked 2026-12-07): https://developer.chrome.com/docs/lighthouse/overview

Version-dependent note: build output, image defaults, prefetch behaviour, caching defaults and framework APIs change by major. Re-check the installed version before applying an API or claiming a result.

## Reference map

- `references/measurement-protocol.md` — baseline design, field versus lab, metric attribution, run sheet and delta report. Load when planning or defending a measurement.
- `references/bundle-and-boundary-audit.md` — analyser setup, boundary inventory, RSC payload and lazy-load decision rules. Load when bytes or client boundaries are the suspect.
- `references/images-fonts-scripts.md` — LCP image, responsive `sizes`, format/quality defaults, font and third-party script checklists. Load for asset delivery work.
- `references/waterfalls-and-streaming.md` — sequential awaits, parallel fetches, Suspense placement, streaming verification and prefetch trade-offs. Load for server-side latency or perceived-speed work.
- `references/sources.md` — verified version register, citations and discovery commands. Load when a claim depends on a Next.js version or date.
