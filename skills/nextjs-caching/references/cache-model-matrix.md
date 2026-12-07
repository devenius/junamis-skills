# Next.js cache model matrix

## When to load this reference

Load when the installed Next.js version decides which caching APIs exist, what the defaults are, or whether a recommendation from another project applies. Load it before naming a cache directive, default, or invalidation signature. Rendering output is in `nextjs-rendering`; this file owns cache semantics.

## Which model is installed?

| Model | Typical versions | Detection | Defining rule |
|---|---|---|---|
| Pre-Cache-Components | 13–15 | `cacheComponents` absent; `use cache` absent; `unstable_cache` and fetch options present | Data is dynamic by default; shared caching is opt-in per fetch/function/route |
| Cache Components | 16+ | `cacheComponents: true`; `use cache`; stable `cacheLife`/`cacheTag` | Shared caching is explicit per function/component; PPR shell plus runtime holes |
| Mixed migration | Any upgrade window | Both patterns present; `experimental` flags or `unstable_` imports remain | Treat as unverified until every call site is classified |

Record the exact major and minor. A 15 canary with experimental PPR is not the 16 Cache Components model, and a 16 app that has not enabled `cacheComponents` does not get `use cache`.

## Defaults by version

| Behaviour | 13–14 | 15 | 16 without `cacheComponents` | 16 with `cacheComponents` |
|---|---|---|---|---|
| `fetch` without options | Cached by default | Not cached | Not cached | Dynamic by default; opt into `use cache` |
| Route Handler `GET` | Cached by default | Not cached | Not cached | Follows the page prerender model |
| Client router page segments | Reused on navigation (dynamic default about 30s) | Not reused; static prefetch about 5m; `staleTimes` experimental | Not reused by default; prefetch model changed again in 16 | `cacheLife` stale, minimum 30s |
| Shared function cache | `unstable_cache` / fetch cache | `unstable_cache`; experimental `use cache` | `unstable_cache` | `use cache` with `cacheLife` |
| PPR | Experimental or absent | Experimental canary only | Absent | Default PPR via `cacheComponents` |
| Async request APIs | Sync | Async with sync compatibility | Async only | Async only |

These are defaults, not guarantees for a patched or vendor build. Confirm with the installed docs and a production request.

## API availability

| API | Introduced / stable | Scope | Notes |
|---|---|---|---|
| `fetch` `cache`/`next.revalidate`/`next.tags` | 13 | Per request | Default changed in 15 |
| `unstable_cache` | 13 | Non-fetch function | Still the pre-16 shared cache tool |
| `React.cache` | 18 / App Router | One render pass | Request memoization only |
| `revalidatePath` | 13 | Route path | Soft-tag convenience over tags |
| `revalidateTag(tag)` | 13 | Tag | 16 requires a profile; single argument deprecated |
| `revalidateTag(tag, profile)` | 16 | Tag | `'max'` = stale-while-revalidate; `{ expire: 0 }` = immediate |
| `cacheComponents` | 16 stable | App-wide config | Replaces experimental PPR, `dynamicIO`, `useCache` |
| `use cache` | 15 experimental; 16 stable | Function/component/file | Requires Cache Components in 16 |
| `use cache: private` | 16 | Request-scoped function | May read cookies/headers/searchParams |
| `use cache: remote` | 16 | Durable shared handler | Network lookup; cross-instance |
| `cacheLife` / `cacheTag` | 15 `unstable_`; 16 stable | Inside a cache scope | Stable import names in 16 |
| `updateTag` | 16 | Server Action only | Immediate expiry + client refresh |
| `refresh` | 16 | Server Action only | Reruns current route; no server-cache invalidation |
| `cacheHandler` (singular) | 14.1 stable | Server/ISR cache | `get`, `set`, `revalidateTag`, `resetRequestCache` |
| `cacheHandlers` (plural) | 16 stable | `use cache` handlers | `get`, `set`, `refreshTags`, `getExpiration`, `updateTags` |
| `staleTimes` | 14.2 experimental | Client router | Not a server cache control |

## Version gates in practice

**Next 13–14.** Existing advice that "fetch is cached by default" is correct, but not for 15+. `revalidateTag('x')` is the only signature. Do not prescribe `use cache`, `updateTag`, `refresh` or Cache Components. Async request APIs are not the model.

**Next 15.** `fetch` and Route Handler `GET` are no longer cached by default. Async request APIs are Promises with a temporary synchronous path. `use cache`, `cacheLife` and `cacheTag` exist in experimental form; do not present the stable 16 API. Client router page segments are no longer reused on navigation by default. Check whether `staleTimes` is configured; it is experimental.

**Next 16.** Sync request access is gone. `cacheComponents` enables stable `use cache`, `cacheLife`, `cacheTag` and PPR. `revalidateTag` requires a profile; `updateTag` and `refresh` are available only in Server Actions. `cacheHandlers` is stable; the older `cacheHandler` still covers the server/ISR cache. `partialPrefetching` appears in later 16 minors; verify the installed minor before using it.

## Discovery

```bash
node -p "require('next/package.json').version"
rg -n "cacheComponents|partialPrefetching|cacheHandler|cacheHandlers|cacheLife|staleTimes" next.config.*
rg -n "use cache|unstable_cache|unstable_cacheLife|unstable_cacheTag" app
rg -n "cache:|next:\s*\{[^}]*revalidate|next:\s*\{[^}]*tags" app
rg -n "export const (revalidate|dynamic|dynamicParams|fetchCache)" app
rg -n "revalidateTag|revalidatePath|updateTag|refresh\(" app
```

Also inspect the lockfile for duplicate `next` versions, the React major, and the deployment target. A monorepo can run two models in different apps.

## Decision rules

1. Name the model before choosing an API. If the app is mixed, classify each route and data function separately.
2. Prefer the project's existing pattern over introducing a second cache model in one feature.
3. In 16 with Cache Components, use `use cache` plus an explicit `cacheLife`; do not also wrap the same value in `unstable_cache`.
4. In pre-16, use `fetch` options or `unstable_cache` with tags and `revalidate`; do not promise Cache Components features.
5. Use `revalidateTag(tag, 'max')` for background freshness, `updateTag` for read-your-writes, and `{ expire: 0 }` for immediate expiry outside a Server Action.
6. Do not treat the client router cache as a server cache; it is per browser and invalidated separately.
7. Re-check the signature after every major upgrade; a TypeScript error on a one-argument `revalidateTag` is a version signal, not a broken editor.

## Mixed-state examples

| Observation | Likely state | Safe next step |
|---|---|---|
| `use cache` present but no `cacheComponents` | Copied 16 example into a pre-16 app or partial migration | Remove the directive or complete the migration; do not assume it caches |
| `experimental.ppr` and `cacheComponents` both set | Upgrade in progress | Remove the experimental PPR flag and follow the migration guide |
| `unstable_cacheLife` import on 16 | Not migrated | Rename to stable `cacheLife`; verify the config |
| `revalidateTag('x')` on 16 | Deprecated signature | Add a profile or move to `updateTag` where appropriate |
| Two `next` versions in a workspace | Multiple apps or a hoisting bug | Resolve per app; never apply one version's advice to the other |
| Cache works warm locally, not in production | Per-instance memory or deployment scoping | Inspect handler, replicas and deploy ID |

## Sources

- Next.js, "Caching", last updated 2026-12-03, https://nextjs.org/docs/app/getting-started/caching — accessed 2026-12-07.
- Next.js, "Caching and Revalidating (Previous Model)", last updated 2026-08-18, https://nextjs.org/docs/app/guides/caching-without-cache-components — accessed 2026-12-07.
- Next.js, "How to upgrade to version 16", last updated 2026-12-04, https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- Next.js, "How to upgrade to version 15", last updated 2026-10-15, https://nextjs.org/docs/app/guides/upgrading/version-15 — accessed 2026-12-07.
- Next.js, "cacheComponents", last updated 2026-10-12, https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents — accessed 2026-12-07.
- Next.js, "cacheHandlers", last updated 2026-10-14, https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers — accessed 2026-12-07.
- Next.js, "staleTimes", last updated 2026-03-03, https://nextjs.org/docs/app/api-reference/config/next-config-js/staleTimes — accessed 2026-12-07.
