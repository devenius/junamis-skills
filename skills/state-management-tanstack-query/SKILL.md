---
name: state-management-tanstack-query
description: "Implement and review TanStack Query v5 server state: query keys and queryOptions, staleTime and gcTime, retries and errors, cancellation, mutations and optimistic updates, invalidation, SSR and hydration, devtools and tests. Use when cached data is stale or duplicated, keys collide or miss a variable, refetches stampede, a mutation leaves related views stale, an optimistic update overwrites newer data, SSR leaks one user's cache, or the project mixes v4 calls with a v5 install."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: state-management
  category: web-frontend
  kind: capability
---

# TanStack Query state

## Purpose and activation

Own the TanStack Query implementation of server state: key design, query definitions, freshness and garbage-collection policy, error and retry behaviour, cancellation, mutations and invalidation, optimistic updates, SSR and hydration, devtools and tests. The outcome is one cache entry per distinct resource, an explicit freshness policy, and a mutation path that leaves every related view consistent or visibly rolled back.

Activate this skill when:

- a project already uses `@tanstack/react-query` and needs a query, mutation or key convention;
- the same data is fetched under several keys, or a key omits a variable that changes the response;
- stale data flashes, refetches stampede, or `gcTime`/`staleTime` are misunderstood;
- a mutation succeeds but lists, counts or detail views remain stale;
- an optimistic update has no rollback, or a rollback overwrites newer data;
- SSR or hydration produces a mismatch, a double fetch or cross-request data;
- the project is on v5 but uses v4 names such as `cacheTime`, positional arguments or `isLoading` where `isPending` is meant.

This skill implements server-state mechanics; it does not decide whether TanStack Query is the right layer, nor replace HTTP caching policy.

## When not to use

- **Choosing a state owner or data library.** Use `state-management`, `frontend-state` or `react-state`; this skill starts after the decision.
- **Fetch keys, HTTP caching, retry classes, idempotency or offline architecture independent of the library.** Use `frontend-data-fetching`; this skill maps the policy into TanStack Query.
- **Redux Toolkit, Zustand, Jotai, MobX or signals.** Use the matching state-management sibling.
- **Form field state, validation and submission UX.** Use `frontend-forms`; a mutation hook is only the transport.
- **Loading, empty, error and optimistic presentation.** Use `frontend-feedback`; this skill supplies the lifecycle.
- **React rendering, Suspense boundaries, hydration internals or hook cleanup.** Use `react-rendering`, `react-hooks` or `react-performance`.
- **Authentication and authorization.** Use the `authentication*` and `security` skills; a cache is not an authorization boundary.
- **Framework router loaders as the primary data path.** Use the framework skill; integrate the loader cache deliberately instead of duplicating it.

## Project discovery

Record evidence before changing keys or defaults.

| Area | Evidence to collect |
|---|---|
| Versions | `@tanstack/react-query`, `@tanstack/react-query-devtools`, React and the package manager; confirm a v5 API before using object syntax, `gcTime` or `isPending`. |
| Client setup | `QueryClient` construction, `defaultOptions.queries`/`mutations`, provider placement, whether a client is created in module scope or per request. |
| Key inventory | Every `queryKey` and `mutationKey`, the variables it includes, factories or `queryOptions` helpers, and duplicate keys for different resources. |
| Freshness | Current `staleTime`, `gcTime`, refetch-on-mount/focus/reconnect, polling, `placeholderData` and `initialData`. |
| Mutations | `mutationFn`, lifecycle callbacks, `mutate` vs `mutateAsync`, scopes, invalidation targets and optimistic updates. |
| Rendering mode | CSR, SSR, streaming, RSC or router loader; `dehydrate`/`HydrationBoundary` vs `initialData`; where the cache is serialized. |
| Identity | User, tenant and locale scoping; what happens to the cache on sign-out; whether persistence is configured. |
| Devtools and tests | Whether devtools are production-excluded, test client setup, fake-timer and network-mock support. |
| Acceptance | The observable freshness, recovery and traffic behaviour that proves completion, plus the installed major. |

If the project mixes v4 and v5 signatures, stop and establish an upgrade boundary before advising. In v5, `cacheTime` is `gcTime`, `isLoading` means first fetch only (`isPending` means no data), callbacks use object syntax, and `useQuery` receives one options object.

## Workflow

1. **Inventory server state and defer ownership.** List resources, identity scope and consumers. If a value is client-owned, a form draft or URL state, route it to the owning skill instead of caching it.
2. **Design the key first.** Use an array whose first element is the resource and whose later elements are every response-changing variable. Keys are hashed deterministically for object key order; array order and `undefined` still matter. Use a key factory or `queryOptions` so the key and fetcher cannot drift.
3. **Define the query once.** Put `queryKey`, `queryFn`, `staleTime` and `select` in `queryOptions(...)`; reuse it in `useQuery`, `useSuspenseQuery`, `useQueries`, prefetching and `queryClient.query`.
4. **Consume the abort signal.** Accept `{ signal }` in `queryFn`, pass it to `fetch` or the HTTP client, and throw on non-2xx responses. Do not return `undefined`; TanStack Query treats data as defined.
5. **Set freshness by data class.** Defaults are `staleTime: 0` and `gcTime: 5 minutes`. Choose a real policy per resource; `Infinity` still allows manual invalidation, while `'static'` ignores invalidation. Do not use `gcTime` as a freshness setting.
6. **Bound retries and errors.** Client queries retry three times with exponential backoff capped at 30 seconds; server queries default to zero retries. Retry only safe, idempotent failures with a predicate; do not retry `401`, `403`, `404` or validation errors. Normalize errors before they reach the UI.
7. **Cancel stale work.** Cancellation is opt-in through the signal. Before an optimistic update call `cancelQueries` for the affected keys so an in-flight refetch cannot overwrite the patch. Treat `CancelledError` as cancellation, not failure.
8. **Model mutations explicitly.** Use `useMutation` for writes, `mutateAsync` when the caller must await, and `scope` when the same entity must serialize. Invalidate the exact key, related lists and counts after success; return the invalidation promise from `onSettled` when pending state should cover the refetch.
9. **Optimize only with rollback.** In `onMutate`, cancel, snapshot the previous data, write the optimistic value, and return the snapshot. In `onError`, restore it; in `onSettled`, invalidate. Prefer UI-only optimism via `variables` when only one component needs it.
10. **Handle SSR per request.** Create a `QueryClient` inside the request/app instance, prefetch on the server, `dehydrate`, and wrap the tree in `HydrationBoundary`. Set a non-zero `staleTime` to avoid an immediate double fetch, and never share a module-level client between users.
11. **Verify with the cache, not only the DOM.** Assert key identity, retry counts, cancellation, invalidation, optimistic rollback, cache isolation after sign-out, and two concurrent SSR requests. Record commands and what was not exercised.

### Freshness and cache decision table

| Data class | `staleTime` | `gcTime` | Refetch triggers |
|---|---|---|---|
| Immutable reference data | `Infinity` or `'static'` when invalidation is never needed | Session or longer | Manual/prefetch only |
| Slowly changing catalog | Minutes | 5–30 minutes | Mount/focus if stale, manual invalidation |
| User-specific list | 30–60 seconds | 5 minutes | Focus/reconnect and mutation invalidation |
| Rapidly changing operational data | 0–5 seconds | 1–5 minutes | Polling or explicit refetch; consider websockets |
| Detail derived from a list | Seed with `initialData` plus `initialDataUpdatedAt` | Inherit list | Refetch on stale or invalidation |

### Correctness, security, performance and accessibility

- **Correctness.** One key per distinct response. Include tenant, locale, filters, pagination and user scope. Do not put a payload in a key. `select` must not mutate cached data; structural sharing keeps unchanged JSON-compatible results referentially stable.
- **State semantics.** `isPending` means no data yet; `isLoading` is `isPending && isFetching`; `isFetching` also covers background refetches. Use `placeholderData: keepPreviousData` for pagination, not to fake freshness. `initialData` is persisted to the cache; `placeholderData` is not.
- **Mutations.** `mutate` callbacks passed at call time do not run after unmount. In 5.108.x the documented callbacks receive a context object with `client`; older v5 code closes over `useQueryClient()`. Confirm the installed version before copying either form.
- **Security.** Scope caches by user and tenant and call `queryClient.clear()` on sign-out when appropriate. Do not persist tokens, full personal records or another user's data. Server state serialization must be XSS-safe; use a safe serializer, not raw `JSON.stringify` in custom SSR. Never treat cached permissions as authorization.
- **Performance.** Raise `staleTime` before adding refetch suppression. Narrow subscriptions with `select` or `notifyOnChangeProps`; avoid new object identities from selectors. Prefetch on intent, parallelize independent queries, and keep `gcTime` finite on the client. Devtools add weight; keep them out of production bundles.
- **Accessibility.** Preserve existing content during background refetch, announce errors once through the feedback layer, and do not move focus when a query resolves. A disabled dependent query must not render a permanent loading state; show the real precondition.
- **Version-dependent advice.** v5 uses `gcTime`, object options, `isPending`, `queryOptions`, `skipToken` and `HydrationBoundary`. v4 examples (`cacheTime`, `useQuery(key, fn, options)`, `isLoading` for initial load) must not be applied to a v5 install.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Shared client on the server | User B receives User A's data | Create a client per request; dehydrate only that request |
| Key omits a variable | Changing a filter shows the previous result | Add every response-changing input to the key |
| Key contains an unstable object | Endless refetch or duplicate entries | Serialize to primitives; stabilize the object |
| Defaults left at zero | Refetch on every mount and focus | Set `staleTime` by data class |
| `gcTime: 0` during hydration | Hydration error or missing data | Keep a finite positive `gcTime`; `Infinity` on the server |
| Retrying terminal errors | Auth or 404 delays and request storms | Use a retry predicate; keep server retries at zero |
| Broad invalidation | Every list refetches after one edit | Invalidate the exact key and related prefixes |
| Narrow invalidation | Related count/list stays stale | Map the mutation to all affected keys |
| Optimistic write overwritten | Refetch replaces the pending value | `cancelQueries` before `setQueryData` |
| Rollback clobbers newer data | Failed old mutation restores stale data | Snapshot carefully; invalidate on settle; serialize same-entity mutations |
| `isPending` used for disabled query | Permanent spinner | Use `isLoading`/`isFetching` or render the precondition |
| Sensitive cache after sign-out | Next user sees prior data | Clear or scope the cache on identity change |
| Devtools in production | Bundle or data exposure | Gate on `NODE_ENV`; lazy-load only if required |

Blocked work: state the installed version, the server contract and the missing acceptance criterion. Do not claim a retry or hydration test was run when it was not.

## Verification and completion criteria

Use the project's commands and record pass/fail/not run.

```bash
pnpm exec tsc --noEmit
pnpm test -- <query-or-component-pattern>
pnpm build
```

Test scenarios:

- keys: each variable produces a separate entry; equivalent inputs share one; no two resources collide;
- retries: assert attempt count and delay with fake timers for retryable and terminal errors;
- cancellation: change the key or cancel manually; the signal aborts and no error is shown;
- mutation: success invalidates exact and related keys; failure leaves the UI consistent;
- optimistic: success reconciles, rejection rolls back, and a concurrent refetch is not overwritten;
- pagination/dependent queries: no duplicate or cross-filter pages, disabled query shows the precondition;
- SSR/hydration: initial markup matches, no immediate double fetch, two requests with different users do not share a cache;
- security: sign-out clears user-scoped data and persisted storage contains no secrets;
- devtools: excluded from the production build.

Complete when every query has a documented key and freshness policy, retries and cancellation are bounded, mutations invalidate or roll back, SSR is request-scoped and safe, and the report names remaining risks and unrun checks.

## Related first-party skills

Load only what the task needs. The family entry point decides the data layer; this skill implements TanStack Query.

| Skill | Load when | Boundary |
|---|---|---|
| `state-management` | Library choice, SSR strategy, persistence or migration boundaries are open | Family decision; this skill supplies the TanStack implementation |
| `frontend-state` / `react-state` | Ownership or duplication is unresolved | Ownership; this skill owns cache mechanics |
| `frontend-data-fetching` | Keys, retries, HTTP caching, cancellation or idempotency are the real question | Fetch policy; this skill maps it into TanStack Query |
| `react-hooks` | A `queryFn`, effect or external subscription is leaking or racing | Hook lifecycle |
| `react-rendering` | Suspense, streaming, transitions or hydration dominate | Rendering internals |
| `react-performance` | Render or request waterfalls are measured problems | Profiling and render strategy |
| `react-testing` | Test client, MSW or render harness is missing | Harness design; this skill names the cache scenarios |
| `frontend-feedback` | Loading, empty, error and optimistic presentation is the visible problem | Presentation layer |
| `react` / `frontend` | The task spans routing or application structure | Parent scope |
| `typescript` | Key inference, `queryOptions` generics or error typing is the obstacle | Type-level help |
| `state-management-redux-toolkit` / `state-management-zustand` | The project uses another store and interop is the question | Do not duplicate the cache into it |

## External recommendations

None. No external skill is required and none is bundled. TanStack Query and its devtools are project dependencies, not recommendations. First-party fallback: this skill, its references and the official TanStack Query v5 documentation below.

## Sources

- TanStack Query v5 documentation (installed anchor `@tanstack/react-query` 5.108.6), Overview, Query Keys and Query Options, accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/overview, https://tanstack.com/query/latest/docs/framework/react/guides/query-keys, https://tanstack.com/query/latest/docs/framework/react/guides/query-options
- TanStack Query v5, Important Defaults, Query Retries and Query Cancellation, accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults, https://tanstack.com/query/latest/docs/framework/react/guides/query-retries, https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation
- TanStack Query v5, Mutations, Optimistic Updates and Query Invalidation, accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/guides/mutations, https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates, https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation
- TanStack Query v5, Server Rendering & Hydration and Devtools, accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/guides/ssr, https://tanstack.com/query/latest/docs/framework/react/devtools
- TanStack Query v5, `useQuery` reference (`isPending`, `isLoading`, `placeholderData`, `staleTime`, `gcTime`, retry defaults), accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/reference/useQuery

Version note: this skill targets the v5 API. Confirm the installed major before using `gcTime`, `queryOptions`, `isPending`, `skipToken` or `HydrationBoundary`; v4 examples and older v5 callback signatures differ.

## Reference map

| File | Load when |
|---|---|
| [Implementation](references/implementation.md) | Designing keys and `queryOptions`, choosing freshness, retries, cancellation, dependent or paginated queries, or prefetching |
| [Mutations and invalidation](references/mutations-and-invalidation.md) | Wiring mutations, scopes, invalidation filters, optimistic cache updates or rollback |
| [SSR and devtools](references/ssr-and-devtools.md) | Prefetching, dehydrating, hydrating, request-scoped clients, serialization safety, devtools or test harnesses |
| [Failure modes](references/failure-modes.md) | Diagnosing stale data, key collisions, refetch storms, rollback errors, hydration mismatches or cache leaks |
