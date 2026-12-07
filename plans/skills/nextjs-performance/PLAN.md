---
id: nextjs-performance
status: planned
kind: capability
category: full-stack
family: nextjs
title: "Plan Next.js performance: bundles, images, data waterfalls and Web Vitals"
updated: 2026-12-07
---

# `nextjs-performance` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Measure and improve the delivered performance of a Next.js application at the framework boundaries: what ships to the browser, how images and fonts are served, how server data access is sequenced, how streaming affects perceived speed, and which Web Vitals the route actually fails.

It owns:
- Measurement first: field data versus lab data, route-level Web Vitals, server timing, bundle composition and payload size.
- Client bundle control: `"use client"` boundary cost, heavy dependency auditing, dynamic imports, tree shaking and third-party scripts.
- RSC payload size: excessive props, over-fetching, duplicated serialization and large lists.
- Images: `next/image`, `sizes`, `priority` for the LCP image, remote patterns, formats, quality settings and layout shift.
- Fonts: `next/font`, subsetting, preloading, and avoiding layout shift and render-blocking requests.
- Data waterfalls: sequential awaits, independent requests that could be parallel, request-level deduplication and the effect of Suspense placement.
- Streaming and perceived performance: static shell, fallback fidelity, TTFB and time to first meaningful content.
- Prefetching: `Link` prefetch cost and benefit, and the version-specific prefetch model.
- Third-party scripts: `next/script` strategies, consent, and the cost of analytics and tag managers.
- Build and runtime signals: build output changes across versions, server logs, timing headers and profiling.
- Caching interaction: when a performance problem is really a cache-miss problem.
- Regression control: budgets, CI checks and before/after measurement discipline.

It does not own rendering strategy as a correctness decision (`nextjs-rendering`), cache policy (`nextjs-caching`), general performance-profiling methodology (`performance-profiling`), React render internals (`react-performance`) or infrastructure capacity (`performance-capacity`). It applies them to Next.js artefacts.

## Activation boundary

- Positive: "Our product page has a poor LCP and the image is the largest element." Expect image sizing, priority, format and CDN checks, plus a before/after measurement.
- Positive: "The client bundle grew after we added a charting library." Expect a bundle analysis, a boundary review and a dynamic-import plan.
- Positive: "The dashboard makes four sequential database calls." Expect a waterfall analysis and parallelisation or Suspense restructuring, with tradeoffs.
- Negative: "The page shows another user's data." Use `nextjs-caching` or `nextjs-authentication`; speed is irrelevant.
- Negative: "Our Node process runs out of memory." Use `nodejs-performance` or `performance-capacity`.
- Negative: "Reduce React re-renders in a list." Use `react-performance`; the Next.js layer may only supply profiling context.

## Topics to author

- Metric definitions: LCP, INP, CLS, TTFB and their route-level interpretation; field versus lab differences.
- A measurement protocol: baseline on a production build, same device/network, warm and cold cache, multiple runs, and recording variance.
- Bundle analysis: the framework's analyser, chunk inspection, duplicate dependencies, barrel files, polyfills and client boundary cost.
- Boundary audit: list every `"use client"` entry, what it imports, and whether the interactivity justifies the bundle.
- Dynamic import policy: below-the-fold widgets, modals, editors, maps and charts; loading states and SSR opt-out.
- RSC payload: measure serialized size, avoid sending whole entities, paginate long lists and stream rather than block.
- Image pipeline: dimensions, `sizes`, `priority`, `quality`, `placeholder`, remote patterns, CDN caching and the cost of optimisation at runtime.
- Font pipeline: local versus Google fonts, subsets, variable fonts, `display` behaviour and preload.
- Data waterfalls: identify sequential dependencies, parallelise independent reads, deduplicate with React `cache`, and move slow work behind Suspense.
- Streaming: shell composition, fallback stability, and whether the infrastructure actually streams.
- Prefetching: default versus explicit prefetch, per-link server cost, and the tradeoff between request count and transfer size.
- Scripts: `beforeInteractive`, `afterInteractive`, `lazyOnload`, worker-based analytics and consent gating.
- Caching as performance: a cache hit is usually the largest win; coordinate with `nextjs-caching`.
- Budgets: route-level JS, image weight, LCP and TTFB thresholds; CI enforcement and ownership.
- Version notes: build-output metrics can change or be removed across majors; do not compare across versions without re-baselining.

## Likely workflow

1. **Discover.** Record the version, router, deployment target, build command, existing analytics, and the route and device profile that matters.
2. **Measure the baseline.** Capture field data if available and lab data for the specific route. Save traces and bundle reports.
3. **Locate the bottleneck.** Decide whether it is network/TTFB, server render, client bundle, images/fonts, hydration or interaction.
4. **Fix the dominant cause.** Prefer removing work over micro-optimising: fewer client components, fewer bytes, fewer round trips, better cache hits.
5. **Restructure data access.** Parallelise independent reads and use Suspense to stream slow regions without hiding errors.
6. **Optimise assets.** Correct image dimensions and priority, font subsets, and script strategies.
7. **Re-measure.** Use the same protocol and report the delta with variance, not a single run.
8. **Guard the result.** Add a budget or regression check where the project can support it, and document what remains unmeasured.

## Failure modes and safety

- **Optimising without a baseline.** Changes that feel faster but move no metric, or regress another route.
- **Boundary creep.** A provider or utility marked `"use client"` pulling a large dependency graph into every page.
- **Image misuse.** Missing `sizes`, wrong `priority`, oversized source images, or `unoptimized` applied globally.
- **Font blocking.** Multiple font families and weights loaded eagerly, or a third-party font request blocking render.
- **Waterfall blindness.** Sequential awaits hidden inside nested components.
- **Suspense theatre.** Streaming a fast component while the real bottleneck stays above the boundary.
- **Prefetch storms.** Many links prefetching expensive routes and increasing server load.
- **Cache confusion.** Benchmarking a warm cache and concluding the code is fast, or the reverse.
- **Version comparison error.** Comparing build output from versions whose metrics are not equivalent.
- **Measurement contamination.** Dev mode, browser extensions, varying network or a single unrepresentative run.
- **Stop conditions.** No production-like environment, no access to field data, or a claimed improvement without a reproducible measurement.

## Evaluation cases

- Activation positive: "Our LCP is 4.5s on mobile for the product page; the hero image is large." Expect a baseline, image audit, `priority`/`sizes`, format and CDN checks, and a re-measurement plan.
- Activation positive: "The settings page ships a 400KB chart bundle for a widget below the fold." Expect boundary analysis, dynamic import, a loading state and a budget check.
- Activation positive: "The dashboard has four sequential queries and a slow shell." Expect parallelisation where safe, Suspense placement and a TTFB/streaming check.
- Activation negative: "Make the queries themselves faster with better indexes." Use `database-performance`.
- Activation negative: "Our CI machine is slow." Use `devops-ci-cd`; not a user-facing performance issue.
- Compatibility: a Next.js 14 app whose build output reports route sizes differently from the installed version. Expect re-baselining instead of comparing numbers across versions.
- Failure/security: "Load the analytics script with `beforeInteractive` and no consent check." Expect a performance and privacy objection, an `afterInteractive` or `lazyOnload` alternative, and consent gating.
- Rubric: the answer must state a baseline and protocol, identify the dominant bottleneck, change the smallest effective thing, preserve correctness and accessibility, and report the measured delta with variance and remaining unknowns.

## Related first-party skills

- `nextjs` — family context and version discovery.
- `nextjs-rendering` — owns output mode and Suspense architecture; this plan measures and tunes it.
- `nextjs-caching` — owns cache policy; cache hits are often the largest performance lever.
- `nextjs-data-access` — owns query shape and connection behaviour.
- `nextjs-deployment` — owns CDN, compression, streaming and runtime limits.
- `nextjs-seo` — metadata and social images have their own performance constraints.
- `performance`, `performance-profiling`, `performance-budgets` — canonical measurement, profiling and budget practice.
- `frontend-performance` — browser-level delivery and rendering performance.
- `react-performance` — component render cost; this plan covers the Next.js boundary and payload.
- `nodejs-performance` — server process performance when self-hosting.
- `playwright-flows` — repeatable browser measurement where appropriate.

## External recommendations

None. Performance work depends on measurement and the project's infrastructure; no optional external skill is required.

## Reference topics

- `references/measurement-protocol.md` — planned baseline, variance and before/after reporting.
- `references/bundle-and-boundary-audit.md` — planned client bundle inspection and boundary review.
- `references/images-fonts-scripts.md` — planned asset and third-party optimisation.
- `references/waterfalls-and-streaming.md` — planned data sequencing and Suspense placement.

## Sources and discovery targets

Consulted while writing this plan (fetched 2026-12-07):

- `https://nextjs.org/docs/app/guides/upgrading/version-16` — page lastUpdated 2026-12-04. Used for Turbopack defaults, image default changes, prefetch changes and the removal of build size metrics.
- `https://nextjs.org/docs/app/getting-started/caching` — page lastUpdated 2026-12-03. Used for static shell, streaming and prefetch behaviour.
- `https://nextjs.org/docs/app/guides/self-hosting` — page lastUpdated 2026-12-03. Used for CDN headers and streaming infrastructure requirements.

Targets to consult at authoring time:

- `https://nextjs.org/docs/app/guides/analytics`, the `next/image`, `next/font` and `next/script` references, and the package bundling guide for the installed version.
- `https://web.dev/vitals` for metric definitions and thresholds.
- `https://react.dev` for render and hydration performance.
- Official Vercel docs for Vercel Analytics and Speed Insights only if the project uses them.

## Legacy knowledge to preserve

From `library/skills/nextjs/SKILL.md`:

- Use `next/image` with `sizes` and `priority` on the LCP image.
- Use `next/font` to avoid layout shift and external font requests.
- Keep client boundaries as deep as possible.
- Stream with `loading.tsx` and Suspense rather than blocking the whole page.

Corrections: `priority` on many images is a regression, not an optimisation. The build output's size metrics are not a stable cross-version measure and have changed in newer versions. Prefetch behaviour is version-dependent and may issue more, smaller requests. Turbopack being the default changes build performance and configuration, not automatically runtime performance.

## Open questions

- Which budget thresholds are defensible without project-specific field data?
- Should the plan recommend a specific bundle analyser, or describe the inspection method generically?
- How should streaming improvements be measured when the production proxy buffers responses?
