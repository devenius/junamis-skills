# PPR and Cache Components

## When to load this reference

Load when Cache Components is enabled or being considered, when a build fails on uncached data, time or randomness, or when explaining how a partial static shell coexists with request-time content. This reference owns the rendering model: what enters the shell, what becomes a runtime hole, and how to contain it. Cache lifetime, keys and tags are in `nextjs-caching`.

## Version scope first

| Model | Version | Configuration | Rendering meaning |
|---|---|---|---|
| Normal App Router static/dynamic | 13–15 | No PPR flag | A route is usually prerendered or dynamic as a whole; runtime APIs often force the route dynamic |
| Experimental PPR | 15 canary | `experimental.ppr`, `experimental_ppr` segment config | Static shell plus dynamic holes; limited adoption and different semantics |
| Cache Components / PPR | 16.0+ | `cacheComponents: true` | Component/function caching plus a static shell and runtime holes as the default PPR model |
| Cache Components + Partial Prefetching | A later 16 minor that documents `partialPrefetching` | `cacheComponents` plus `partialPrefetching` | App Shell prefetched by default; URL-specific cached content joins with `prefetch={true}` |

Do not mix the 15 canary model with 16. The upgrade guide tells projects already using experimental PPR to stay on their 15 canary while migrating. Confirm the installed major and minor, read the bundled docs, and only then name flags.

## Enabling and discovery

Read `next.config.*` for `cacheComponents` and `partialPrefetching`. Inspect imports for `use cache`, `cacheLife`, `cacheTag` and the `unstable_` prefixes. Check for `experimental.ppr`, `experimental.dynamicIO`, `experimental.useCache`, `experimental_ppr` and route-level `runtime` exports, which are removed or incompatible in the 16 model.

```ts
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true, // only if the installed minor supports it
}
```

`cacheComponents` requires the Node.js runtime and rejects the `runtime` segment config, including `runtime = 'nodejs'` and the deprecated edge value. If the deployment target is edge-only, stop and route to `nextjs-deployment`; do not force the flag.

## What enters the static shell

| Tree content | Shell behaviour | Condition |
|---|---|---|
| Layouts, nav, headings, static JSX | Prerendered | No request input above them |
| `use cache` output | Prerendered | Lifetime is long enough to store |
| Pure computation, module import, sync file read | Prerendered | Predictable across requests |
| `<Suspense>` fallback | Prerendered | Boundary exists |
| `cookies()`, `headers()`, `searchParams`, unknown `params` | Runtime hole | Contained by Suspense |
| Uncached async data | Runtime hole | Contained by Suspense |
| `Date.now()`, `Math.random()`, `crypto.randomUUID()` | Build error unless handled | `connection()` + Suspense, or `use cache` |
| Short-lived cache (`seconds`, `revalidate: 0`, `expire` under 5 min) | Runtime hole | Explicit short lifetime |
| Client Component | HTML may prerender; interactivity after hydration | `"use client"` leaf |

The shell is prerendered output served immediately, not a TTL cache entry; runtime holes resolve per request. `use cache` joins the shell only when its lifetime is long enough; otherwise it becomes a hole.

## Containment patterns

**Push access down.** Keep the layout synchronous and await the param or cookie inside the component that needs it, inside `<Suspense>`. Awaiting at layout level makes everything below it a hole.

```tsx
export default function Layout({ children, params }) {
  return (
    <>
      <Sidebar />
      <Suspense fallback={<SlugSkeleton />}>
        {params.then(({ slug }) => <SlugHeading slug={slug} />)}
      </Suspense>
      {children}
    </>
  )
}
```

**Extract runtime values into cached arguments.** Read the cookie outside the cache scope, then pass the value to a `use cache` function. The value becomes part of the key, so different sessions produce different entries. The cached component is not in the shell because it is gated behind request data.

**Choose the right non-determinism fix.** For a per-request value, call `connection()` before generating it and wrap the component in Suspense. For one shared value, put `use cache` around it. `performance.now()` is telemetry and is not guarded the same way; do not render it as content.

**Use `use cache: private` only when extraction is impractical.** It can read `cookies()`, `headers()` and `searchParams`, is not stored in a server cache across production requests, and cannot use custom cache handlers. It is excluded from the static shell. Prefer argument passing.

## Dynamic params, App Shell and ISR

`generateStaticParams` still lists concrete params. With Cache Components it must return at least one entry; an empty array is a build error. Known params produce concrete prerendered pages. Unknown params receive the URL-independent App Shell, then upgrade in the background through ISR and are cached for later visitors.

A cached `layout` does not cache its `children`; slots pass through. To prerender a whole route, every segment file it renders needs its own cache treatment.

`dynamicParams` is only available without Cache Components. Do not carry a `dynamicParams = false` instruction into the 16 model; decide unknown-param behaviour through the App Shell/ISR path or an explicit not-found check.

## Bots and metadata

With PPR, metadata can resolve after the shell. HTML-limited crawlers cannot consume that; Next.js detects them, skips the shell and renders dynamically so metadata lands in `<head>`. Full browsers and DOM-capable crawlers may receive streaming metadata.

The bot path re-runs the build-time shell logic. Any build-only data must also be available at request time, or the bot gets a 500 while a person gets the shell. Test with the real user agent; use `htmlLimitedBots` only with a verified list.

## Build errors and fixes

| Error or symptom | Likely cause | Fix |
|---|---|---|
| Blocking route / uncached data outside Suspense | Async read or runtime API not contained | Move it into a boundary or cache it |
| `Date.now()` / random / crypto build error | Non-deterministic value during prerender | `connection()` + Suspense, or one cached shared value |
| `next-request-in-use-cache` | `cookies()`, `headers()` or `searchParams` inside `use cache` | Read outside, pass as an argument, or use `use cache: private` |
| Build hangs around a cached function | Unresolved request Promise passed into `use cache` | Await the value first and pass plain data |
| Empty `generateStaticParams` | Cache Components requires at least one param | Return real params or a deliberate placeholder with handling |
| Nested short-lived cache error | Short cache inside an outer cache without explicit lifetime | Add an explicit `cacheLife` to the outer scope or restructure |

## Migration traps

- Enabling `cacheComponents` is not a rename of `experimental.ppr`; it can surface build errors for previously tolerated uncached data.
- `unstable_cacheLife` and `unstable_cacheTag` imports must become the stable names in 16.
- `runtime = 'edge'` must be removed; Cache Components is Node-only.
- A `"use cache"` file-level directive caches every export, including framework exports such as `generateMetadata`, which must then be async.
- An app that used 15 canary PPR must not copy 16 examples blindly; the containment and flag model changed.

## Verification

```bash
pnpm build
pnpm start
curl -sI http://localhost:3000/<route>
NEXT_PRIVATE_DEBUG_CACHE=1 pnpm start
```

- Build output shows the route prerendered rather than blocking.
- The first HTML chunk contains the shell and fallbacks; the RSC payload follows.
- Warm and cold requests agree with the intended shell/hole split.
- A direct visit and a client navigation both work; dynamic params upgrade through the App Shell.
- A bot user agent receives blocking metadata where required.
- No hydration warning; interaction works after each boundary resolves.

## Sources

- Next.js, "cacheComponents", last updated 2026-10-12, https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents — accessed 2026-12-07.
- Next.js, "Caching", last updated 2026-12-03, https://nextjs.org/docs/app/getting-started/caching — accessed 2026-12-07.
- Next.js, "use cache", last updated 2026-12-04, https://nextjs.org/docs/app/api-reference/directives/use-cache — accessed 2026-12-07.
- Next.js, "use cache: private", last updated 2026-10-15, https://nextjs.org/docs/app/api-reference/directives/use-cache-private — accessed 2026-12-07.
- Next.js, "How to upgrade to version 16", last updated 2026-12-04, https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- Next.js, "generateStaticParams", last updated 2026-11-12, https://nextjs.org/docs/app/api-reference/functions/generate-static-params — accessed 2026-12-07.
