# Next.js performance sources and version register

## When to load this reference

Load when a performance claim depends on a specific Next.js or React version, when build output or defaults differ from an older guide, or when you need the exact official source behind an API recommendation.

## Discovery commands

Confirm the installed project rather than the latest documentation:

```bash
node -p "require('next/package.json').version"
node -p "require('react/package.json').version"
node -p "require('react-dom/package.json').version"
pnpm list next react react-dom --depth 0
rg -n "turbopack|webpack|output|cacheComponents|partialPrefetching" next.config.*
rg -n "['\"]use client['\"]" app src
rg -n "priority=|preload|fetchPriority|sizes=" app src
```

Read the lockfile for what actually ships. A canary, vendor-pinned or patched build is not the same as the latest stable release.

## Version register

| Version or feature | Verified behaviour | Guard |
|---|---|---|
| Next.js 16 | Node.js 20.9+, TypeScript 5.1+, Chrome/Edge/Firefox 111+, Safari 16.4+ | Do not run a 16 project on Node 18 or TypeScript 4.x |
| Next.js 16 | Turbopack is default for `next dev` and `next build`; a custom webpack config fails the default build | Use `--webpack` to opt out or migrate the config; `turbopack` is top-level |
| Next.js 16 | `next build` no longer reports `size` or `First Load JS` | Re-baseline with a bundle analyser and route metrics; do not compare across versions |
| Next.js 16 | `next experimental-analyze` from 16.1; stable `next analyze` and `next analyze export` from 16.4 | Older versions need `@next/bundle-analyzer` with webpack or another graph inspection |
| Next.js 16 | `next/image` deprecates `priority`; use `preload` or `loading="eager"` | Keep `priority` for 15 and earlier; do not present it as current 16 API |
| Next.js 16 | Image defaults: `minimumCacheTTL` 4 h, `imageSizes` without 16, `qualities` `[75]`, `localPatterns.search` for local query strings, local IP blocked, `maximumRedirects` 3 | Check direct `/_next/image` requests and the emitted `srcset` |
| Next.js 16 | `next/legacy/image` and `images.domains` deprecated | Migrate to `next/image` and `remotePatterns` |
| Next.js 16 | Prefetching is incremental and layout-deduplicated: more requests, lower total transfer | Measure request count and origin cost, not only bytes |
| Next.js 16 | `cacheComponents: true` replaces experimental PPR, `dynamicIO` and `useCache`; it can surface uncached-data build errors | Do not enable it as a performance flag without migrating the data model |
| Next.js 16 | `middleware` renamed `proxy`; `proxy` is Node.js runtime only and cannot be edge | Keep `middleware` if edge runtime is required; check the deployment target |
| Next.js 16 | `serverRuntimeConfig` and `publicRuntimeConfig` removed; use `process.env` and `connection()` | Runtime reads still need a dynamic path; see `nextjs-deployment` |
| Next.js 16 | React 19.2 features via the React Canary; React Compiler is stable behind `reactCompiler: true` but off by default | Confirm the compiler is enabled before changing memoization advice |
| Next.js 15 | `fetch` and Route Handler `GET` are not cached by default; client router cache defaults changed | Name the version before diagnosing a cache miss |
| Next.js 13.4 | App Router stable; Server Components, streaming and route-level code splitting available | Do not assume 16 image, prefetch or caching defaults |
| React 19.x | `use()`, Suspense, transitions and Actions are available in the App Router's React version | Confirm the installed React version; a Pages Router project may differ |

The installed `next`, `react` and `react-dom` versions win over any example. When the docs and the project disagree, the project is the subject and the docs are the target.

## Performance facts and their limits

- LCP should be ≤ 2.5 s, INP ≤ 200 ms and CLS ≤ 0.1 at the 75th percentile. These are web vitals targets, not Next.js guarantees.
- Lighthouse cannot measure INP; TBT is a lab proxy. A Lighthouse score is not a field INP result.
- Build output sizes are not a stable cross-version metric. Next.js 16 removed them because RSC client payload accounting differed between bundlers.
- A bundle analyser reports module graph or parsed sizes, not compressed transfer size. Label the unit.
- `priority` preloads; it does not guarantee the element is the LCP or that it paints first. An image inside Suspense waits for the boundary swap.
- Preloading many images is a regression, not an optimisation. Preload the single LCP candidate.
- `unoptimized` removes resizing and format negotiation. It is appropriate for SVGs, GIFs and externally optimised images, not as a global default.
- A cache hit is often larger than any component optimisation. Check cache state before restructuring code.
- Streaming reduces TTFB and improves perceived speed, but it cannot change the status code after the first chunk. A mid-stream `notFound()` is not an HTTP 404.
- Turbopack being the default changes build and dev performance and configuration. It does not automatically make the runtime faster.

## Citation format

Use the page title, the page's last-updated date when published, the access date, and the canonical URL:

```
Next.js, *Image Component* (last updated 2026-12-04; checked 2026-12-07):
https://nextjs.org/docs/app/api-reference/components/image
```

For web.dev, use the published/last-updated date shown on the article. For Chrome documentation, use the access date when no update date is displayed. Do not cite a search result, a blog summary or an unverified mirror as the primary source.

## Sources

- Next.js, *How to upgrade to version 16* (last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-16
- Next.js, *Image Component* (last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/components/image
- Next.js, *Font Module* (last updated 2026-11-23; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/components/font
- Next.js, *Script Component* (last updated 2026-11-23; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/components/script
- Next.js, *Optimizing package bundling* (last updated 2026-10-07; checked 2026-12-07): https://nextjs.org/docs/app/guides/package-bundling
- Next.js, *Lazy Loading* (last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/guides/lazy-loading
- Next.js, *Streaming* (last updated 2026-12-01; checked 2026-12-07): https://nextjs.org/docs/app/guides/streaming
- Next.js, *Fetching Data* (last updated 2026-09-01; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/fetching-data
- Next.js, *Caching* (last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/caching
- Next.js, *Link Component* (last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/components/link
- Next.js, *useReportWebVitals* (last updated 2026-11-10; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/functions/use-report-web-vitals
- Next.js, *Production checklist* (last updated 2026-11-25; checked 2026-12-07): https://nextjs.org/docs/app/guides/production-checklist
- Next.js, *Self-hosting* (last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/guides/self-hosting
- web.dev, *Web Vitals* (last updated 2024-10-31; checked 2026-12-07): https://web.dev/articles/vitals
- Chrome for Developers, *Lighthouse overview* (checked 2026-12-07): https://developer.chrome.com/docs/lighthouse/overview
