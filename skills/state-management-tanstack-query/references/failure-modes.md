# TanStack Query failure modes

## When to load this reference

Load when cached data is stale, duplicated or leaking, refetches stampede, a mutation or rollback is inconsistent, hydration mismatches, or the devtools shows a cache state that the code does not explain.

## Triage sequence

1. Open the devtools and locate the query by key. Record `status`, `fetchStatus`, `dataUpdatedAt`, observers and whether the entry is stale.
2. Compare the key in the panel with the variables used by the fetcher. A mismatch is usually a missing input or an unstable object.
3. Confirm the installed version. v4 and v5 differ in option names, hook signatures and loading flags.
4. Reproduce with a fresh `QueryClient`; a polluted cache makes every observation ambiguous.
5. For refetch volume, count requests during mount, focus, reconnect and a mutation. Identify which trigger fired.
6. For mutations, log `onMutate`, `onError` and `onSettled` ordering and inspect the snapshot before and after.
7. For SSR, repeat with two users and compare the dehydrated payload with the rendered markup.

## Key and cache failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| Changing a filter shows old data | Key omits the filter or page | Add every response-changing input to the key |
| Two components fetch “the same” data twice | Keys differ by object identity, order or an extra `undefined` | Canonicalize to primitives and one fixed shape |
| Endless refetch | Key is recreated each render or the query function changes identity | Stabilize the key; define `queryOptions` at module scope |
| Correct data under the wrong resource | Key prefix collision or a shared first element | Namespace the first element and keep prefixes meaningful |
| Cache grows without bound | `gcTime: Infinity` or entries retained forever | Use a finite `gcTime`; remove entries on sign-out |
| Previous user's data appears | Cache not scoped or cleared on identity change | Clear or scope the cache; test sign-out |

Object key order is hashed deterministically, so `{ status, page }` and `{ page, status }` match. Array order does not: `['todos', status, page]` and `['todos', page, status]` are different queries.

## Freshness and refetch failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| Every mount refetches | Default `staleTime: 0` | Set `staleTime` by data class |
| Focus or reconnect causes a storm | Defaults enabled with short stale time | Disable or raise stale time; coalesce triggers |
| Data never refreshes | `staleTime: 'static'` or an extremely high value | Use `Infinity` if manual invalidation is still needed; otherwise lower it |
| Polling ignores staleness expectations | `refetchInterval` is independent of `staleTime` | Set an interval the product needs; pause in background unless required |
| Error state flashes on refetch | UI treats `isFetching` as initial load | Keep content while fetching; distinguish `isPending` from `isFetching` |
| Spinner never ends for a disabled query | `isPending` is true with no data even when disabled | Use `isLoading` or render the missing prerequisite |

## Retry and error failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| 401/404 takes seconds to surface | Default three retries | Add a predicate that rejects terminal status codes |
| Retry storm during an outage | Aggressive custom retry | Cap attempts, add backoff, honor server hints |
| Duplicate write | Mutation retried without idempotency | Remove mutation retry or add an idempotency key |
| Error body lost | `queryFn` throws a generic string | Throw a typed error with status and safe message |
| Server rendering is slow | Retries enabled on the server | Keep server retries at zero |

`failureCount` starts at `0` for the first retry. Do not use it as an attempt count without accounting for the initial request.

## Cancellation failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| Request continues after navigation | `queryFn` ignores `signal` | Pass `signal` to `fetch` or the HTTP client |
| Stale response commits after a key change | Cancellation not consumed or race not guarded | Consume the signal; rely on key identity; cancel obsolete keys |
| Cancellation shows an error toast | `CancelledError` treated as failure | Detect cancellation and suppress terminal error UI |

## Mutation and invalidation failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| List stale after edit | Mutation invalidates only the detail key | Invalidate list, detail, count and aggregates |
| Everything refetches after one edit | Prefix invalidation too broad | Use exact keys or a predicate |
| Optimistic value overwritten | Refetch in flight during `onMutate` | `await cancelQueries` before `setQueryData` |
| Failed mutation leaves phantom data | No snapshot or no `onError` restore | Snapshot in `onMutate`, restore in `onError` |
| Rollback restores very old data | Overlapping mutations share a snapshot | Serialize with `scope` or invalidate instead of restoring |
| Pending state clears before refetch | `onSettled` does not return the invalidation promise | Return the promise |
| Mutation runs in the wrong order | Default parallel execution | Add a shared `scope.id` when order matters |
| Callback does not fire after navigation | Call-time `mutate` callbacks require a mounted component | Use `useMutation` callbacks or a mutation cache subscriber |

## SSR and hydration failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| Cross-user data in HTML | Module-level `QueryClient` | Create a client per request |
| Hydration mismatch | Server and client data or markup differ | Prefetch the same keys; avoid browser-only values in the first render |
| Immediate double fetch | `staleTime: 0` after hydration | Set a positive `staleTime` |
| Missing data during hydration | `gcTime: 0` or too short; entry collected early | Keep `gcTime` positive; `Infinity` on the server |
| Serialized state breaks the page | Unescaped JSON in a script tag | Use an HTML-safe serializer or framework API |
| `initialData` never updates | Existing cache data wins | Use prefetch + `dehydrate` for authoritative server data |
| Permission or token in payload | Over-broad dehydrate | Limit keys and fields; never dehydrate secrets |
| Server memory grows | Finite `gcTime` schedules timers per request | Keep `Infinity` on the server or clear the client after dehydrate |

## Devtools and test failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| Devtools ship to production | Not gated by environment or manually imported | Gate on `NODE_ENV`; verify the production bundle |
| Sensitive data visible in devtools | Cache holds more than the UI needs | Reduce cached fields; redact at the API boundary |
| Tests pass alone but fail together | Shared `QueryClient` or MSW state | Fresh client per test; reset handlers |
| Retry test hangs | Real timers or retries not disabled | Use fake timers with the async advance API; disable retries except in retry tests |
| Test asserts request count incorrectly | Deduplication by key not understood | Assert distinct keys and in-flight sharing explicitly |
| Hydration test passes but production leaks | Test uses one user | Test two concurrent requests with different identities |

## Blocked-work reporting

Report work as blocked when the installed major is ambiguous, the server contract cannot distinguish retryable from terminal errors, the product has not defined cache retention or identity scope, or the failing behaviour cannot be reproduced with a fresh client. State the exact command, the observed cache state and the smallest decision or dependency required. Never claim a hydration, retry or rollback test was run when it was not.

## Sources

- TanStack Query v5, Important Defaults, Query Keys, Query Retries and Query Cancellation, accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults, https://tanstack.com/query/latest/docs/framework/react/guides/query-keys, https://tanstack.com/query/latest/docs/framework/react/guides/query-retries, https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation
- TanStack Query v5, Mutations, Optimistic Updates and Query Invalidation, accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/guides/mutations, https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates, https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation
- TanStack Query v5, Server Rendering & Hydration and Devtools, accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/guides/ssr, https://tanstack.com/query/latest/docs/framework/react/devtools
- TanStack Query v5, `useQuery` reference (`isPending`, `isLoading`, `isFetching`, `gcTime`, `staleTime`), accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/reference/useQuery
