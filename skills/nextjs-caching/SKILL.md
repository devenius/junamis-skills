---
name: nextjs-caching
description: "Use when designing or debugging Next.js cache correctness: what is cached, under which key, for how long, who may see it, and how a mutation makes it correct again. Owns cache models across versions, use cache/cacheLife/cacheTag, revalidateTag/updateTag/refresh, ISR, client router cache, tenant isolation and multi-instance cache handlers. Rendering strategy and streaming belong to nextjs-rendering."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nextjs
  category: full-stack
  kind: capability
---

# Next.js caching

## Purpose and activation

Own cache policy as a correctness and isolation problem first, a performance mechanism second: which layer stores what, which inputs form the key, who is allowed to see the entry, how long it stays fresh, and which mutation makes it correct again. The deliverable is a written key/lifetime/invalidation policy plus cold, warm, mutation and cross-tenant evidence.

Activate when:

- one user or tenant briefly sees another's data after a mutation;
- a page still shows old data after a save, or only some users see the change;
- `revalidateTag` errors, behaves differently after an upgrade, or refreshes the wrong scope;
- a self-hosted deployment runs several replicas and invalidation reaches only one;
- you must decide which routes may be CDN-cached without leaking private data, or ISR, the client router cache or a CDN appears stale;
- a `use cache`, `cacheLife` or `cacheTag` call has no clear owner or lifetime;
- a cache handler, Redis store or remote cache is being introduced.

The task belongs here when the question is **what is stored, under which identity, for how long, and how it is invalidated**. Static/dynamic/streaming output belongs to `nextjs-rendering`.

## When not to use

- Choosing static, cached, dynamic or client output, or placing Suspense: use `nextjs-rendering`.
- A waterfall, bundle or measured Web Vitals problem, or the data function/query/DTO design: use `nextjs-performance` or `nextjs-data-access`.
- Session, role and authorization policy: use `nextjs-authentication`; this skill enforces the cache consequence.
- Multi-instance topology, CDN configuration or runtime selection: use `nextjs-deployment`.
- Redis cluster operation, eviction policy, persistence or query tuning: use `redis` or `redis-caching`; use `database-performance` (planned) for engine query performance. This skill owns only the Next.js handler contract.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Version, router and model | `next` from `package.json` and the lockfile; App Router, Pages Router or both; React major; `cacheComponents` and handler configuration in `next.config.*`. |
| Directives | `use cache`, `use cache: private`, `use cache: remote`, `cacheLife`, `cacheTag`, `unstable_` prefixes. |
| Fetch and routes | `fetch` options (`cache`, `next.revalidate`, `next.tags`), `unstable_cache`, segment `revalidate`, `dynamic`, Route Handler `GET` exports. |
| Mutation surface | Server Actions, Route Handlers, webhooks, background jobs; what each writes and which views depend on it. |
| Identity | Session, tenant, role, locale and feature flags; which values enter a key or must never be shared. |
| Topology | Number of replicas, shared store, serverless or persistent disk, CDN in front, deploy scoping, `deploymentId`. |
| Existing evidence and acceptance | Cache headers, `x-nextjs-cache`, handler logs, `NEXT_PRIVATE_DEBUG_CACHE=1`; the freshness promise, isolation requirement, invalidation latency and proving commands. |

If the version, `cacheComponents` state or cache handler is unknown, stop before naming an API. A mixed migration state is common and must be recorded explicitly.

## Version gates

| Gate | Minimum | Discovery | Fallback |
|---|---|---|---|
| `fetch` not cached by default | 15.0 | Installed major and existing `fetch` options | 13–14 cache `fetch` by default; do not describe 15 defaults there |
| Route Handler `GET` not cached by default | 15.0 | Installed major and route exports | 14 and earlier cache `GET`; pre-16 use `dynamic = 'force-static'` to opt in |
| Client router page segments not reused on navigation | 15.0 | Installed major; `staleTimes`; prefetch behaviour | 14 used a 30s dynamic default; verify before quoting any number |
| `use cache`, `cacheLife`, `cacheTag` stable | 16.0 with `cacheComponents` | Config, imports, `unstable_` prefix | 15 experimental `unstable_` names; pre-15 `unstable_cache`/fetch options |
| `revalidateTag(tag, profile)` | 16.0 | Installed major and call sites | 15 and earlier accept one argument; 16 single-argument is deprecated and a TypeScript error |
| `updateTag` and `refresh` | 16.0 | Installed major and imports | Pre-16: `revalidateTag`/`revalidatePath` plus `router.refresh()` |
| `cacheHandlers` (plural, `use cache`) | 16.0 | Config and bundled types | Legacy `cacheHandler` (singular) for server/ISR cache; different contract |

## Workflow

1. **Discover the model.** Record version, router, `cacheComponents`, handler configuration and existing directives. Name the model: pre-Cache-Components, Cache Components, or mixed.
2. **Inventory and classify.** For every route and data function, list request memoization, data/`use cache`, route/ISR, client router and CDN, then classify each value as public slow-changing, public fast-changing, per-user, per-tenant or secret. Cache only the first two by default.
3. **Design the key before the TTL.** Include URL, params, search params, tenant and user scope where relevant. Keep high-cardinality filters out of shared keys when filtering in memory is cheaper.
4. **Choose an explicit lifetime.** Use a named `cacheLife` profile or a deliberate TTL. Document fresh/stale/expire expectations with the product owner; "default" is not a policy.
5. **Design invalidation.** Name the mutation, the tags it touches and the exact API. Prefer narrow tags and a documented tag ownership map over broad buckets.
6. **Decide multi-instance behaviour.** If the default per-instance memory is not acceptable, specify a shared handler, tag coordination, eviction and the failure mode when the store is down.
7. **Verify.** Test cold and warm reads, same-user mutation-then-read, different-user and different-tenant reads, cross-instance invalidation, deploy scoping and CDN headers.

## Cache layers

| Layer | Stores | Scope | Invalidated by |
|---|---|---|---|
| Request memoization | Deduplicated `fetch` or `React.cache` results within one render pass | One request; not shared, not durable | End of request |
| Data cache / `use cache` | Serialized function or component output, in memory by default | Process or shared handler; shared across users | `cacheLife`, tags, deploy/code hash |
| Full route / static shell / ISR | Prerendered HTML and RSC payload | Deployment or durable store | `revalidatePath`, tags, time, new deploy |
| Client router cache | Rendered route segments in browser memory | One browser session | Stale time, `updateTag`, `revalidatePath`, `expire: 0`, reload |
| CDN | HTML/RSC responses at the edge | Shared edge | `s-maxage`, CDN purge; not `revalidateTag` alone |

`React.cache` is request-scoped and isolated inside `use cache`, so it deduplicates work but cannot carry state into a cached scope.

## Keys and identity

A `use cache` key is derived from the function id and signature, serializable arguments, captured closure values, an implementation hash, runtime environment variables and the build/deployment identity. The project does not write the string key; it controls the inputs.

- Pass tenant and user identifiers explicitly when the result differs by them. A captured variable is part of the key; rely on that deliberately, not accidentally.
- Keep keys low-cardinality where possible: cache by category or language and filter price, search text or pagination in memory.
- Never place a secret, raw session token or unbounded user input into a tag or key.
- Treat `deploymentId` and build id as part of the key: a new deploy may start empty or reuse entries only while code and env inputs match. `revalidatePath` uses implicit path soft tags, so it is broader than a precise tag.

## Cache Components policy

`use cache` caches shared output and contributes to the static shell when its lifetime is long enough. `use cache: private` may read `cookies()`, `headers()` and `searchParams`, is excluded from the shell and is not stored in a server cache across production requests. `use cache: remote` stores through a durable handler for cross-instance reuse, at the cost of a network lookup.

| Profile | stale | revalidate | expire | Use |
|---|---|---|---|---|
| `default` | 5m | 15m | never | Explicit fallback only |
| `seconds` | 30s | 1s | 60s | Real-time; excluded from prerender |
| `minutes` | 5m | 1m | 1h | Frequently updated |
| `hours` | 5m | 1h | 1d | Multiple updates per day |
| `max` | 5m | 30d | 1y | Rarely changing, tag-invalidated |

Short-lived caches (`seconds`, `revalidate: 0`, or `expire` under five minutes) become runtime holes; `nextjs-rendering` owns shell placement.

## Invalidation

| API | Where | Semantics | Use |
|---|---|---|---|
| `updateTag(tag)` | Server Action only (16+) | Expires immediately, re-renders current route, clears client cache | Read-your-own-writes after a form or profile save |
| `revalidateTag(tag, 'max')` | Server Action or Route Handler | Marks stale; serves stale while refreshing; leaves client cache intact | Background refresh where a short delay is acceptable |
| `revalidateTag(tag, { expire: 0 })` | Server Action or Route Handler | No stale serving; in a Server Action also clears client cache | Webhook or immediate expiry where `updateTag` is unavailable |
| `revalidatePath(path)` | Server Action or Route Handler | Invalidates path soft tags; broader convenience over tags | You do not know the tags, or a whole route changed |
| `refresh()` | Server Action only (16+) | Reruns dynamic work for the current route; does not invalidate server cache | A client-visible count or list must refetch without a tag |
| `router.refresh()` | Client Component | Refetches the current route from the client | Pre-16 client refresh fallback; not a server-cache API |

Tags must be registered by `cacheTag` or `fetch(..., { next: { tags } })`; revalidating an unregistered tag does nothing. Tags are case-sensitive, limited to 256 characters, and a single `cacheTag` call accepts up to 128. A revalidation is triggered by the next request, not by the call itself, so not every page refreshes at once.

Tag naming should be stable and granular: `post:123`, `tenant:42:invoices`, `product:987:price`. Keep an ownership map in the repository and avoid broad `data` or `all` tags that turn every mutation into a site-wide purge. For a webhook, verify its signature before accepting a tag, and pass `{ expire: 0 }` when immediate expiry is required outside a Server Action.

## Tenant and user isolation

The highest-severity failure is a shared entry containing one customer's data. Cache only public, shared data in `use cache` without an identity key. Use `use cache: private` or no shared cache for session data, authorization results and per-user views.

- Include tenant id whenever data is tenant-scoped, even if the URL already implies it; a rewritten or shared URL can collide.
- Never cache an authorization decision longer than the permission can change. Re-check at the data or mutation boundary.
- Do not put private content in a prerendered shared shell. A static shell may contain the layout; the personal region must be a suspended private or dynamic hole.
- Test with two users in the same tenant and two tenants, and do not trust a CDN cache key that omits cookies, `Vary` dimensions or tenant path segments.

## Multi-instance and CDN behaviour

The default `use cache` store is an in-memory LRU per process; ISR and the server cache default to per-instance disk. In a multi-replica or serverless deployment, an invalidation on one instance does not reach the others.

- Use `use cache: remote` with a configured `cacheHandlers.remote` handler for durable cross-instance entries. The handler contract includes `get`, `set`, `refreshTags`, `getExpiration` and `updateTags`; entries carry a single-use `ReadableStream` that must be consumed once and re-created on read.
- Legacy `cacheHandler` (singular) covers the server/ISR cache and uses `get`, `set`, `revalidateTag` and `resetRequestCache`. Do not confuse the two contracts.
- Coordinate tags in shared storage: `updateTags` writes invalidation timestamps, `refreshTags` syncs once per request, and `getExpiration` returns the newest timestamp. Otherwise `revalidateTag` updates only the receiving pod.
- Bound the store with a TTL or size-based eviction, serialize `Buffer`/`Map` values correctly, and handle `get`/`set` failures: a failed `get` must miss, not throw; a failed `set` loses the entry but must not fail the response.
- New deploys may invalidate entries. With Turbopack and a durable handler, entries can survive while code, env and Next.js version match; with the in-memory handler they do not. State which applies.

Next.js sets `Cache-Control` by output: static `s-maxage=31536000`; ISR `s-maxage=<revalidate>, stale-while-revalidate=...`; dynamic `private, no-cache, no-store, max-age=0, must-revalidate`. A CDN may still serve its copy after `revalidateTag`; purge the CDN for both HTML and RSC variants when on-demand freshness matters. Preserve `_rsc` in the cache key and forward the `rsc` header; otherwise navigation breaks or variants collide.

## Correctness, security, performance and operations

**Correctness.** One key, one identity scope, one explicit lifetime. A mutation must invalidate every view that depends on it, and a cache miss must recompute the same value as a hit. Test mutation-then-read for the writer and a different reader.

**Security.** Cache keys are an authorization boundary. A public entry must not contain private fields, and a private entry must not be served to another identity. Do not cache secrets. Protect revalidation endpoints with authentication and signature checks; a public tag endpoint lets anyone purge the site. Review `Vary`, cookies and CDN keying for cache poisoning.

**Performance.** A cache only helps at a useful hit rate. High-cardinality keys, very short lifetimes and per-user entries often add cost without benefit. Remote caching adds a network round trip; justify it with measured origin load or rate limits, not intuition. Avoid stampedes with coalescing or a short lock where the store supports it.

**Operations.** Cache behaviour changes with deploys, handler versions and CDN configuration. Monitor hit ratio, origin load, invalidation latency and error rate. Use `NEXT_PRIVATE_DEBUG_CACHE=1` in a production-like run and record `HIT`/`STALE`/`MISS`/`REVALIDATED` evidence.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Tenant leakage | Find the shared key; add tenant/user scope or move to private/no cache; test two tenants immediately. |
| Stale authorization | Stop caching the decision; re-check at the data boundary and shorten lifetime to the permission window. |
| Over-broad tag | Replace `data` with resource ids; document ownership; verify the tag matches exactly one mutation family. |
| Tag never matches | Confirm `cacheTag`/`next.tags` registration, case, length and call path; inspect the handler's tag index. |
| Stale after save | Use `updateTag` for read-your-writes, or `{ expire: 0 }` outside a Server Action; `'max'` intentionally serves stale. |
| Invalidation reaches one pod | Add shared tag coordination via `refreshTags`/`updateTags`; verify on two instances. |
| CDN serves old HTML | Purge the CDN after server invalidation; check `s-maxage`, `_rsc` and RSC variant keying. |
| Deploy starts cold | Expected for in-memory/deployment-scoped entries; warm critical routes or use a durable handler. |

## Verification and completion criteria

Use project commands and distinguish **passed**, **failed** and **not run**.

```bash
pnpm build
pnpm start
curl -sI http://localhost:3000/<route>
NEXT_PRIVATE_DEBUG_CACHE=1 pnpm start
```

Then verify:

- cold and warm reads produce the expected `HIT`/`MISS`/`STALE` behaviour and headers;
- a mutation by user A is visible to A immediately (or within the stated policy) and not to user B;
- the same check across two tenants and two replicas;
- `revalidateTag` reaches every instance through the shared tag state;
- a deploy either preserves or invalidates the entry as documented;
- CDN HTML and RSC variants are purged or expire together;
- the tag ownership map and key/lifetime table are committed with the change.

Complete when every cached value has an owner, key, audience, lifetime and invalidation path; isolation is proven with two identities; multi-instance and CDN behaviour are stated; and unverified assumptions are labelled.

## Related first-party skills

All `nextjs-*` siblings are ready. Load only what the task needs.

| Skill | Load when | Boundary |
|---|---|---|
| `nextjs` | The task spans several Next.js boundaries | Family selection |
| `nextjs-rendering` | Output mode, PPR shell, Suspense or runtime API containment is the question | Rendering owns output; caching owns lifetime/identity |
| `nextjs-data-access` | The cached function, query or DTO is the problem | Data layer |
| `nextjs-backend` | The mutation or webhook that triggers invalidation is being designed | Mutation boundary |
| `nextjs-authentication` | Session or permission changes invalidate cached data | Authorization policy |
| `nextjs-deployment` | Replicas, handlers, CDN or deploy scoping dominate | Infrastructure |
| `nextjs-testing` | Cross-user or cross-instance cache tests need a harness | Test implementation |
| `nextjs-migration` | An upgrade changes cache defaults or API signatures | Migration mechanics |
| `redis` / `redis-caching` | The shared store itself needs design or operations | External store |

## External recommendations

None. Caching semantics are version- and infrastructure-specific, and the official documentation plus the project's own handler and topology are authoritative. No external skill is bundled. If a store such as Redis is already a project dependency, use its own documentation; this skill owns only the Next.js handler contract.

## Sources

- Next.js, "Caching" (last updated 2026-12-03), https://nextjs.org/docs/app/getting-started/caching — accessed 2026-12-07.
- Next.js, "Revalidating" (2026-11-11), https://nextjs.org/docs/app/getting-started/revalidating — accessed 2026-12-07.
- Next.js, "How to upgrade to version 16" (2026-12-04), https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- Next.js, "How to upgrade to version 15" (2026-10-15), https://nextjs.org/docs/app/guides/upgrading/version-15 — accessed 2026-12-07.
- Next.js, "Caching and Revalidating (Previous Model)" (2026-08-18), https://nextjs.org/docs/app/guides/caching-without-cache-components — accessed 2026-12-07.
- Next.js, "cacheHandlers" (2026-10-14), https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers — accessed 2026-12-07.
- Next.js, "Using a CDN with Next.js" (2026-08-25), https://nextjs.org/docs/app/guides/cdn-caching — accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Cache model matrix](references/cache-model-matrix.md) | Comparing versions, defaults, flags and API availability before advising |
| [Keys and isolation](references/keys-and-isolation.md) | Designing keys, tagging, tenant/user scope or proving cache isolation |
| [Invalidation playbook](references/invalidation-playbook.md) | Choosing between `updateTag`, `revalidateTag`, `revalidatePath` and `refresh`, or recovering a stale view |
| [Multi-instance caching](references/multi-instance-caching.md) | Configuring a cache handler, coordinating tags or operating replicas and a CDN |
| [Sources](references/sources.md) | Checking a version gate, a dated default or the official page behind a caching rule |
