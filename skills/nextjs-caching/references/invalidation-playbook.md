# Invalidation playbook

## When to load this reference

Load when a mutation must make cached data correct, when choosing between `updateTag`, `revalidateTag`, `revalidatePath`, `refresh` and `router.refresh()`, or when a page stays stale after a save. This reference owns the invalidation decision and recovery. Key design is in `keys-and-isolation.md`; handler coordination is in `multi-instance-caching.md`.

## Build a tag map first

Write down the resource, the tag, the owner and the mutations that touch it. A tag without an owner becomes either dead or dangerously broad.

| Resource | Tag | Owner | Invalidated by |
|---|---|---|---|
| Post detail | `post:123` | `lib/posts.ts` | Edit, delete, publish |
| Post list | `posts` or `posts:page:2` | `lib/posts.ts` | Create, delete, reorder |
| Tenant invoices | `tenant:42:invoices` | `lib/invoices.ts` | Invoice create/update/void |
| Product price | `product:987:price` | `lib/pricing.ts` | Price change, currency rule |
| Navigation counts | `nav:user:456` | `lib/nav.ts` | Read state, new notification |

Rules: tags are stable strings, case-sensitive, at most 256 characters; a `cacheTag` call accepts up to 128 tags. Prefer ids over broad names. Do not accept a tag from an unauthenticated request.

## API matrix

| API | Callable from | Version | Stale while refreshing? | Client effects |
|---|---|---|---|---|
| `updateTag(tag)` | Server Action only | 16+ | No; next read waits for fresh data | Re-renders current route and clears prefetched/back-forward client entries |
| `revalidateTag(tag, 'max')` | Server Action, Route Handler | 16 | Yes; longest stale window | None on the client cache |
| `revalidateTag(tag, { expire: 0 })` | Server Action, Route Handler | 16 | No | In a Server Action, clears client cache like `updateTag` |
| `revalidateTag(tag)` | Server Action, Route Handler | 13–15 | Legacy immediate behaviour; deprecated in 16 | Version-specific; do not rely on it in 16 |
| `revalidatePath(path)` | Server Action, Route Handler | 13+ | Immediate tag invalidation; regeneration on next request | Clears client entries for affected paths in current versions |
| `refresh()` | Server Action only | 16+ | Not a cache invalidation; reruns dynamic work | Clears back/forward pages, keeps other prefetched routes |
| `router.refresh()` | Client Component | 13+ | Refetches current route | Client-only; not a server cache API |
| `cacheLife` / `revalidate` | Config or segment | 13+ | Time-based; stale then background refresh | Governs client stale window |

`revalidateTag` marks data stale; a request, not the call itself, triggers regeneration. Pages using the tag refresh as they are visited, not all at once. For a guarantee that the next read is fresh, use `updateTag` in a Server Action or `{ expire: 0 }` elsewhere.

## Reading the profile argument

In Next.js 16 the second argument is required. Only its `expire` is read:

- `'max'` gives a one-year stale window; requests are served stale while revalidation runs.
- Another named/custom profile uses that profile's `expire`.
- `{ expire: 0 }` means no stale serving; the next request blocks on a cache miss/revalidation.
- The deprecated single-argument form behaves like `{ expire: 0 }`, but it is a TypeScript error in 16 and should be migrated.

Use `'max'` for catalogs, docs and blog content where a short delay is acceptable. Use `updateTag` for the user's own edit. Use `{ expire: 0 }` for a webhook or external service that must make data disappear immediately and cannot call a Server Action.

## Playbook by mutation

**User edits their profile.** In the Server Action: write the row, call `updateTag('user:456')`, then redirect or return. The writer sees the change immediately; other readers revalidate on their next request. If the page also shows a count, tag and update that tag too.

**Editor publishes an article.** In the CMS webhook Route Handler: authenticate the signature, validate the slug/id, call `revalidateTag('post:123', { expire: 0 })` and `revalidateTag('posts', 'max')`, then return 200. Purge the CDN for the detail and list URLs if the edge caches them.

**Catalog changed in a batch job.** Use `revalidateTag('products', 'max')` and let visitors trigger background refresh. Avoid one tag per row if the job touches thousands; a category tag plus a short `cacheLife` is usually enough.

**One route changed and tags are unknown.** Use `revalidatePath('/settings')`. Remember it is broader than a precise tag and uses implicit path soft tags; do not use it as the default for every write.

**Only the current user's view is stale.** Prefer `updateTag` for the specific resource, or `refresh()` when no server cache is stale but dynamic work must rerun. `router.refresh()` is the client-only fallback for older versions.

**Content changes on a schedule.** Use a `cacheLife` profile or segment `revalidate`; pair it with a tag for urgent edits. Do not set `revalidate: 0` and then wonder why nothing prerenders.

## Diagnosing "still stale after save"

| Check | Question | Fix |
|---|---|---|
| Tag registration | Did the cached function call `cacheTag`, or the fetch use `next.tags`? | Add the tag at the read site; a tag on the write does nothing |
| Tag spelling | Exact case and value? | Use one shared constant or helper |
| Key scope | Did the mutation affect a different key? | Include the resource and identity in the key |
| API context | Is `updateTag` called outside a Server Action? | Move it or use `revalidateTag` |
| Profile | Does `'max'` intentionally serve stale? | Use `updateTag` or `{ expire: 0 }` |
| Instance | Did invalidation reach only one replica? | Configure `refreshTags`/`updateTags` |
| Client cache | Is the browser serving a prefetched route? | `updateTag`, `revalidatePath`, or a hard navigation |
| CDN | Is the edge serving its own copy? | Purge HTML and RSC variants |
| Deploy | Did a new build change keys or start cold? | Warm critical routes; use a durable handler |
| Mutation timing | Did the write commit before invalidation? | Await the write, then invalidate |

## Tag endpoint safety

A public revalidation endpoint is a denial-of-service lever. Require authentication or an HMAC signature, validate the tag against an allowlist or prefix, reject unknown tags, rate-limit, and log the caller. Never let a request body choose an arbitrary tag and never expose `revalidateTag` in a Client Component.

## Verification

```bash
pnpm build && pnpm start
NEXT_PRIVATE_DEBUG_CACHE=1 pnpm start
```

- Read before and after the mutation as the same user; confirm the expected immediate or stale-then-fresh behaviour.
- Read as a second user and tenant; confirm no cross-identity refresh or leak.
- Trigger the same tag on a second replica; confirm it learns through shared tag state.
- Inspect `x-nextjs-cache` (`HIT`, `STALE`, `MISS`, `REVALIDATED`) and the CDN headers.
- Check the client cache: prefetched route, back/forward and a hard reload.
- Record which API was used, the profile, the tags and the observed latency.

## Anti-patterns

| Pattern | Problem | Fix |
|---|---|---|
| `revalidateTag('data')` | Purges unrelated caches | Narrow resource tags |
| `revalidateTag` in a Client Component | Not callable and not safe | Call a Server Action or Route Handler |
| `updateTag` in a Route Handler | Throws; Server Actions only | Use `revalidateTag` with a profile |
| Tag only on the mutation | Nothing was tagged at the read | Tag inside `use cache` or `next.tags` |
| `revalidatePath('/')` for one row | Over-invalidates the site | Resource tag plus a path for the detail if needed |
| `refresh()` expecting data invalidation | Only reruns dynamic work | Use `updateTag`/`revalidatePath` for server cache |
| Single-argument `revalidateTag` on 16 | TypeScript error and confusing semantics | Add a profile or migrate to `updateTag` |
| Public webhook | Anyone can purge the cache | Authenticate, allowlist and rate-limit |

## Sources

- Next.js, "Revalidating", last updated 2026-11-11, https://nextjs.org/docs/app/getting-started/revalidating — accessed 2026-12-07.
- Next.js, "revalidateTag", last updated 2026-11-16, https://nextjs.org/docs/app/api-reference/functions/revalidateTag — accessed 2026-12-07.
- Next.js, "updateTag", last updated 2026-11-11, https://nextjs.org/docs/app/api-reference/functions/updateTag — accessed 2026-12-07.
- Next.js, "refresh", last updated 2026-11-07, https://nextjs.org/docs/app/api-reference/functions/refresh — accessed 2026-12-07.
- Next.js, "cacheTag", last updated 2026-11-16, https://nextjs.org/docs/app/api-reference/functions/cacheTag — accessed 2026-12-07.
- Next.js, "How to upgrade to version 16", last updated 2026-12-04, https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- Next.js, "How to implement Incremental Static Regeneration (ISR)", last updated 2026-10-14, https://nextjs.org/docs/app/guides/incremental-static-regeneration — accessed 2026-12-07.
