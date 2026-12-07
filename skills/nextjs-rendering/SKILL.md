---
name: nextjs-rendering
description: "Use when deciding how a Next.js App Router route becomes HTML and an RSC payload: which regions prerender, which run per request, which stream, and where hydration attaches. Owns static, cached, dynamic and client output per segment, Cache Components/PPR shells, Suspense and fallback placement, async request APIs, hydration mismatches and bot/streaming behavior. Cache lifetime, tags and invalidation belong to nextjs-caching."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nextjs
  category: full-stack
  kind: capability
---

# Next.js rendering

## Purpose and activation

Own the output model of a Next.js route: what is prerendered, what is cached into a shared shell, what must run per request, what ships to the browser, and what the user sees while the rest arrives. The deliverable is a segment-by-segment rendering decision, a boundary map for Suspense and errors, and evidence from a production build.

Activate when:

- a fast page shows stale personal data, or a personalized page became slow after a cookie read;
- a route unexpectedly became dynamic, or a static route serves the wrong user's content;
- a slow region should stream while the shell paints;
- Cache Components or PPR is enabled and the build fails on time, randomness or uncached data;
- metadata or content must be visible to crawlers in the first HTML;
- hydration warnings appear only in production;
- a Pages Router route is being compared with an App Router target;
- `params`, `searchParams`, `cookies()` or `headers()` are read synchronously.

The task belongs here when the question is **where output is produced and what the first response contains**. Cache lifetime, keys and invalidation belong to `nextjs-caching`.

## When not to use

- Cache tags, `cacheLife` profiles, TTLs, `revalidateTag`, `updateTag`, ISR policy or tenant key design: use `nextjs-caching`.
- Client interaction design, forms, optimistic UI or component loading UX: use `nextjs-frontend`.
- Server data functions, DTOs, ORM sessions and database access: use `nextjs-data-access`.
- Proxy buffering, CDN feature support, runtime selection or container topology: use `nextjs-deployment`.
- Router upgrade mechanics, codemods or Pages Router migration sequencing: use `nextjs-migration`.
- Measured LCP, INP, bundle or waterfall work after the output shape is fixed: use `nextjs-performance`.
- Pure React render semantics without a Next.js route: use `react-rendering`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | `next` from `package.json` and the lockfile; React and `react-dom`; whether App Router, Pages Router or both. |
| Rendering config | `next.config.*` for `cacheComponents`, `partialPrefetching`, `ppr`, `dynamicIO`, `useCache`, `htmlLimitedBots`, `deploymentId`. |
| Route tree | `app/` segments, route groups, parallel and intercepting routes, `layout`, `page`, `loading`, `error`, `not-found`, `default`. |
| Segment config | `dynamic`, `revalidate`, `dynamicParams`, `fetchCache`, `runtime`; note that several change or disappear with Cache Components. |
| Runtime inputs | `params`, `searchParams`, `cookies()`, `headers()`, `connection()`, `draftMode()`, database reads, current time, randomness, environment reads. |
| Boundaries | Existing `<Suspense>`, `loading.tsx`, `error.tsx`, error callbacks, and where fallbacks appear in the tree. |
| Client graph | `"use client"` entry points, server-only imports, serialized props, third-party components, `use()` consumers. |
| Hosting | Node, container, serverless or static export; proxy, load balancer, compression and CDN buffering behaviour. |
| Acceptance | The route, the user-visible freshness promise, the slowest dependency, the bot requirement, and the commands that prove them in production mode. |

Do not name rendering APIs until the Next.js major, router and `cacheComponents` state are known. A sync `cookies()` call means the project is pre-16 or relying on the Next.js 15 compatibility period; the fix differs.

## Version gates

| Gate | Minimum | Discovery | Fallback |
|---|---|---|---|
| Async `params`, `searchParams`, `cookies()`, `headers()`, `draftMode()` | 15.0 (async with temporary sync compatibility); fully enforced 16.0 | Installed major; grep for sync access; `next typegen` output in 15.5+ | Next 14 and earlier are synchronous; do not apply 15/16 patterns before an upgrade |
| `cacheComponents` and stable PPR | 16.0 | `next.config.*`; absence of `experimental.ppr`, `dynamicIO`, `useCache` | Next 15 PPR canary or the normal static/dynamic model; do not mix semantics |
| `partialPrefetching` | A Next.js 16 minor that documents it, not necessarily 16.0 | Installed minor, bundled docs and config types | Omit it and verify prefetch behaviour; never copy the flag into an older minor |
| `use cache`, `cacheLife`, `cacheTag` | Experimental in 15.0; stable with `cacheComponents` in 16.0 | Config flag, imports, `unstable_` prefix | Pre-16: `fetch` options, `unstable_cache`, route segment config |
| `connection()` | 15.0 | Installed major and import source `next/server` | Pre-15: request API access or a dynamic segment; record the upgrade need |
| Streaming metadata and `htmlLimitedBots` | Next.js 15.2+ (App Router) | Bundled docs, config support, bot test with a real user agent | Force dynamic rendering for the affected crawler only, and state the cost |

## Workflow

1. **Discover and stop on ambiguity.** Complete the table above. If the major version, router or `cacheComponents` state is unknown, stop before choosing an output model.
2. **Classify each segment by runtime input.** List params, search params, cookies, headers, database, time, randomness and environment reads. An input that is not known at build time creates a runtime hole.
3. **Choose output per region, not per page.** Prefer the most static output that satisfies freshness and personalization. Split the route into static shell, cached region, request-time region and client-only region.
4. **Push runtime access down.** Read a cookie, header or dynamic param in the smallest component that needs it, inside its own boundary. Awaiting at layout level blocks the whole subtree from the shell.
5. **Design the boundary map.** Put a Suspense fallback around each independently useful slow region; put an error boundary around each failure domain. Make fallback dimensions match the final content.
6. **Handle non-deterministic output explicitly.** In Cache Components, use `connection()` before per-request time or randomness, or cache one shared value with `use cache`; in the earlier model, read at request time or generate the value on the server and pass it.
7. **Handle crawlers deliberately.** Decide whether metadata must block the first HTML for HTML-limited bots. Measure the dynamic-render cost instead of enabling it for every route.
8. **Verify in production mode.** Inspect build output, response headers, first HTML and streamed chunks through the real proxy. Run a browser hydration and interaction check. Record the decision and what would reverse it.

### Output decision table

| Output | Use when | Evidence | Main risk |
|---|---|---|---|
| Static | Output is predictable at build time and shared by all users | Prerendered HTML/RSC in build output; `s-maxage` | Staleness; leaked personalization if inputs were missed |
| Cached | Shared data should survive requests with an explicit lifetime | `use cache` or a data cache entry; tag/lifetime | Wrong key or over-broad invalidation |
| Dynamic | Output depends on this request: session, headers, live data | Runtime API read; `private, no-cache` response | Entire route becomes slow; CDN benefit lost |
| Client-only | Browser API, extension-sensitive value or purely local interaction | `"use client"` leaf; no server HTML for that value | Blank/no-JS region; larger bundle; hydration drift |

## Streaming and Suspense

Streaming sends the shell and each resolved boundary as separate HTML chunks. The shell is everything above the boundaries: layout, navigation, primary action, fallback UI. Keep it small but complete, and keep the LCP element outside a boundary that would delay it.

- Use `loading.tsx` for page-level waits where nothing useful renders without data; prefer an explicit `<Suspense>` near the slow access for granular reveals.
- Sibling boundaries stream independently. Nest only when a later detail should appear after its parent, and avoid per-row boundaries that flicker.
- A fallback must reserve the final layout's space and semantics. Decorative skeletons are `aria-hidden`; never put fake controls inside them.
- Pair every Suspense region with an error boundary. A rejected promise goes to the error boundary, not the fallback.
- Once streaming starts the status is already sent: a later `notFound()` cannot become a 404, and a redirect becomes client-side. Do a cheap existence check before the boundary.
- Streaming can be defeated by nginx buffering, a load balancer, Lambda without response streaming, compression, Safari's 1024-byte threshold or a CDN. Verify chunks through the deployed path, not only locally.

## Cache Components and PPR

`cacheComponents: true` (Next.js 16) enables `use cache`, `cacheLife`, `cacheTag` and Partial Prerendering as one model. A route gets a static shell plus runtime holes; uncached async work and runtime API access must sit behind `<Suspense>` or the build reports a blocking route.

- PPR is not a cache policy. It decides what enters the shell; `nextjs-caching` decides lifetime, key, tag and isolation.
- `use cache` fills the shell with shared output but cannot read `cookies()`, `headers()` or `searchParams`; extract the value and pass it as an argument, or use `use cache: private` for request-scoped data.
- Short-lived caches (`seconds`, `revalidate: 0`, or `expire` under five minutes) become runtime holes rather than prerendered regions.
- `generateStaticParams` still supplies concrete dynamic params. With Cache Components it must return at least one entry; unknown URLs get the App Shell and upgrade through ISR.
- Do not apply Next.js 15 experimental PPR semantics to 16, or the reverse. The flags and the containment rules differ.

## Hydration and client boundaries

The first client render must reproduce the server output. Next.js sends HTML, the RSC payload and client JavaScript; hydration attaches handlers to that HTML and reconciles the client reference graph.

- Put `"use client"` at interactive leaves. Everything imported below that file enters the client bundle; Server Components passed as `children` do not.
- Pass only serializable, needed fields. Do not send ORM rows, secrets, tokens or internal URLs; ordinary functions, class instances and symbols are rejected.
- Do not read `window`, `localStorage`, the current time, locale or randomness during render unless the server supplied the same value. For genuinely browser-only UI, use a Suspense-wrapped client boundary; React 19.3's `use(browser())` suspends on the server but does not excuse nondeterminism elsewhere.
- A Promise passed from a Server Component to a Client Component can be read with `use()`; cache it so the same instance survives re-renders, and keep the boundary around the consumer.
- `suppressHydrationWarning` is a one-level escape hatch for a proven unavoidable value. It is not a fix and does not patch text.

## Request-time APIs

`params`, `searchParams`, `cookies()`, `headers()` and `draftMode()` are request inputs, not global state. In Next.js 15 they are Promises with a temporary sync path; in 16 only async access exists.

- Await them where they are needed, not at the root. Passing the promise down and awaiting inside a boundary preserves more of the shell.
- Use `connection()` before `Date.now()`, `Math.random()` or a request-time `process.env` read when no request API is otherwise touched; pair it with Suspense under Cache Components.
- Use `generateStaticParams` to prerender known dynamic params. Unknown params are a rendering decision: on-demand render, App Shell plus ISR, or 404 with `dynamicParams = false` where the model supports it.
- `draftMode()` bypasses cached output by design. Do not build a freshness workaround around it; check the editorial flow instead.

## Bots, metadata and the Pages Router

HTML-limited crawlers need metadata in the initial `<head>`. With Cache Components, Next.js detects them, skips the shell and renders dynamically; full browsers and DOM-capable crawlers can receive streaming metadata. Keep build-time-only data available at request time, or those bots get an error. Use `htmlLimitedBots` only with a verified bot list and a measured cost.

Pages Router equivalents do not transfer one-to-one: `getStaticProps` is build-time or ISR, `getServerSideProps` is per-request, `getStaticPaths` supplies dynamic paths, and automatic static optimisation can make a page static without an explicit export. App Router colocation, nested layouts, streaming and RSC have no direct Pages Router analogue. For migration mechanics use `nextjs-migration`; here, define only the target output.

## Correctness, security, performance and accessibility

**Correctness.** Rendering mode follows runtime inputs. A shared cached region must not contain per-user data; a static route must not read a session. Keep server and client inputs aligned so hydration is deterministic. A build that passes does not prove request-time behaviour; run `next start` or the deployed target.

**Security.** The server is the trust boundary. Hiding UI is not authorization; enforce permission in the data layer and mutation. Never pass secrets, tokens or full records into client props or serialized HTML. Treat a cached shell as public unless its key and boundary prove otherwise.

**Performance.** Streaming improves TTFB and can improve FCP/INP, but not total server work. Boundary granularity is a UX decision: too few stream nothing, too many fragment the reveal. Measure against the real host; do not quote an unmeasured improvement.

**Accessibility.** Preserve reading order, focus and scroll across a reveal. Announce meaningful loading without stealing focus, avoid fake controls in skeletons, and keep fallback dimensions stable. Streamed content must not reorder the page for assistive technology.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Accidental full dynamism | Find the high-level cookie/header/param read; move it into a suspended leaf or extract the value and pass it down. |
| Personalization in a shared region | Remove it from the shared cache or key the entry by user/tenant; add a two-account test. |
| Route looks static but is stale | Inspect the cache policy in `nextjs-caching`; rendering owns only whether the region is prerendered. |
| Suspense without purpose | Remove boundaries that only hide a fixable dependency; keep boundaries tied to a user-visible wait. |
| Fallback layout shift | Match dimensions, typography and media space; verify on a slow network. |
| Streaming absent in production | Check proxy buffering, load balancer, compression, serverless streaming mode and CDN; local success is insufficient. |
| Hydration mismatch | Compare time, locale, randomness, browser APIs, auth, feature flags, invalid nesting and extensions; fix the source. |
| Build fails on `Date.now()` or uncached data | Add `connection()` plus Suspense, `use cache` for a shared value, or an intentional dynamic boundary; state the tradeoff. |
| Bot receives a broken or empty head | Identify the crawler, decide blocking metadata, verify with its user agent, and account for request-time data availability. |
| Version confusion | Re-read the installed major and config; do not apply Cache Components to a project without it, or sync APIs to 16. |
| Blocked verification | Report the unknown host behaviour, bot list or production build; state the smallest decision needed. |

## Verification and completion criteria

Use project-native commands and distinguish **passed**, **failed** and **not run**.

```bash
pnpm build
pnpm start                    # or the deployed preview target
curl -sI http://localhost:3000/<route>
curl -s http://localhost:3000/<route> | head -c 4000
NEXT_PRIVATE_DEBUG_CACHE=1 pnpm start
```

Then:

- confirm the route's HTML/RSC output and `Cache-Control` match the intended mode;
- inspect the first HTML chunk for the shell, fallback and metadata placement;
- stream the response with a small reader, not only `curl`, and confirm chunk timing through the real proxy;
- run a browser check for hydration warnings, interaction after the stream completes, focus and scroll;
- test the slow, empty, error, unauthorized and bot paths;
- record the rendering decision per segment and what would invalidate it.

Complete when the version and rendering model are recorded, every segment has a deliberate output and boundary, runtime access is contained, hydration is deterministic, crawler behaviour is verified, and unrun checks are labelled.

## Related first-party skills

All `nextjs-*` siblings are ready. Load only what the task needs.

| Skill | Load when | Boundary |
|---|---|---|
| `nextjs` | The task spans several Next.js boundaries | Family selection |
| `nextjs-caching` | Lifetime, key, tag, ISR or invalidation is the question | Caching owns policy; rendering owns output |
| `nextjs-data-access` | The server data function or DTO is the problem | Data layer |
| `nextjs-frontend` | The client interaction or loading UX is the problem | Interaction layer |
| `nextjs-deployment` | Proxy, CDN, runtime or multi-instance behaviour blocks streaming | Hosting |
| `nextjs-testing` | Hydration, streaming or bot behaviour needs automated coverage | Test implementation |
| `nextjs-migration` | A Pages Router or version migration is the task | Migration mechanics |
| `nextjs-seo` | Metadata content and crawlability strategy dominate | SEO policy |
| `react-rendering` | The question is React Suspense, hydration or purity without Next.js specifics | React primitive |
| `frontend-accessibility` | Focus, announcement or fallback semantics need a deeper review | Accessibility method |
| `performance` | Measured Core Web Vitals work follows the rendering fix | Measurement method |

## External recommendations

None. Rendering behaviour is defined by the installed framework version and the project's infrastructure; no external skill is required. First-party fallback: this skill, its references and the bundled Next.js documentation.

## Sources

- Next.js, "Caching" (last updated 2026-12-03), https://nextjs.org/docs/app/getting-started/caching — accessed 2026-12-07.
- Next.js, "Server and Client Components" (2026-11-25), https://nextjs.org/docs/app/getting-started/server-and-client-components — accessed 2026-12-07.
- Next.js, "Streaming" (2026-12-01), https://nextjs.org/docs/app/guides/streaming — accessed 2026-12-07.
- Next.js, "How to upgrade to version 16" (2026-12-04), https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- Next.js, "How to upgrade to version 15" (2026-10-15), https://nextjs.org/docs/app/guides/upgrading/version-15 — accessed 2026-12-07.
- Next.js, "cacheComponents" (2026-10-12), https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents — accessed 2026-12-07.
- Next.js, "connection" (2026-12-01), https://nextjs.org/docs/app/api-reference/functions/connection — accessed 2026-12-07.
- Next.js, "Text content does not match server-rendered HTML", https://nextjs.org/docs/messages/react-hydration-error — accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Rendering decision table](references/rendering-decision-table.md) | Classifying a segment, choosing static/cached/dynamic/client output, or comparing App and Pages Router modes |
| [Streaming and Suspense](references/streaming-and-suspense.md) | Placing boundaries, choosing `loading.tsx`, designing fallbacks, or debugging missing streamed chunks |
| [Hydration diagnostics](references/hydration-diagnostics.md) | Investigating a mismatch, auditing the client graph, or writing a deterministic hydration test |
| [PPR and Cache Components](references/ppr-and-cache-components.md) | Enabling or version-scoping the static shell, runtime holes and build errors |
| [Sources](references/sources.md) | Checking a version gate, a dated claim or the exact official page behind a rendering rule |
