# Bundle and client-boundary audit

## When to load this reference

Load when a route's JavaScript or RSC payload grew, a chart/editor/map library was added, a `"use client"` provider sits high in the tree, or a proposed dynamic import needs a decision. Load with `measurement-protocol.md` so the audit is tied to a route and a baseline.

## What to inspect

| Artefact | Question | Evidence |
|---|---|---|
| Client graph | Which modules ship to the browser for this route? | Bundle analyser filtered to client + route |
| Boundary inventory | Which modules are client entry points, and why? | `rg -n "['\"]use client['\"]"` plus import tracing |
| RSC payload | What data is serialized to the browser? | Navigation/prefetch response size and props review |
| Duplicate dependencies | Are two versions of a package bundled? | Analyser package list and lockfile |
| Barrel imports | Does one import pull a large module graph? | Import chain in analyser |
| Polyfills/transforms | Is legacy support adding bytes for modern browsers? | Build config and analyser |
| Loading behaviour | Does the split add a request before critical UI? | Network waterfall and interaction trace |

Server Components do not add to the client bundle, but their props are serialized. A page can have a small client graph and a large RSC payload because it passes a full database entity or a long list to one client component.

## Analyse the build

Use the installed version's tool. Do not copy commands across majors without checking.

```bash
# Next.js 16.1+ (Turbopack). Interactive view.
pnpm next analyze

# Save a snapshot for before/after comparison.
pnpm next analyze --output
cp -r .next/diagnostics/analyze ./analyze-before

# Next.js 16.4+: export JSON Lines from a saved snapshot.
pnpm next analyze --output --snapshot before
pnpm next analyze export --snapshot before > bundle-before.jsonl
```

For Next.js 16 builds that intentionally use webpack, or for older projects:

```bash
pnpm add -D @next/bundle-analyzer
ANALYZE=true pnpm build
```

```js
// next.config.js
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
})
module.exports = withBundleAnalyzer({})
```

Record the route, environment (client/server), module type and compressed size. The analyser reports parsed or module-graph sizes; state which, and do not compare it directly with a CDN's compressed transfer number.

Next.js 16 removed `size` and `First Load JS` from `next build`. Old build-table numbers are not a valid baseline for a 16 project and should not be compared across versions.

## Boundary inventory

List every client entry point that can reach the route, not only the page file.

| Finding | Cost | Preferred response |
|---|---|---|
| Root-layout provider marked `"use client"` | Its imports reach every route | Keep the provider server-side; move only the interactive leaf to a client component |
| Utility module marked `"use client"` | Pulls unrelated helpers and dependencies into the graph | Remove the directive if no hook/browser API is used; split the interactive part |
| Icon or UI barrel imported by a client component | May include the whole library | Import the specific module; use documented package-import optimisation only after measuring |
| Date/format/markdown library in a client component | Ships code that could run on the server | Render the result in a Server Component or precompute it |
| Chart/editor/map imported eagerly | Large parse and execution cost on first load | `next/dynamic` with a meaningful loading state; load on interaction or intent |
| Server data passed as a whole entity | RSC payload includes unused fields | Select a DTO with only rendered fields; paginate long lists |
| Context value recreated in a client provider | Re-renders consumers, not bundle size | Route to `react-performance` or `react-state`; do not conflate with payload |

Test the boundary by removing the directive or moving the boundary down, then re-running the same bundle snapshot. A boundary that cannot be moved without breaking interactivity is legitimate; document why.

## RSC payload rules

- Props cross the server/client boundary through serialization. A `Date`, `Map`, class instance or large nested object has a cost and may not be serializable as expected.
- Pass identifiers and the fields the client renders, not the entire row. Fetch the detail on demand if the client only needs it after an interaction.
- Paginate or window long lists. A server-rendered list still ships a payload for hydration and navigation.
- Avoid duplicating the same entity in several props or in both a list and a selected-item prop.
- Measure the navigation response and prefetch response, not only the initial HTML. Client-side navigation receives the RSC payload without HTML.
- A promise passed to a client component is resolved with `use()`; this streams data but does not make the payload free. Measure both the streamed value and the fallback behaviour.

## Dynamic import decision table

| Component | Default | Reason |
|---|---|---|
| Visible on first paint and needed for LCP | Import normally | Splitting delays critical content and adds a request |
| Visible but only works in the browser | `use(browser())` inside Suspense, or a deliberate client-only wrapper | Keeps SSR correct without an unnecessary lazy request |
| Opened by most visitors, such as a reply box | Preload on hover/focus or shortly after load | Avoids a wait at the interaction while keeping first load lean |
| Opened by few visitors, such as a modal or chat | `next/dynamic`, loaded on interaction | Code is requested only when needed |
| Module reads `window`/`document` at import time | `next/dynamic` with `ssr: false` from a Client Component | Prevents a server render crash; `ssr: false` is not allowed in a Server Component |
| Below-the-fold widget with no interaction dependency | Dynamic import or a server-rendered static result | Reduces initial client work |

Every split adds a request. Prefer normal imports for small components and code that is needed immediately. Check the loading state and error path; a spinner that shifts layout or blocks the primary action is not an improvement.

## Optimisation order

1. Remove the dependency or replace it with a smaller one.
2. Move static work to a Server Component.
3. Shrink the client boundary so fewer modules are in the graph.
4. Trim the RSC payload.
5. Lazy-load optional UI.
6. Only then tune chunking or package-import configuration.

A smaller graph is more durable than a clever split. Re-measure route JS, request count and the interaction that needed the component.

## Report

Record:

- route and commit;
- analyser command and snapshot path;
- top five modules with sizes and import chains;
- boundary entries added, removed or moved;
- RSC payload before/after for initial load and navigation;
- request count added by lazy loading;
- the user-visible metric that changed, with variance;
- what remains large and why.

If the bundle shrank but the route metric did not move, the removed bytes were not on the critical path. Say so rather than claiming a performance win.

## Sources

- Next.js, *Optimizing package bundling* (last updated 2026-10-07; checked 2026-12-07): https://nextjs.org/docs/app/guides/package-bundling
- Next.js, *How to lazy load Client Components and libraries* (last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/guides/lazy-loading
- Next.js, *How to upgrade to version 16* (last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-16
- Next.js, *Production checklist* (last updated 2026-11-25; checked 2026-12-07): https://nextjs.org/docs/app/guides/production-checklist
- Next.js, *Caching* (last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/caching
