# Frontend performance sources

## When to load this reference

Load when checking a metric boundary, an article date, a browser behavior or a version-dependent claim before citing it in a review or report.

## Primary measurement sources

| Source | Supports | Date |
|---|---|---|
| [Web Vitals](https://web.dev/articles/vitals) | Core Web Vitals definition, p75 assessment, thresholds, lifecycle | Last updated 2024-10-31 |
| [Interaction to Next Paint](https://web.dev/articles/inp) | INP definition, interaction grouping, outlier handling | Last updated 2025-09-02 |
| [Optimize Interaction to Next Paint](https://web.dev/articles/optimize-inp) | Long-task and interaction levers | Last updated 2025-09-02 |
| [Optimize Largest Contentful Paint](https://web.dev/articles/optimize-lcp) | LCP phases and loading levers | Last updated 2025-03-31 |
| [Cumulative Layout Shift](https://web.dev/articles/cls) | CLS scoring and causes | Last updated 2023-04-12 |
| [Debug layout shifts](https://web.dev/articles/debug-layout-shifts) | Identifying shift sources | Living article |
| [Why lab and field data can be different](https://web.dev/articles/lab-and-field-data-differences) | Field/lab divergence | Living article |
| [Lighthouse overview](https://developer.chrome.com/docs/lighthouse/overview) | Lab audit scope and limits | Last updated 2025-06-02 |

## Asset and delivery sources

| Source | Supports | Date |
|---|---|---|
| [Reduce JavaScript payloads with code splitting](https://web.dev/articles/reduce-javascript-payloads-with-code-splitting) | Route and dynamic splitting | Last updated 2018-11-05 |
| [Best practices for fonts](https://web.dev/articles/font-best-practices) | Subsetting, `font-display`, preload | Last updated 2022-10-04 |
| [Browser-level image lazy loading](https://web.dev/articles/browser-level-image-lazy-loading) | `loading="lazy"` behavior and LCP caveat | Last updated 2024-08-13 |
| [Prevent unnecessary network requests with the HTTP Cache](https://web.dev/articles/http-cache) | Cache headers and revalidation | Last updated 2018-11-05 |
| [Preload critical assets](https://web.dev/articles/preload-critical-assets) | Preload mechanics and overuse | Living article |
| [Learn Images](https://web.dev/learn/images) | Formats, responsive images, compression | Living course |
| [HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching) | Header semantics | Living document |

## Version statements used in this skill

- Core Web Vitals are assessed at p75, segmented by mobile and desktop. The published good/poor boundaries are LCP 2.5 s / 4.0 s, INP 200 ms / 500 ms, CLS 0.1 / 0.25.
- INP reports the p75 of page views after ignoring one highest interaction per 50 interactions on a page.
- React 19.3.1 is an authoring orientation point, not an installed-version claim. Confirm the app's React, framework, bundler and router before naming an API.
- Next.js, Vite, webpack and other framework or bundler behavior is version-specific. Read the installed documentation and config.
- Browser support for image formats, `fetchpriority`, `content-visibility`, bfcache and Speculation Rules varies. Verify the support matrix rather than assuming a baseline.

## How to use sources

1. Prefer the installed framework and bundler documentation for API behavior.
2. Use web.dev for metric definitions and measurement method, not as a guarantee about a specific site.
3. Record the access date when a page is a living document.
4. Treat a published threshold as external guidance; a project budget needs an owner.
5. When sources disagree, state both and gate advice on the tested behavior.

## Related authorities

- Measurement discipline and SLO framing: `performance`.
- Budget definition and CI gating: `performance-budgets`.
- React render and hydration behavior: `react-performance`, `react-rendering`.
- Next.js implementation: `nextjs-performance`, `nextjs-rendering`.
- Browser security for third-party scripts: `frontend-security`.
- RUM instrumentation: `observability`.

## Sources

All external pages linked in this reference were opened on 2026-12-08. The Date column above records the publisher's last-updated date where provided.
