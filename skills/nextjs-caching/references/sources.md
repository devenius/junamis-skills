# Next.js caching sources

## When to load this reference

Load when a caching recommendation depends on a version, when a default or API signature needs a citation, or when recording dated evidence for a key, lifetime, invalidation or multi-instance claim. Also load it when the public docs and the installed version may disagree.

## Verified facts

| Fact | Value checked | Source |
|---|---|---|
| `fetch` cached by default | Through Next.js 14; changed in 15.0 | https://nextjs.org/docs/app/guides/upgrading/version-15 |
| Route Handler `GET` cached by default | Through Next.js 14; changed in 15.0 | https://nextjs.org/docs/app/guides/upgrading/version-15 |
| Client router page segments | 15.0 stops reusing page segments on navigation; `staleTimes` remains experimental | https://nextjs.org/docs/app/guides/upgrading/version-15 |
| `staleTimes` defaults | `dynamic` 0s, `static` 5m; changed in 15.0 | https://nextjs.org/docs/app/api-reference/config/next-config-js/staleTimes |
| `cacheComponents` | Stable in 16.0; top-level flag | https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents |
| Cache Components runtime | Node.js only; `runtime` segment config rejected | https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents |
| `use cache` | Experimental in 15.0; stable with Cache Components in 16.0 | https://nextjs.org/docs/app/api-reference/directives/use-cache |
| `cacheLife` / `cacheTag` | Stable in 16.0; `unstable_` prefixes deprecated | https://nextjs.org/docs/app/guides/upgrading/version-16 |
| `cacheLife` profiles | default 5m/15m/never; seconds 30s/1s/60s; minutes 5m/1m/1h; hours 5m/1h/1d; days 5m/1d/1w; weeks 5m/1w/30d; max 5m/30d/1y | https://nextjs.org/docs/app/api-reference/functions/cacheLife |
| Short cache threshold | `revalidate: 0` or `expire` under 5 min excluded from prerender; `stale` under 30s also excluded | https://nextjs.org/docs/app/api-reference/functions/cacheLife |
| Client stale minimum | 30 seconds under Cache Components | https://nextjs.org/docs/app/api-reference/functions/cacheLife |
| `revalidateTag` profile | Required second argument in 16; single argument deprecated and a TypeScript error | https://nextjs.org/docs/app/api-reference/functions/revalidateTag |
| `revalidateTag(tag, 'max')` | Stale-while-revalidate; one-year stale window | https://nextjs.org/docs/app/api-reference/functions/revalidateTag |
| `revalidateTag(tag, { expire: 0 })` | No stale serving; immediate expiry | https://nextjs.org/docs/app/api-reference/functions/revalidateTag |
| `updateTag` | 16.0, Server Actions only; immediate expiry and client refresh | https://nextjs.org/docs/app/api-reference/functions/updateTag |
| `refresh` | 16.0, Server Actions only; reruns current route, does not invalidate server cache | https://nextjs.org/docs/app/api-reference/functions/refresh |
| `cacheHandlers` methods | `get`, `set`, `refreshTags`, `getExpiration`, `updateTags` | https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers |
| Legacy `cacheHandler` methods | `get`, `set`, `revalidateTag`, `resetRequestCache` | https://nextjs.org/docs/app/guides/self-hosting |
| Tag limits | Case-sensitive, 256 characters; up to 128 tags per `cacheTag` call | https://nextjs.org/docs/app/api-reference/functions/cacheTag |
| CDN on-demand revalidation | `revalidateTag` does not purge the CDN; purge separately | https://nextjs.org/docs/app/guides/cdn-caching |
| Dynamic response header | `private, no-cache, no-store, max-age=0, must-revalidate` | https://nextjs.org/docs/app/guides/self-hosting |

The check date is when the page was read, not when the behaviour shipped. Cite the release date separately when the distinction matters.

## Version gates

| Version | Caching-relevant behaviour | Guard |
|---|---|---|
| 13–14 App Router | `fetch` and Route Handler `GET` cached by default; sync request APIs; `unstable_cache`; one-argument `revalidateTag` | Do not prescribe 15/16 defaults or Cache Components |
| 15.0 | `fetch` and `GET` no longer cached; async request APIs with sync compatibility; client router page-segment change; experimental `use cache` | Confirm the minor; `unstable_` imports |
| 15.5–15.x | `next typegen`; experimental Cache Components work may exist in canaries | Do not assume stable 16 semantics |
| 16.0 | Sync access removed; `cacheComponents` and stable PPR; `revalidateTag` profile; `updateTag`; `refresh`; stable `cacheLife`/`cacheTag`/`cacheHandlers` | Re-check every signature |
| 16.x later minors | `partialPrefetching` appears after the first Cache Components release | Verify the installed minor and bundled docs |

A canary or vendor build is not the stable model. The installed `next`, config and handler win over any public example.

## Discovery commands

```bash
node -p "require('next/package.json').version"
node -p "require('react/package.json').version"
rg -n "cacheComponents|partialPrefetching|cacheHandler|cacheHandlers|cacheLife|staleTimes|deploymentId" next.config.*
rg -n "use cache|unstable_cache|unstable_cacheLife|unstable_cacheTag" app
rg -n "cacheTag\(|cacheLife\(|revalidateTag\(|revalidatePath\(|updateTag\(|refresh\(" app
rg -n "cache:\s*['\"]|next:\s*\{[^}]*revalidate|next:\s*\{[^}]*tags" app
rg -n "export const (revalidate|dynamic|dynamicParams|fetchCache)" app
```

Run these in every app of a monorepo. A root lockfile version does not prove which `next` a workspace resolves.

## Interpreting a caching claim

1. Name the major and minor, the router and the cache model.
2. Name the layer: request memoization, data/`use cache`, full route/ISR, client router or CDN.
3. Name the key inputs and the audience.
4. Name the lifetime and the invalidation API with its exact signature.
5. State observed evidence: `x-nextjs-cache`, `Cache-Control`, handler logs, two-user test, two-replica test.
6. Mark unrun checks **not run**.

A docs citation supports a default or contract. It does not prove the project's handler is shared, that its CDN honours `Vary`, that its tags are registered, or that its keys include tenant identity. Those need project evidence.

## Claims to avoid

- "Fetch is cached by default" without a version. False on 15+.
- "Route Handler GET is always cached." False on 15+.
- "`revalidateTag('x')` is current." In 16 it is deprecated; use a profile or `updateTag`.
- "`updateTag` works in a Route Handler." It is Server Actions only.
- "`refresh()` invalidates cached data." It reruns dynamic work; it does not invalidate the server cache.
- "`use cache` is available in any Next.js 15 app." It is experimental and config-gated.
- "The CDN will pick up `revalidateTag`." It will not; purge it.
- "The cache survives deploys." Only with a durable handler and matching key inputs.
- "A warm local read proves the policy." It proves one process.

## Sources

- Next.js, "Caching" (2026-12-03) — https://nextjs.org/docs/app/getting-started/caching.
- Next.js, "Revalidating" (2026-11-11) — https://nextjs.org/docs/app/getting-started/revalidating.
- Next.js, "Caching and Revalidating (Previous Model)" (2026-08-18) — https://nextjs.org/docs/app/guides/caching-without-cache-components.
- Next.js, "How to upgrade to version 16" (2026-12-04) — https://nextjs.org/docs/app/guides/upgrading/version-16.
- Next.js, "How to upgrade to version 15" (2026-10-15) — https://nextjs.org/docs/app/guides/upgrading/version-15.
- Next.js, "cacheComponents" (2026-10-12) — https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents.
- Next.js, "use cache" (2026-12-04) — https://nextjs.org/docs/app/api-reference/directives/use-cache.
- Next.js, "cacheLife" (2026-12-01) — https://nextjs.org/docs/app/api-reference/functions/cacheLife.
- Next.js, "cacheTag" (2026-11-16) — https://nextjs.org/docs/app/api-reference/functions/cacheTag.
- Next.js, "revalidateTag" (2026-11-16) — https://nextjs.org/docs/app/api-reference/functions/revalidateTag.
- Next.js, "updateTag" (2026-11-11) — https://nextjs.org/docs/app/api-reference/functions/updateTag.
- Next.js, "refresh" (2026-11-07) — https://nextjs.org/docs/app/api-reference/functions/refresh.
- Next.js, "cacheHandlers" (2026-10-14) — https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers.
- Next.js, "How to self-host your Next.js application" (2026-12-03) — https://nextjs.org/docs/app/guides/self-hosting.
- Next.js, "Using a CDN with Next.js" (2026-08-25) — https://nextjs.org/docs/app/guides/cdn-caching.
- Next.js, "staleTimes" (2026-03-03) — https://nextjs.org/docs/app/api-reference/config/next-config-js/staleTimes.

All pages accessed 2026-12-07. When the installed version differs, prefer the docs bundled in `node_modules/next/dist/docs/`.
