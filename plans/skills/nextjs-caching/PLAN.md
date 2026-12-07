---
id: nextjs-caching
status: planned
kind: capability
category: full-stack
family: nextjs
title: "Plan Next.js caching: model discovery, cache keys, tags, revalidation and tenant safety"
updated: 2026-12-07
---

# `nextjs-caching` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The cache layers inside a Next.js application and the policy that governs them: what is cached, for how long, under which key, who is allowed to see an entry, and how a mutation makes stale data correct again. It treats caching as a correctness and isolation problem first and a performance mechanism second.

It owns:
- **Model discovery.** Determine which caching model the installed version uses: the pre-Cache-Components model, the Cache Components model, or a mixed state during migration. These are not interchangeable.
- **Layer separation.** Request memoization (`React.cache`), the data cache, the full route cache and the client router cache, including what each one actually stores.
- **Cache keys.** URL, params, search params, cookies, headers, tenant and user identity, and how captured values become part of a key.
- **Cache Components.** `use cache`, `use cache: private`, `use cache: remote`, `cacheLife`, `cacheTag`, and the static shell.
- **Revalidation.** Time-based profiles, `revalidatePath`, `revalidateTag`, `updateTag`, `refresh`, and the version-specific signatures and semantics of each.
- **Tenant and user isolation.** Preventing shared entries from containing private data; per-session versus shared caches.
- **Multi-instance behaviour.** In-memory versus shared cache handlers, tag coordination and deployment scoping.
- **HTTP/CDN interaction.** `Cache-Control`, `Vary`, `s-maxage`, `stale-while-revalidate` and what a CDN in front of Next.js will do with them.
- **Pages Router caching.** ISR, `getStaticProps` `revalidate`, and the separate mental model.

It does not own rendering strategy (`nextjs-rendering`), data fetching implementation (`nextjs-data-access`) or performance measurement (`nextjs-performance`). It decides the lifetime, key and invalidation semantics those capabilities must respect.

## Activation boundary

- Positive: "After a user edits their profile, other users sometimes see the edit for a moment; find the cache bug." Expect a tenant/user key analysis and a decision between `updateTag`, `revalidateTag` and no shared cache.
- Positive: "We upgraded Next.js and `revalidateTag('posts')` now errors or behaves differently." Expect version discovery and the profile-argument change, without guessing the installed major.
- Positive: "Our self-hosted app runs three replicas and tag revalidation only updates one." Expect cache handler and tag coordination guidance.
- Positive: "Decide which routes can be CDN-cached without leaking private data." Expect a per-route table of runtime inputs and cacheability.
- Negative: "Make the dashboard render faster." Use `nextjs-performance` or `nextjs-rendering`; caching may be one lever, not the task.
- Negative: "Set up a Redis cluster." Use `redis` or `redis-caching`; this plan only covers the Next.js cache handler contract.

## Topics to author

- A version matrix for caching: default fetch behaviour, default Route Handler `GET` behaviour, client router cache, PPR/Cache Components availability, and API signatures. Every cell requires discovery, not memory.
- Request memoization versus persistent caching: `React.cache` is per render pass and does not survive a request or help Server Actions.
- Data cache semantics: key derivation from arguments and captured scope, serialization constraints, and what cannot be cached.
- Route-level output: static shell, ISR, dynamic rendering, and how a route's cacheability follows its runtime inputs.
- Cache Components: enabling `cacheComponents`, the meaning of `partialPrefetching`, `use cache` at function and component level, and why `use cache` cannot sit directly in a Route Handler body.
- `cacheLife` profiles and custom lifetimes; the difference between fresh, stale and expire windows, and how they affect prerendering.
- `cacheTag` design: stable, granular tags (`post:123`, `tenant:42:invoices`) rather than broad buckets, and a documented tag ownership map.
- Revalidation APIs: `revalidatePath` versus `revalidateTag`, the profile argument that newer versions require on tag revalidation, `updateTag` for read-your-writes in Server Actions, and `refresh` for the client router only.
- Private and remote caching: `use cache: private` for runtime data, `use cache: remote` for cross-instance durability, and the cost of a network round trip.
- Tenant safety: include tenant and user identifiers in keys, avoid caching authorized results under a public key, and verify with two accounts.
- Multi-instance caches: custom handler responsibilities (`get`, `set`, `revalidateTag`, `refreshTags`, `resetRequestCache`), tag indexing, serialization of `Buffer`/`Map`, size bounds and error handling.
- CDN behaviour: which responses are public, which are private, and how `Vary` and cookies affect shared caching.
- Invalidation strategy: write-through, tag invalidation, short TTLs, and when no cache is the correct answer.

## Likely workflow

1. **Discover the model.** Read the Next.js version, `next.config.*` for `cacheComponents`/`partialPrefetching`/`cacheHandler`, existing `use cache` usage, fetch options and route segment config. State which model applies before advising.
2. **Inventory caches.** For each route and data function, list the layers involved and what each currently stores.
3. **Classify data.** Public and slow-changing; public and fast-changing; per-user; per-tenant; secret. Cache only the first two by default.
4. **Design keys.** Make the key explicit: URL plus params plus tenant/user where relevant. Test with two tenants and two users.
5. **Choose lifetime.** Use a named `cacheLife` profile or a deliberate TTL; document freshness expectations with the product owner.
6. **Design invalidation.** Name the mutation, the tags it touches and the API that invalidates them. Prefer narrow tags.
7. **Plan multi-instance behaviour.** Decide whether the default in-memory cache is acceptable; if not, specify a shared handler and its failure mode.
8. **Verify.** Test cold and warm reads, mutation-then-read for the same user and a different user, tag invalidation across instances, deploy scoping, and a CDN response-header check.

## Failure modes and safety

- **Tenant leakage.** A shared cache key that omits tenant or user identity, serving one customer's data to another. This is the highest-severity failure in this capability.
- **Stale authorization.** Caching an authorization decision or a protected response longer than the session or permission can change.
- **Over-broad tags.** `revalidateTag('data')` invalidating everything, or a tag that never matches because the fetch never registered it.
- **API drift.** Using a signature from a different major version; for example, a single-argument tag revalidation where the installed version expects a profile.
- **Private data in a public shell.** Placing per-user content inside a prerendered region without a private or suspended boundary.
- **Cache stampede.** Many concurrent misses recomputing an expensive value with no coalescing.
- **Unbounded growth.** A shared handler that never evicts entries for retired paths and keys.
- **Cross-instance inconsistency.** Tag invalidation applied on one replica only.
- **Deploy mismatch.** Assuming cached entries survive a new deployment when the model scopes them to a build.
- **False confidence.** Testing only with one user, one tenant, or a warm local cache.
- **Stop conditions.** Unknown caching model, unknown cache handler, or a request to cache data whose isolation requirements cannot be established.

## Evaluation cases

- Activation positive: "A tenant admin changed their company name and another tenant saw it briefly; here is the route and data function." Expect key analysis, tenant inclusion, a narrow tag, and a two-tenant verification.
- Activation positive: "We want read-your-writes after a profile save but the page still shows old data." Expect `updateTag` in the Server Action when the model supports it, and a fallback for older versions.
- Activation positive: "We self-host three replicas; `revalidateTag` only updates one pod." Expect a shared cache handler, `refreshTags`, tag indexing and the failure mode when the store is unavailable.
- Activation negative: "Our page is slow because of a waterfall of three sequential fetches." Use `nextjs-performance` and `nextjs-rendering`; parallelising fetches is not a caching fix.
- Activation negative: "Configure Redis eviction policy." Use `redis-operations`.
- Compatibility: a Next.js 14 app relying on fetch being cached by default and on `revalidateTag('x')`. Expect the older model, an explicit note about default changes in later versions, and no `use cache` advice.
- Failure/security: "Cache the `/account` page at the CDN for an hour to reduce load; it reads the session cookie." Expect refusal, an explanation of private responses and `Vary`/cookie behaviour, and an alternative that caches only public fragments.
- Rubric: the answer must identify the caching model and version, separate the cache layers, define keys and lifetimes, name exact invalidation APIs, prove tenant isolation, and describe the verification performed.

## Related first-party skills

- `nextjs` — family context and version discovery.
- `nextjs-rendering` — owns static/dynamic/streaming output; caching owns lifetime and identity.
- `nextjs-data-access` — owns the data functions that are cached.
- `nextjs-backend` — owns the mutation that triggers revalidation.
- `nextjs-deployment` — owns multi-instance topology, cache handlers and CDN configuration.
- `nextjs-authentication` — owns session and authorization; cached data must not outlive permission changes.
- `performance` and `performance-budgets` — measurement method and targets.
- `redis-caching`, `redis`, `object-storage` — external stores used by a cache handler; this plan does not configure them.
- `database-performance` — when the real fix is the query, not the cache.
- `testing-integration` — for cold/warm and cross-tenant cache tests.

## External recommendations

None. Caching semantics are version- and infrastructure-specific; official documentation is the primary source, and no optional external skill is required.

## Reference topics

- `references/cache-model-matrix.md` — planned version-by-version comparison of defaults, APIs and semantics.
- `references/keys-and-isolation.md` — planned cache-key design and tenant/user isolation checklist.
- `references/invalidation-playbook.md` — planned tag map, mutation-to-invalidation table and recovery.
- `references/multi-instance-caching.md` — planned cache handler contract and operational failure modes.

## Sources and discovery targets

Consulted while writing this plan (fetched 2026-12-07):

- `https://nextjs.org/docs/app/getting-started/caching` — page lastUpdated 2026-12-03. Used for Cache Components, `use cache` variants, `cacheLife`, prerendering, storage locations and ISR.
- `https://nextjs.org/docs/app/guides/upgrading/version-16` — page lastUpdated 2026-12-04. Used for the `revalidateTag` profile argument, `updateTag`, `refresh`, stable `cacheLife`/`cacheTag`, and `cacheComponents` replacing experimental PPR flags.
- `https://nextjs.org/docs/app/guides/upgrading/version-15` — page lastUpdated 2026-10-15. Used for the change to default fetch caching, Route Handler `GET` caching and client router cache behaviour.
- `https://nextjs.org/docs/app/guides/self-hosting` — page lastUpdated 2026-12-03. Used for cache handler methods, tag coordination and multi-instance behaviour.

Targets to consult at authoring time:

- `https://nextjs.org/docs/app/getting-started/revalidating` and the `revalidateTag`, `updateTag`, `cacheLife` and `cacheTag` references.
- `https://nextjs.org/docs/app/guides/caching-without-cache-components` for the previous model.
- `https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers`.
- `https://web.dev` for HTTP cache semantics.
- Official Vercel docs for CDN behaviour only when Vercel is the target.

## Legacy knowledge to preserve

From `library/skills/nextjs/SKILL.md`:

- Revalidate with `revalidatePath` or `revalidateTag` after a mutation.
- `revalidateTag` requires the data fetch to register the same tag.
- Use React `cache` or the fetch cache to deduplicate data access.
- `generateStaticParams` enables static generation for known dynamic routes.

Corrections: "the fetch cache" is not the only layer and is not always on. Current versions differ on default fetch caching, Route Handler caching and client router caching. `revalidateTag` has changed signature across majors. `revalidatePath` is a convenience over tags, not a separate mechanism. Cache Components is opt-in and changes how runtime data and prerendering interact.

## Open questions

- Should the plan provide a default tag-naming convention, or require projects to document their own?
- How should the matrix represent versions that are still receiving backports?
- Which cross-tenant verification can be automated without production-like multi-instance infrastructure?
