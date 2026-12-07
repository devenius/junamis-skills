# Next.js rendering decision table

## When to load this reference

Load when classifying a route or segment, choosing static, cached, dynamic or client-only output, or explaining why a route changed mode. Load it before proposing Suspense boundaries or Cache Components flags. Cache lifetime, tags and invalidation are in `nextjs-caching`.

## Start with runtime inputs, not route names

For each segment (`layout`, `page`, route handler, parallel slot), record every input the output depends on. The most request-specific input sets the lower bound on how dynamic the region must be.

| Input | Known at build? | Typical consequence |
|---|---|---|
| Module import, constant, `fs.readFileSync` of shipped config | Yes | Can be prerendered |
| `generateStaticParams` value for this URL | Yes for listed values | Concrete static page for known params |
| Unknown dynamic param | No | Request-time render, App Shell + ISR, or 404 |
| `searchParams` | No | Request-time region; URL-specific cache if captured deliberately |
| `cookies()` / `headers()` | No | Request-time region; never shared |
| `draftMode()` | No | Bypasses caching by design |
| Database or API read | Sometimes | Static only if the result is captured at build and acceptable to reuse |
| `Date.now()`, `Math.random()`, `crypto.randomUUID()` | No | Per-request hole or one cached shared value |
| `process.env` read after `connection()` | No | Request-time configuration |
| Browser API, extension-sensitive DOM, local timezone | No | Client-only or post-hydration value |

An input is not made static by wrapping the component in `<Suspense>`; Suspense only decides where the runtime hole appears.

## Four output modes

| Mode | Definition | Evidence in the response | Safe default |
|---|---|---|---|
| Static | Built once, shared by everyone, no request input | Prerendered HTML/RSC; long-lived `s-maxage` | Public, predictable content |
| Cached | Computed from shared data with an explicit lifetime or tag | `use cache` entry or data cache entry; `HIT`/`STALE` | Public data that changes on a schedule |
| Dynamic | Rendered for the request because it reads request state or uncached data | Runtime API in the trace; `private, no-cache` | Session, authorization, live inventory |
| Client-only | Not rendered on the server, or rendered only after hydration | `"use client"` leaf, dynamic import with `ssr: false`, `use(browser())` | Browser APIs, genuinely local UI |

The modes compose: a route normally has a shell, cached regions, dynamic holes and client islands.

## Decision rules

1. **Default to shared output only for shared data.** If the value differs by user, tenant, session, permission or locale, it cannot live in an unkeyed shared region.
2. **Prefer static shell + suspended personalization.** Keep navigation, layout, headings and primary actions in the shell; push cookie-dependent greetings, carts and balances into their own boundaries.
3. **Cache only when reuse is intended.** A cached region needs an owner, a lifetime and an invalidation path. If those cannot be named, render dynamically.
4. **Use request-time rendering for correctness, not to hide cost.** A slow query remains slow per request; send it to `nextjs-performance` or `nextjs-data-access`.
5. **Do not force dynamic for every crawler.** Identify the bot and the metadata requirement first; dynamic rendering is a cost, not a default.
6. **Keep build-time data available at request time.** A shell rendered at build must not depend on a file or secret that disappears in the runtime environment.

## Prerender eligibility

Prerendering can complete when the work is predictable: module imports, synchronous reads of bundled files, pure computation, and `generateStaticParams` values. It stops at request-time APIs, uncached async I/O, current time, randomness, and environment reads that must be evaluated per request.

In the pre-Cache-Components model, a high-level `cookies()` or `headers()` call commonly made the route dynamic. In Cache Components, the same access is a runtime hole that must be contained by Suspense; the rest of the route can still produce a static shell. State the model first.

```tsx
// Pre-16 style: awaiting at layout level tends to make the subtree request-time.
export default async function Layout({ children, params }) {
  const { slug } = await params
  return <><Sidebar /><h1>{slug}</h1>{children}</>
}

// Cache Components style: keep the layout synchronous and contain the param read.
export default function Layout({ children, params }) {
  return (
    <>
      <Sidebar />
      <Suspense fallback={<h1>Loading...</h1>}>
        {params.then(({ slug }) => <h1>{slug}</h1>)}
      </Suspense>
      {children}
    </>
  )
}
```

The second pattern is not a universal instruction for pre-16 apps; route-level dynamic rules and segment config still apply.

## Dynamic routes and `generateStaticParams`

| Situation | Build output | Unknown URL behaviour |
|---|---|---|
| Full list returned | One prerendered page per param | Depends on `dynamicParams`; with Cache Components, App Shell + ISR upgrade |
| Subset returned | Prerender subset | Render on demand or 404 with `dynamicParams = false` (pre-16 model) |
| Empty array returned | No build pages; ISR on first visit (pre-16) | Build error under Cache Components; must return at least one param |
| No `generateStaticParams` | Route is dynamic | Request-time render |

`generateStaticParams` runs before layouts and pages at build time and is not re-run during ordinary ISR revalidation. Parent params are available synchronously to a child `generateStaticParams`; child params are not available to the parent. Fetch results are memoized across the generate functions and server render.

## Boundary worksheet

For each region, fill this in before writing code:

| Region | What user-visible area is this? |
| Inputs | Which params, cookies, headers, queries, time or randomness? |
| Output mode | Static, cached, dynamic or client-only? |
| Shell? | Does it render before any await? |
| Boundary | Which `<Suspense>` fallback and `error.tsx` partner? |
| Fallback size | What dimensions, text and semantics does the final content have? |
| Freshness | Who owns lifetime and invalidation? |
| Evidence | Build output, header, first chunk, browser check. |

A region with no input or freshness answer is not ready to implement.

## Common route shapes

| Shape | Static shell | Cached region | Runtime hole | Client island |
|---|---|---|---|---|
| Marketing page with personalized greeting and ticker | Hero, copy, nav, CTA | Shared CMS sections | Greeting (cookie), ticker (live API) | Theme toggle, carousel |
| Product page | Nav, gallery frame, buy button | Product record by id | Price for user's currency, recommendations | Quantity picker |
| Account dashboard | Nav, section headings | Public reference data | Balance, transactions, profile | Filters, modal |
| Blog index | Layout, heading | Post list with tag | Draft preview only | Search box |

## Pages Router comparison

| App Router concept | Pages Router equivalent | Does the mental model transfer? |
|---|---|---|
| Static page / RSC shell | `getStaticProps`, automatic static optimisation | Partly: data is build-time, but no nested layouts or streaming |
| ISR | `getStaticProps` with `revalidate` | Concept transfers; API and cache layers do not |
| Server-rendered page | `getServerSideProps` | Partly: per-request data, but no RSC payload or Suspense streaming |
| Dynamic paths | `getStaticPaths` + `fallback` | Partly: fallback semantics differ from App Router unknown params |
| Client navigation cache | `next/router` prefetch and page cache | No: App Router client cache and segment payloads differ |
| Streaming | Not available in the same form | No |

Use `nextjs-migration` for the mechanics; this table only stops App Router advice from being pasted onto a Pages Router route.

## Stop conditions

Stop if the installed major, router or `cacheComponents` state is unknown; if personalization conflicts with the requested shared cache; or if build-only data must also serve bots dynamically. Report the missing decision instead of guessing.

## Sources

- Next.js, "Caching", last updated 2026-12-03, https://nextjs.org/docs/app/getting-started/caching — accessed 2026-12-07.
- Next.js, "Server and Client Components", last updated 2026-11-25, https://nextjs.org/docs/app/getting-started/server-and-client-components — accessed 2026-12-07.
- Next.js, "generateStaticParams", last updated 2026-11-12, https://nextjs.org/docs/app/api-reference/functions/generate-static-params — accessed 2026-12-07.
- Next.js, "How to implement Incremental Static Regeneration (ISR)", last updated 2026-10-14, https://nextjs.org/docs/app/guides/incremental-static-regeneration — accessed 2026-12-07.
- Next.js, "cacheComponents", last updated 2026-10-12, https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents — accessed 2026-12-07.
