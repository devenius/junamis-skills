# Frontend performance measurement

## When to load this reference

Load when designing or reviewing a baseline: choosing field versus lab data, defining a segment, handling cache and bfcache, deciding run counts, or writing a report another engineer can reproduce.

## Field and lab

| Question | Field data | Lab data |
|---|---|---|
| Are users affected? | Yes, at p75 for a segment | No, it models one synthetic visit |
| Can the cause be reproduced? | Weakly; attribution is aggregated | Yes, with a trace and controlled environment |
| Did a change help users? | Decides the outcome | Explains the mechanism |
| What sample is needed? | Enough page views for the segment and window | At least three comparable runs |

Use both. A lab result without field context describes a synthetic visit; a field regression without a lab reproduction cannot be debugged.

## Core metrics

| Metric | Measures | Start | End | External good/poor boundary |
|---|---|---|---|---|
| LCP | Loading: largest image or text block in the viewport | Navigation start | Render of that element | 2.5 s / 4.0 s |
| INP | Responsiveness across the visit | User input | Next paint after handlers | 200 ms / 500 ms |
| CLS | Visual stability | Layout shifts during the page lifespan | — | 0.1 / 0.25 |
| TTFB | Server and network responsiveness | Navigation start | First byte | Diagnostic, not a Core Web Vital |
| FCP | First non-blank paint | Navigation start | First content paint | Diagnostic |

Boundaries are Google's published guidance checked 2026-12-08, assessed at p75. They are not project budgets. INP ignores one highest interaction for every 50 interactions on a page, then reports the p75 across page views.

## Segmentation

Segment before concluding. A site-wide p75 can pass while checkout fails.

- Route or template, not only the whole origin.
- Mobile versus desktop, and slow versus fast connection where sample allows.
- New versus returning, if caching or personalisation differs.
- Logged-in versus anonymous when the shell differs.
- Release or deploy window, to correlate with changes.
- Geography and CDN point of presence when latency is the suspect.
- Entry page versus navigated page for SPA soft navigations.

Report the sample size for each segment. A p75 from a handful of visits is an anecdote.

## Lab hygiene

1. Build the production artifact; dev servers add unbundled modules, HMR and debug code.
2. Serve over the same protocol and compression as production; a local static server without Brotli changes transfer time.
3. Use a cold cache and a fresh browser profile for first-load metrics; record warm loads separately.
4. Apply a stated CPU and network profile; unthrottled desktop hardware hides main-thread cost.
5. Fix the viewport, device scale factor and user agent.
6. Disable extensions and background sync; keep the machine otherwise idle.
7. Run at least three times, report the median and the spread, and keep raw traces.
8. Change one variable and keep a control build from the same commit.
9. Re-run the same route, not a different page that happens to use the component.

## Measurement pitfalls

| Pitfall | Effect | Mitigation |
|---|---|---|
| Dev build | Inflated JS and different splitting | Production build only |
| Warm cache | LCP looks better for repeat visitors | Cold profile; report warm separately |
| bfcache restore | Restored pages may not emit a new LCP | Exclude or label back/forward restores |
| Soft navigation | SPA route change is not a new document load | Use the framework's or RUM vendor's soft-navigation handling |
| Third-party variance | Ads, A/B tools and consent banners change per run | Record tag state; repeat with the tag blocked and allowed |
| LCP element changed | Different element wins after a layout edit | Re-identify the LCP element after each content change |
| Background tabs | Timers and rendering are throttled | Keep the tab foreground and visible |
| Coordinated omission in load tests | Tail latency under-reported | This is `testing-load` and `performance` territory, not page lab work |

## Report template

| Field | Content |
|---|---|
| Decision | What ships, changes or is accepted |
| Metric and segment | Metric, percentile, route, device, connection, locale |
| Target | Project budget with owner, or `unset` |
| Baseline | Value, date, commit, sample or run count, environment |
| Result | Value and delta, same method and environment |
| Cause | Phase or component attributed with evidence |
| Change | One variable and the predicted mechanism |
| Side effects | CLS, INP, bundle, accessibility, error rate |
| Status | `within`, `over`, `unmeasured`, `inconclusive` |
| Artifacts | Trace, report, bundle file, dashboard link, run command |

A result without method and environment is not evidence. Mark a delta inside run-to-run noise as `inconclusive` rather than a win.

## What good evidence looks like

- A trace or waterfall that names the LCP element and the phase that dominates.
- A bundle report that names the module or dependency responsible for growth.
- A field query with the exact segment, window and sample.
- A before/after pair from the same commit except the intended change.
- A statement of what was not measured: other routes, devices, locales or authenticated states.

## Sources

- Google, *Web Vitals* (last updated 2024-10-31): https://web.dev/articles/vitals — accessed 2026-12-08.
- Google, *Interaction to Next Paint (INP)* (last updated 2025-09-02): https://web.dev/articles/inp — accessed 2026-12-08.
- Google, *Optimize Largest Contentful Paint* (last updated 2025-03-31): https://web.dev/articles/optimize-lcp — accessed 2026-12-08.
- Google, *Cumulative Layout Shift (CLS)* (last updated 2023-04-12): https://web.dev/articles/cls — accessed 2026-12-08.
- Google, *Defining the Core Web Vitals metrics thresholds* (last updated 2025-05-07): https://web.dev/articles/defining-core-web-vitals-thresholds — accessed 2026-12-08.
- Google, *Introduction to Lighthouse* (last updated 2025-06-02): https://developer.chrome.com/docs/lighthouse/overview — accessed 2026-12-08.
- web.dev, *Why lab and field data can be different* (living article, checked 2026-12-08): https://web.dev/articles/lab-and-field-data-differences
