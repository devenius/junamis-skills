# Frontend performance failure modes

## When to load this reference

Load when a measurement is surprising, a fix did not move the metric, a change moved cost elsewhere, or a regression gate is producing noise.

## Diagnosis table

| Symptom | Likely cause | Confirm | Recovery |
|---|---|---|---|
| Lab score improved, field p75 flat | Different route, cache state or device mix | Segment both by route and device | Re-measure the affected segment; do not report a user win from lab alone |
| LCP did not move after image optimization | Discovery or render delay dominates, not download | Waterfall phase breakdown | Move the resource into the initial HTML, remove blocking work |
| LCP got worse after adding a hero animation | Animation delays the largest paint or shifts the element | Re-identify the LCP element and its paint time | Render the final frame earlier; avoid layout animation |
| CLS only on slow connections | Font swap or late ad insertion | Layout Shift sources with throttling | Match fallback metrics, reserve ad and banner slots |
| INP poor only on low-end devices | Long tasks and hydration on slower CPUs | CPU-throttled trace | Split tasks, defer widgets, reduce hydration scope |
| Bundle shrank, route slower | Shared chunk moved or a dependency duplicated | Per-route analyzer, network panel | Budget per route; deduplicate; verify the actual request graph |
| Cache hit ratio low after deploy | HTML references new hashes every build, or purge is wrong | CDN logs and response headers | Stabilize asset naming, fix purge and TTL policy |
| Repeat visits fine, first visits slow | Cached measurement or service worker | Fresh profile and cache disabled | Measure cold loads separately and fix first-load path |
| Fonts flash or text invisible | `font-display` or preload misuse | Block the font and inspect fallback | Choose swap behavior, subset, match metrics |
| Third-party tag causes layout shift | Injected banner or widget without reserved space | Block the tag and compare | Reserve the slot, defer, isolate or remove |
| Regression gate fails intermittently | Shared runner, noisy network, small sample | Compare runs and hardware | Stabilize the environment, use medians and evidence-based tolerance |
| Numbers cannot be reproduced | Missing commit, config, throttling or sample size | Check the report against the checklist | Re-run with a recorded method or mark unverified |

## Fix moved the cost

Performance work often trades one resource for another. Check the whole route before declaring success.

| Change | Possible new cost |
|---|---|
| Preload the hero image | Bandwidth competition with CSS or fonts |
| Split a bundle | Extra request and waterfall on slow connections |
| Defer a widget | Delayed functionality and a new loading state |
| Self-host a font | You own subsetting, caching and license compliance |
| Server-render more content | Origin latency and larger HTML |
| Add a performance beacon | Extra requests and main-thread work |
| Increase cache lifetime | Stale content and harder rollback |
| Add an image optimizer | Cache misses and per-request compute |

Re-measure the metric that was already acceptable, plus one shared route. A local win that regresses the checkout is not a win.

## Interpreting a regression

1. Confirm the same build, route, device profile and cache state.
2. Compare distributions; a single run is not a regression.
3. Check the release window and third-party changes.
4. Attribute to a phase with a trace or bundle report.
5. Check whether the LCP element or page composition changed; a content change invalidates the old baseline.
6. Record the finding even when the cause is external.

## Reporting blocked work

State:

- the route, metric and segment that could not be measured;
- the missing access, environment, sample or tool;
- what was measured instead and why it is only a proxy;
- the decision that remains open and who owns it.

Never fill a missing number with a plausible value. Never describe a lab run as a field result, and never claim a budget passed when only one route or one run was checked.

## Sources

- Google, *Why lab and field data can be different* (living article, checked 2026-12-08): https://web.dev/articles/lab-and-field-data-differences
- Google, *Web Vitals* (last updated 2024-10-31): https://web.dev/articles/vitals
- Google, *Debug layout shifts* (living article, checked 2026-12-08): https://web.dev/articles/debug-layout-shifts
- Google, *Optimize Interaction to Next Paint* (last updated 2025-09-02): https://web.dev/articles/optimize-inp
