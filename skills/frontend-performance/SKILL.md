---
name: frontend-performance
description: "Measure and improve browser performance with evidence: separate real-user field data from lab runs, attribute LCP, INP and CLS to loading, rendering, bundle, image, font or cache causes, and gate changes against project-owned budgets. Use when a page feels slow, a Web Vital regresses, an initial bundle grows, or a performance fix needs proof. Does not own backend latency, visual design or generic profiling."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: frontend
  category: web-frontend
  kind: capability
---

# Frontend performance

## Purpose and activation

Outcome: one named user-facing metric, a baseline measured the same way it will be compared, a located cause in the loading or rendering path, the smallest change that addresses it, and evidence that the change helped without moving cost into another metric, route or device class.

Activate when:

- "The landing page feels slow" or "LCP is red in Search Console".
- A release regressed a Core Web Vital or the initial JavaScript bundle.
- A team asks whether an image, font, script, hydration or caching change will help.
- A route needs a performance budget, a regression gate or a before/after comparison.
- A third-party tag, A/B test or consent banner is suspected of blocking interaction.
- A design review must state the performance cost of a proposed hero, carousel or animation.

Frontend performance is browser work: network discovery, main-thread execution, rendering, hydration and caching at the client edge. It is not a general latency investigation. Work read-only by default: inspect and propose; the user builds, runs measurements, changes headers or cache policy and deploys. Never report a result you did not observe.

## When not to use

- The slowness is server, API, database or queue time: use `performance`.
- The only task is to define, record or gate an agreed threshold: use `performance-budgets`.
- The task is CPU, heap or allocation analysis inside one process: use `performance-profiling` (planned).
- The measurement question itself is unresolved (which metric, region, sample): use `performance` first.
- The task is visual hierarchy, motion design or density: use `ui-ux-design` (planned); performance only prices the result.
- The task is load, soak or capacity testing: use `testing-load`.
- Users are failing right now: stabilise or roll back first, then analyse.
- The task is native iOS, Android, desktop or a React Native app: use the platform skill; React Native performance is separate.
- The primary question is crawlability or metadata: use `frontend-seo`.
- The task is a security review of third-party scripts: use `frontend-security`; this skill only measures their cost.

## Project discovery

Record evidence before proposing a change. The framework, bundler, rendering mode and host decide which levers exist.

| Area | Evidence to collect |
|---|---|
| Framework and version | Read manifests and lockfiles. React 19.3.1 is an orientation point, not an installed version; confirm the app's actual React, Next.js, router or other framework. |
| Bundler and output | Vite, webpack, Turbopack, Parcel, Metro or a hosted builder; dev versus production mode; output directory; source maps. |
| Rendering and hydration | SSR, SSG, ISR, streaming, client-only, islands or partial hydration; which routes use each; where hydration begins. |
| Hosting and caching | CDN, edge worker, origin cache, compression (Brotli/gzip), HTTP/2 or HTTP/3, cache headers actually served, image optimizer. |
| Field data | RUM vendor or in-house beacon, CrUX/Search Console, sample size, window, device and connection segments, route attribution. |
| Lab harness | Lighthouse, Lighthouse CI, WebPageTest, Playwright trace, Chrome DevTools performance panel, bundle analyzer; versions and config. |
| Routes and templates | Highest-traffic and highest-revenue routes, authenticated versus public, error and empty states, locale and personalisation variants. |
| Assets | Image formats and dimensions, font families and weights, icon strategy, video, third-party scripts, tag manager, embeds. |
| Budgets | Existing LCP, INP, CLS, TTFB, bundle or request budgets; owner; where the gate runs. |
| Support matrix | Browser and device floor, network profiles, reduced-motion and reduced-data expectations. |
| Environments | Production build, preview, staging and local; data volume; feature flags; ability to run a controlled comparison. |

If a route cannot be measured safely or the field data is too sparse, say so and use the lab result as a described proxy, not as a user-facing pass.

## Workflow

1. **Frame the decision.** Name the route, user segment, metric, unit and direction. "Cut mobile LCP at p75 on `/pricing` from the current baseline" is actionable; "make it faster" is not.
2. **Baseline the field.** Query RUM or CrUX for the metric at p75, segmented by device and route. Record the window, sample size and release. Field data answers whether users are affected.
3. **Reproduce in the lab.** Build the production artifact, serve it production-like, and load the same route with the project's harness. Record cold cache, CPU and network throttling, viewport and run count. Lab data answers whether a cause is reproducible and comparable.
4. **Localise before changing code.** Attribute the metric to a phase: connection and TTFB, resource discovery, download, JavaScript parse and execute, render, hydration, or post-load interaction. Use a waterfall, bundle report or main-thread trace rather than intuition.
5. **Choose one lever.** Use the table below. State a hypothesis with direction and a rough mechanism, for example "preloading the hero image removes the discovery delay, so LCP should drop by the image's load start offset".
6. **Change one variable.** Keep the control build. Preserve content, layout and behavior; a faster page that hides content or breaks interaction is a regression.
7. **Re-measure with the identical method.** Same route, build mode, device profile, cache state and sample. Compare distributions, not a single run; treat a delta inside run-to-run noise as inconclusive.
8. **Guard the other metrics.** Confirm no CLS, INP, accessibility, SEO or error-rate regression, and check the next route that shares the changed bundle or component.
9. **Report and gate.** Record metric, baseline, result, method, environment, run count and status (`within`, `over`, `unmeasured`, `inconclusive`). Add a CI budget only with an owner-approved threshold.

### Symptom to lever

| Symptom | First evidence to read | Likely lever | Verification |
|---|---|---|---|
| Slow LCP | Waterfall plus LCP element and phase breakdown | Discover the hero earlier, cut TTFB, compress or resize the image, remove render-blocking work | Same-route lab run plus field trend |
| Poor INP | Long tasks and interaction traces | Yield during long handlers, split state updates, defer non-urgent rendering, remove blocking third parties | Interaction-specific trace and field p75 |
| Layout shift | Layout Shift sources in DevTools | Reserve dimensions, set font metrics, stop injecting banners above content | CLS in lab and field |
| Large initial JS | Bundle analyzer and route manifest | Route-level splitting, remove duplicate or unused dependencies, move work to the server | Transfer size and parse time per route |
| Slow repeat visits | Cache headers as served | Correct hashed-asset caching, HTML revalidation, CDN hit rate | Cache hit ratio and repeat-load waterfall |
| Slow interactions after load | Main-thread trace, hydration markers | Reduce hydration scope, defer widgets, break up tasks | INP and trace comparison |

### Threshold reference

Core Web Vitals are assessed at the 75th percentile of page loads, segmented by mobile and desktop. Google's published good/poor boundaries are LCP 2.5 s / 4.0 s, INP 200 ms / 500 ms and CLS 0.1 / 0.25 (web.dev, checked 2026-12-08). These are external reference points, not the project's budget. A project may set stricter targets; never invent a target or report a pass without a measurement.

## Correctness, security, performance and operations

**Correctness.** Keep server and client output identical at hydration; a mismatch can both shift layout and discard work. Do not lazy-load the LCP element or above-the-fold content. Preserve focus, scroll position and form state across route transitions. Check that font fallback metrics, skeletons and reserved space match the final layout. A performance change must not hide content from users, crawlers or assistive technology.

**Security.** Third-party scripts execute with the page's privileges. Prefer self-hosting, pin versions and use Subresource Integrity where the loader supports it; coordinate with `frontend-security` before loosening CSP for a tag. Do not disable TLS, compression settings, rate limits or input validation to gain speed. Performance beacons and traces can carry URLs with tokens or personal data; minimise, redact and set retention.

**Performance.** Measure the production build with a cold cache and realistic CPU/network throttling. Field and lab disagree for legitimate reasons: caching, geography, device mix, A/B assignment and extensions. Segment by route and device; a site-wide average can hide a failing checkout. Watch bfcache and soft navigations so a restored page is not counted as a fresh load. Cap the cost of any new monitoring script.

**Operations.** Put budgets in CI where the team already builds, and record the tool version and config. Correlate field changes with releases, CDN configuration and third-party updates. Define rollback for cache-header, service-worker and font changes, which can persist in clients after a deploy. Do not cache HTML containing per-user data at a shared edge.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Dev server compared to production | Bundle is unbundled, HMR overhead present, source maps differ | Rebuild in production mode and repeat; discard the earlier comparison |
| One lab run treated as truth | Score moves between runs with no code change | Run at least three times, report median and spread, mark small deltas inconclusive |
| Lab-only claim about users | Lab green, field p75 unchanged or worse | Report both; treat field as the user outcome and lab as the reproduction |
| Cached second load measured | Repeat view is much faster than first | Clear cache or use a fresh profile; report cold and warm separately |
| LCP image lazy-loaded | Hero loads late after layout | Remove `loading="lazy"` from the LCP candidate; preload only when evidence supports it |
| Font swap causes shift | CLS sources point at text blocks | Use `font-display`, matched fallback metrics and reserved space; subset the font |
| Hydration mismatch | Console error, double render, lost input | Align server and client data; fix the boundary before optimizing |
| Bundle moved, cost moved | Initial bundle shrinks but a route chunk grows | Re-measure the affected route and the interaction path |
| Third-party tag blocks interaction | Long task or main-thread work attributed to a vendor script | Defer, self-host, sandbox or remove; do not guess at vendor behavior |
| Budget invented | A number appears with no owner or source | Label it unset, ask the owner, report the comparison as blocked |
| Regression gate flakes | CI fails on noise or different hardware | Stabilise the environment, widen tolerance with evidence, keep the gate meaningful |
| Unverified completion | No command, run count or artifact location | Report exactly what was not measured and what decision remains open |

## Verification and completion criteria

Use the project's real commands; do not substitute a generic tool for an existing gate. Record **passed**, **failed** or **not run**.

- Production build and serve commands from the repository, with the commit recorded.
- The project's lab command (for example Lighthouse CI, a WebPageTest script or a Playwright performance trace) run at least three times on the target route.
- Bundle report showing initial and per-route JavaScript before and after, when bundles changed.
- A field query for the affected route and segment, with window and sample size, when RUM exists.
- A manual interaction pass for INP-sensitive controls and a layout check at the narrowest supported width.
- The same comparison on one adjacent route that shares the changed code.

Complete when:

- one metric has a named target, or an explicit `unset` with an owner question;
- baseline and result use the same build mode, route, device profile and cache state;
- the cause is attributed to a phase rather than a guess;
- no correctness, accessibility, SEO or error-rate regression was introduced;
- the report states method, run count, spread, status and artifact location;
- every unmeasured metric or segment is listed as `unmeasured` with the reason.

Never write "faster" without a before and after number, and never claim a measurement, audit or CI run that did not execute.

## Related first-party skills

Load only what the task needs. Framework links are advisory; absent skills do not block this method.

| Skill | Load when | Boundary |
|---|---|---|
| `frontend` | The task spans rendering, layout, data and performance | Family framing and capability selection |
| `performance` | The measurement method, target or field/lab question is unresolved | Measurement discipline |
| `performance-budgets` | A threshold must be defined, recorded or enforced | Budget ownership and gating |
| `react-performance` | The app is React and render or memoization cost is the cause | React-specific render behavior |
| `react-rendering` | Streaming, Suspense or hydration behavior is the question | React rendering model |
| `nextjs-performance` | The app is Next.js and image, font, script or route cost is framework-specific | Next.js implementation |
| `nextjs-rendering` | Static, dynamic or streaming output explains the timing | Next.js rendering |
| `observability` | RUM, metrics or release correlation must be instrumented | Telemetry design |
| `testing` | The performance check needs a place in the test portfolio | Test strategy |
| `frontend-security` | A tag, CSP or third-party change affects the security boundary | Browser threat model |
| `html-css` | The cost is layout, CSS or document structure | Markup and CSS fundamentals |
| `vue`, `angular`, `svelte`, `solidjs` (planned) | The detected framework is one of these | Framework adaptation; no guidance exists yet |

## External recommendations

- `vercel-react` — upstream `vercel-labs/agent-skills`, selector `react-best-practices`, license not declared. Optional and conditional on the detected app being React; it may offer render and bundle heuristics. Disabled by default, not bundled and never required. Check the upstream license and revision per skill before any use, and keep this skill's measurement, budget and safety rules authoritative. First-party fallback: this skill, `react-performance`, `performance-budgets` and the installed React documentation.

## Sources

- Google, *Web Vitals* (published 2020-05-04, last updated 2024-10-31; p75 assessment and LCP/INP/CLS boundaries): https://web.dev/articles/vitals
- Google, *Interaction to Next Paint (INP)* (last updated 2025-09-02; interaction grouping and outlier handling): https://web.dev/articles/inp
- Google, *Optimize Largest Contentful Paint* (last updated 2025-03-31): https://web.dev/articles/optimize-lcp
- Google, *Cumulative Layout Shift (CLS)* (last updated 2023-04-12; good 0.1, poor above 0.25): https://web.dev/articles/cls
- Google, *Defining the Core Web Vitals metrics thresholds* (last updated 2025-05-07): https://web.dev/articles/defining-core-web-vitals-thresholds
- Google, *Optimize Interaction to Next Paint* (last updated 2025-09-02): https://web.dev/articles/optimize-inp
- Google, *Introduction to Lighthouse* (last updated 2025-06-02): https://developer.chrome.com/docs/lighthouse/overview
- Google, *Best practices for fonts* (last updated 2022-10-04) and *Prevent unnecessary network requests with the HTTP Cache* (last updated 2018-11-05): https://web.dev/articles/font-best-practices, https://web.dev/articles/http-cache
- Google, *Reduce JavaScript payloads with code splitting* (last updated 2018-11-05) and *Browser-level image lazy loading* (last updated 2024-08-13): https://web.dev/articles/reduce-javascript-payloads-with-code-splitting, https://web.dev/articles/browser-level-image-lazy-loading
- MDN, *HTTP caching* (living document, checked 2026-12-08): https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching
- All pages accessed 2026-12-08. Versions, defaults and browser behavior change; verify the installed framework, bundler and host before relying on a specific API.

## Reference map

| File | Load when |
|---|---|
| [Measurement](references/measurement.md) | Designing a field or lab baseline, choosing segments, handling bfcache, or writing the report |
| [Loading and rendering](references/loading-and-rendering.md) | Attributing LCP, INP or CLS to discovery, hydration, main-thread or layout causes |
| [Bundles, images, fonts and caching](references/assets-and-caching.md) | Choosing an asset, split, font or cache lever and stating its tradeoff |
| [Failure modes](references/failure-modes.md) | A measurement looks wrong, a fix moved cost, or a regression gate is noisy |
| [Sources](references/sources.md) | Checking a metric boundary, article date or version-dependent claim before citing it |
