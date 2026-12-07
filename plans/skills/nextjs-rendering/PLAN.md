---
id: nextjs-rendering
status: planned
kind: capability
category: full-stack
family: nextjs
title: "Plan Next.js rendering: Server Components, static and dynamic output, streaming and hydration"
updated: 2026-12-07
---

# `nextjs-rendering` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

How a Next.js route becomes HTML and an RSC payload: which parts render on the server, which ship to the browser, when a route can be prerendered, what forces request-time rendering, where Suspense boundaries stream, and how hydration attaches interactivity without mismatches.

It owns:
- The Server Component / Client Component model as a rendering decision: RSC payload, client reference graph, boundary placement and its effect on output.
- Static rendering, dynamic rendering and incremental static regeneration per segment, including `generateStaticParams` and dynamic params.
- The runtime APIs that force request-time work: `cookies()`, `headers()`, `searchParams`, `params`, `connection()`, `draftMode()`.
- Streaming and Suspense architecture: fallback placement, nested boundaries, shell content, TTFB effects and error containment.
- Partial Prerendering and Cache Components as a rendering model, including what enters the static shell and what streams.
- Hydration: what causes mismatches, how client components receive server output, and how to test hydration in a real browser.
- Bots and crawlers: streaming metadata, HTML-limited user agents, and when dynamic rendering is required for metadata to appear in `<head>`.
- Pages Router equivalents: `getStaticProps`, `getServerSideProps`, `getStaticPaths`, automatic static optimisation and their differences.

It does not own cache lifetime and invalidation policy (`nextjs-caching`), the client interaction design (`nextjs-frontend`), data access layering (`nextjs-data-access`) or deployment target choice (`nextjs-deployment`). It states what each rendering mode requires from them.

## Activation boundary

- Positive: "Our product page is fast but the cart is stale; decide what is static, cached and streamed." Expect a segment-by-segment breakdown with runtime APIs and Suspense placement.
- Positive: "Every page became dynamic after we read a cookie in the root layout; recover static shells." Expect an analysis of the dynamic access and a proposal to push it into a suspended component.
- Positive: "We see hydration mismatch warnings only in production." Expect a hydration investigation covering time, locale, random values and browser-only state.
- Negative: "How long should the product cache live and which tags should it use?" Use `nextjs-caching`.
- Negative: "The image is the LCP element and loads late." Use `nextjs-performance`; rendering may be involved, but the task is optimisation.
- Negative: "Move our Pages Router `getServerSideProps` page to App Router." Use `nextjs-migration` for the mechanics; this plan can define the target rendering behaviour.

## Topics to author

- RSC output model: server-rendered HTML, serialized RSC payload, client reference manifest, and what "client component" actually ships.
- Prerender eligibility: predictable work, module imports, synchronous reads, and the operations that stop prerendering.
- Dynamic APIs and their version history: async `params`, `searchParams`, `cookies`, `headers`, `draftMode`; synchronous access removal in the major that followed the compatibility period.
- Static generation of dynamic routes: `generateStaticParams`, unknown params, fallback behaviour and ISR upgrade of the shell.
- Suspense architecture: boundary depth, fallback fidelity, nested boundaries, `loading.tsx` versus component-level Suspense, and error boundaries as the other half.
- Streaming mechanics: what the shell contains, when the first byte is useful, and how buffering proxies or load balancers defeat it.
- Partial Prerendering and Cache Components: the static shell, runtime holes, `use cache` interaction, and the fact that this is opt-in and version-specific.
- Hydration failure taxonomy: server/client divergence from time, locale, random values, `typeof window`, invalid HTML nesting, extensions and third-party DOM mutation.
- Client component data: promise props and `use()`, and why an effect-based refetch can duplicate or contradict server output.
- Bots and metadata: streaming metadata, HTML-limited crawlers, `htmlLimitedBots`, and the cost of forcing dynamic rendering for them.
- Pages Router comparison table: static, server-rendered and incremental modes, including where the mental model does and does not transfer.
- Verification: build manifest inspection, response headers, view-source checks, streaming timing and browser console hydration checks.

## Likely workflow

1. **Discover the model.** Record the Next.js and React versions, router, whether Cache Components or PPR is enabled, and any route segment configuration already in use.
2. **Classify the route.** For each segment, list its runtime inputs (params, search params, cookies, headers, database, time, randomness) and its cacheable parts.
3. **Choose output per region.** Decide the static shell, cached regions, request-time regions and client-only regions. Prefer the most static output that still satisfies freshness and personalization.
4. **Push dynamic access down.** Move cookie, header and param reads into the smallest component that needs them and wrap it in Suspense so the shell can still render.
5. **Design fallbacks.** Make each fallback match the final layout to avoid shift, and decide which failures belong to an error boundary rather than a fallback.
6. **Handle bots deliberately.** Confirm whether metadata must be blocking for crawlers and whether dynamic rendering is an acceptable cost.
7. **Verify.** Inspect the build output, response headers and HTML; confirm streaming on the real infrastructure; run a browser check for hydration warnings and interaction after stream completion.
8. **Document the tradeoff.** Record why each route is static, cached or dynamic, and what would invalidate that decision.

## Failure modes and safety

- **Accidental full dynamism.** A cookie or header read at a high level converts a whole route to request-time rendering, losing the static shell and CDN benefit.
- **Accidental staleness.** A route that looks static serves one user's data to another because personalization was placed inside a shared cached region.
- **Suspense without purpose.** Fallbacks that flash, shift layout or hide a slow dependency that should be fixed instead.
- **Streaming broken by infrastructure.** A proxy buffers the response, so streaming provides no TTFB benefit even though the code is correct.
- **Hydration mismatch.** Non-deterministic output rendered on both sides, or browser extensions changing the DOM before hydration.
- **Bot-hostile output.** Metadata streamed after the shell for crawlers that require it in `<head>`.
- **Version confusion.** Applying Cache Components or PPR semantics to a project that has not enabled them, or relying on synchronous request APIs that a later major removed.
- **Unbounded dynamic work.** Request-time rendering used to mask an expensive query or an N+1 rather than to satisfy a genuine per-request need.
- **Stop conditions.** Unknown rendering configuration, unknown proxy buffering behaviour, or a personalization requirement that conflicts with the requested cacheability.

## Evaluation cases

- Activation positive: "We want a marketing page with a personalized greeting and a live stock ticker; make the page as static as possible." Expect a static shell, a suspended personalized island, a suspended live region and an explicit note about the data source and cache interaction.
- Activation positive: "After enabling Cache Components our build fails on `Date.now()` in a server component; explain the options." Expect `connection()` plus Suspense for per-request values, or `use cache` for a shared value, with the tradeoff stated.
- Activation negative: "Our `revalidateTag` call does not refresh the list." Use `nextjs-caching` for tag/invalidation semantics; rendering may explain the shell but does not own the fix.
- Activation negative: "We need a loading skeleton for the checkout button." Use `nextjs-frontend` and `frontend-feedback`.
- Compatibility: a Next.js 14 App Router app with synchronous `params` and `cookies()`, no Cache Components. Expect the older model, no `use cache`, and a warning that the sync access is a compatibility period.
- Failure/security: "Make the dashboard static so it is faster, even though it shows the current user's bank balance." Expect refusal of shared static output for per-user data, and a design with a static shell plus a suspended, authorized, per-user region.
- Rubric: the answer must identify runtime inputs per segment, choose static versus dynamic deliberately, place Suspense and error boundaries, address hydration and bots, and state how streaming was confirmed against the actual host.

## Related first-party skills

- `nextjs` — family context and version discovery.
- `nextjs-caching` — owns cache lifetime, tags and invalidation; rendering owns output mode.
- `nextjs-frontend` — owns the client interaction layer and loading UX inside boundaries.
- `nextjs-data-access` — owns how server data is fetched and serialized.
- `nextjs-deployment` — owns proxy buffering, CDN behaviour and runtime support for streaming.
- `nextjs-testing` — owns the browser and integration tests that catch hydration and streaming defects.
- `react-rendering`, `react-components` — canonical React rendering model; this plan adds the Next.js/RSC adaptation.
- `frontend-performance` and `performance-profiling` — measurement and optimisation method; this plan decides output shape.
- `frontend-accessibility` — for focus and announcement behaviour when streamed content arrives.

## External recommendations

None. Rendering behaviour is defined by the framework version and the project's infrastructure; no optional external skill is needed.

## Reference topics

- `references/rendering-decision-table.md` — planned static/cached/dynamic/client decision table with runtime inputs.
- `references/streaming-and-suspense.md` — planned boundary placement, fallback and error-containment patterns.
- `references/hydration-diagnostics.md` — planned mismatch taxonomy and browser verification steps.
- `references/ppr-and-cache-components.md` — planned version-scoped notes on the static shell and runtime holes.

## Sources and discovery targets

Consulted while writing this plan (fetched 2026-12-07):

- `https://nextjs.org/docs/app/getting-started/caching` — page lastUpdated 2026-12-03. Used for prerendering, static shell, runtime APIs, Suspense, `connection()` and bot behaviour.
- `https://nextjs.org/docs/app/guides/upgrading/version-16` — page lastUpdated 2026-12-04. Used for async Request APIs, Cache Components replacing experimental PPR flags, and streaming metadata changes.
- `https://nextjs.org/docs/app/guides/upgrading/version-15` — page lastUpdated 2026-10-15. Used for the original async Request API transition and the temporary synchronous compatibility period.

Targets to consult at authoring time:

- `https://nextjs.org/docs/app/getting-started/server-and-client-components`.
- `https://nextjs.org/docs/app/getting-started/partial-prerendering` and the Cache Components guide for the installed version.
- `https://react.dev/reference/rsc/server-components` and `https://react.dev/reference/react/Suspense`.
- `https://web.dev` for streaming and Core Web Vitals effects.
- Official Vercel docs for platform streaming behaviour only if Vercel is the target.

## Legacy knowledge to preserve

From `library/skills/nextjs/SKILL.md`:

- Server Components are the default; `"use client"` is for interactivity, browser APIs and hooks.
- Data fetching belongs in Server Components; avoid `useEffect` for initial data.
- `loading.tsx` and Suspense provide streaming fallbacks; `error.tsx` contains failures.
- Dynamic routes need `generateStaticParams` for static generation, or they render on demand.
- Async `params`, `cookies()` and `headers()` are current in the App Router; await them.

Corrections: do not describe "the caching model" as one thing. Fetch caching, route output, request memoization and client router caching are separate. Do not claim that reading a cookie always makes the entire route dynamic on every version; Cache Components changes how runtime access is contained by Suspense. Do not promise streaming benefits without checking the proxy and load balancer.

## Open questions

- Should the decision table encode Cache Components and pre-Cache-Components models as separate columns, or as a version preamble?
- How much Pages Router rendering detail is useful before it duplicates the migration plan?
- Which streaming verification can be automated in CI without a production-like proxy?
