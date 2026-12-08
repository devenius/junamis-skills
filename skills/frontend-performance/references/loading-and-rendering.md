# Loading, rendering and interaction

## When to load this reference

Load when a metric is located in the loading or rendering path and the task is to choose a lever: LCP discovery, SSR and hydration, main-thread work for INP, or layout stability for CLS.

## LCP anatomy

LCP ends when the largest viewport element finishes rendering. Four phases explain most delays:

| Phase | What happens | Typical evidence | Levers |
|---|---|---|---|
| Time to first byte | Request reaches the origin and returns HTML | Server timing, CDN logs, TTFB | Cache HTML at the edge, cut origin work, stream the shell |
| Resource load delay | The browser has not started fetching the LCP resource | Waterfall gap between HTML and image request | Discover it in the initial HTML, `preload`, avoid client-only rendering |
| Resource load duration | Download and decode | Size, format, connection | Resize, modern format, compression, CDN, `fetchpriority` |
| Element render delay | Resource is ready but paint is blocked | Render-blocking CSS, fonts, JS, invisible until hydration | Remove blocking work, reserve space, avoid hiding the hero |

Rules that survive framework changes:

- The LCP element must exist in the initial HTML, or be rendered by code that runs before the first paint. A client-only hero is a discovery problem, not a download problem.
- Preload only the actual LCP resource. Preloading several candidates competes for bandwidth; re-identify the element after responsive or content changes.
- Do not lazy-load above-the-fold media. `loading="lazy"` on the hero delays discovery.
- `fetchpriority="high"` can help one clearly identified critical resource; it does not fix a late request.
- Remove render-blocking third-party CSS and synchronous scripts from the critical path.
- Keep text visible while a font loads; a hidden hero is not an LCP improvement.

## Rendering strategy

| Strategy | Strength | Cost to watch |
|---|---|---|
| Static generation | Fast HTML and cacheable at the edge | Staleness; per-request personalisation needs a different path |
| Server rendering | Content in the first response | Origin and data latency; hydration cost |
| Streaming SSR | Early shell, progressive content | Metadata and status constraints; late content can move LCP |
| Client rendering | Simple hosting | Blank shell, late discovery, poor LCP without a server-rendered fallback |
| Islands or partial hydration | Less JavaScript per page | Boundary complexity; shared state across islands |
| Incremental or revalidated static | Cache plus freshness | Revalidation storms and stale shells |

Choose rendering for the user-visible outcome, then measure. Framework-specific behavior belongs to `nextjs-rendering`, `react-rendering` or the detected framework skill.

## Hydration and interactivity

Hydration attaches behavior to server-rendered HTML. It can hurt both INP and CLS.

- Keep the initial island small; hydrate interactive regions, not the whole page, where the framework supports it.
- Server and client output must match. A mismatch can discard DOM, reset input and shift layout.
- Avoid reading browser-only values during the first render; defer them to an effect or a client-only boundary.
- Defer non-critical widgets until visible, idle or interaction. A deferred widget must still have a stable placeholder.
- Do not block the main thread with analytics, consent or experimentation code before the page is interactive.
- Test a slow device profile; a fast laptop can hide hundreds of milliseconds of hydration.

React 19.3.1 is an orientation point, not an installed version. Confirm the app's React and framework versions before using a concurrent feature, Suspense behavior or server-component boundary.

## INP

INP observes the latency from input to the next paint. Long tasks and large synchronous updates dominate.

| Cause | Symptom in a trace | Lever | Risk |
|---|---|---|---|
| Long event handler | One task spans input and paint | Split work, yield, move computation off the critical path | Breaking atomic UI updates |
| Large state update | Render phase dominates after input | Narrow the update, defer non-urgent results, virtualize lists | Stale UI if not marked |
| Hydration still running | Early interactions queue behind startup | Shrink and defer hydration | Placeholder interaction gaps |
| Third-party script | Task attributed to vendor frame or script | Defer, self-host, sandbox or remove | Vendor contract and consent |
| Layout or style thrash | Forced reflow inside a handler | Batch reads and writes, avoid repeated measurement | Visual differences |
| Excessive animation | Continuous main-thread work | Animate transform and opacity, respect reduced motion | Design intent |

Guidance:

- Yield to the browser between chunks of work instead of holding one long task.
- Use the framework's transition or deferred-value primitive only after checking the installed version and the actual behavior.
- Keep feedback immediate: show pressed or pending state before expensive work.
- Measure the interaction that users repeat, not only the first click.

## CLS

CLS accumulates unexpected layout shifts. Reserve space and avoid inserting content above what the user is reading.

| Source | Fix |
|---|---|
| Images and video without dimensions | Set intrinsic `width`/`height` or an aspect ratio |
| Ads, embeds and iframes | Reserve a fixed slot; load inside it |
| Web fonts with different metrics | Match fallback metrics, subset, use `font-display` |
| Banners, cookie notices and promos | Reserve space or overlay without moving content |
| Late data in a list or table | Skeleton with final dimensions; stable row heights |
| Animation of layout properties | Animate transforms instead of top, left, width or height |
| Client-only content above the fold | Render a stable placeholder in the initial HTML |

A shift caused by a user interaction within 500 ms is excluded from CLS, but it can still feel broken. Treat unexpected movement as a usability defect even when the metric ignores it.

## Choosing a lever

1. Name the phase from evidence, not from the metric alone.
2. Prefer removing work over moving it; a smaller bundle beats a faster parser.
3. Prefer server-rendered content over a client-side fetch that starts after hydration.
4. Prefer a stable layout over a cosmetic skeleton that changes size.
5. Check the shared component's other routes before declaring the change safe.
6. Predict the effect and verify with the same measurement; if the prediction fails, the cause was wrong.

## Sources

- Google, *Optimize Largest Contentful Paint* (last updated 2025-03-31): https://web.dev/articles/optimize-lcp — accessed 2026-12-08.
- Google, *Optimize Interaction to Next Paint* (last updated 2025-09-02): https://web.dev/articles/optimize-inp — accessed 2026-12-08.
- Google, *Cumulative Layout Shift (CLS)* (last updated 2023-04-12): https://web.dev/articles/cls — accessed 2026-12-08.
- Google, *Preload critical assets to improve loading speed* (living article, checked 2026-12-08): https://web.dev/articles/preload-critical-assets
- MDN, *Web performance* guide (living document, checked 2026-12-08): https://developer.mozilla.org/en-US/docs/Web/Performance
