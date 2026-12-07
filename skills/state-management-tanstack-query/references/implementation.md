# TanStack Query implementation

## When to load this reference

Load when designing query keys and `queryOptions`, choosing `staleTime`/`gcTime` and refetch triggers, implementing retries or cancellation, handling dependent and paginated queries, or prefetching data for a route.

## Key design

A query key is a serializable array. The first element names the resource; later elements are every input that changes the response. Object key order is hashed deterministically, but array order and the presence of `undefined` still distinguish keys.

```ts
// features/posts/queries.ts
import { queryOptions } from '@tanstack/react-query'

export interface Post { id: string; title: string; body: string }
export interface PostFilters { status: 'draft' | 'published'; page: number }

async function request<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`Request failed: ${response.status}`)
  return response.json() as Promise<T>
}

export const postKeys = {
  all: ['posts'] as const,
  list: (filters: PostFilters) => ['posts', 'list', filters] as const,
  detail: (id: string) => ['posts', 'detail', id] as const,
}

export function postListOptions(filters: PostFilters) {
  return queryOptions({
    queryKey: postKeys.list(filters),
    queryFn: ({ signal }) =>
      request<Post[]>(`/api/posts?status=${filters.status}&page=${filters.page}`, signal),
    staleTime: 30_000,
  })
}

export function postDetailOptions(id: string) {
  return queryOptions({
    queryKey: postKeys.detail(id),
    queryFn: ({ signal }) => request<Post>(`/api/posts/${id}`, signal),
    staleTime: 60_000,
  })
}
```

| Key mistake | Result | Fix |
|---|---|---|
| Missing a filter or page | Wrong data reused across views | Include every response-changing input |
| Raw object with unstable identity | Duplicate entries or endless refetch | Serialize to primitives or a stable canonical object |
| Array order changed | A different cache entry | Keep a fixed key shape per resource |
| User or tenant omitted | Cross-user data exposure | Add the identity scope or clear the cache on change |

Keys are dependencies: a key change starts a new observer. The old request is not cancelled unless the query function consumes the signal.

## `queryOptions` and shared definitions

`queryOptions` returns its input unchanged at runtime but preserves inference and gives one home for the key and fetcher.

```ts
const options = postDetailOptions(id)

useQuery(options)
useSuspenseQuery(options)
useQueries({ queries: [postDetailOptions('1'), postDetailOptions('2')] })
queryClient.query(options)              // imperative fetch / prefetch
queryClient.setQueryData(options.queryKey, updatedPost)
```

Override only what the call site needs, such as a component-specific `select`. Keep `select` referentially stable or define it at module scope.

## Defaults and freshness

| Option | Default | Meaning |
|---|---|---|
| `staleTime` | `0` | Data is immediately stale and eligible for background refetch |
| `gcTime` | `5 * 60 * 1000` (client), `Infinity` on the server | How long inactive cache data remains in memory |
| `retry` | `3` on the client, `0` on the server | Failed query attempts before the error is exposed |
| `retryDelay` | Exponential from 1s, capped at 30s | Delay between attempts |
| `refetchOnMount` | `true` when stale | Refetch on a new observer mount |
| `refetchOnWindowFocus` | `true` when stale | Refetch when the window regains focus |
| `refetchOnReconnect` | `true` when stale | Refetch after reconnect |
| `structuralSharing` | `true` | Reuse unchanged JSON-compatible references |

`staleTime: Infinity` prevents staleness refetches but still allows `invalidateQueries`. `staleTime: 'static'` also blocks invalidation and `"always"` refetch triggers; use it only for data that cannot change while the app runs. `gcTime` is memory management and must not be used to control freshness.

Set defaults deliberately:

```ts
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: (failureCount, error) => {
        if (error instanceof Response && error.status < 500) return false
        return failureCount < 2
      },
      refetchOnWindowFocus: false,
    },
  },
})
```

A global `staleTime` that is too high hides server changes; one that is too low creates request volume. Record the policy per data class.

## Retries and errors

Retries are for transient failures of idempotent reads. A custom predicate can inspect the error and failure count; `failureCount` starts at `0` for the first retry.

```ts
const result = useQuery({
  ...postListOptions(filters),
  retry: (failureCount, error) => {
    const status = error instanceof HttpError ? error.status : 0
    if (status === 401 || status === 403 || status === 404) return false
    return failureCount < 2
  },
})
```

- Do not retry validation, authorization or not-found responses.
- Do not retry a mutation unless the server supports idempotency; mutations default to no retry.
- Keep server-side retries at zero so rendering is not delayed.
- Normalize transport errors at the `queryFn` boundary; components should not parse response internals.

## Cancellation

Every query function receives an `AbortSignal`; consume it or unmounting and key changes leave the request running. Pass `signal` to `fetch` or the HTTP client, as the `queryFn` examples above do.

Manual cancellation reverts the query to its previous state:

```ts
await queryClient.cancelQueries({ queryKey: postKeys.list(filters) })
```

`cancelQueries` accepts `{ silent: true }` to suppress cancellation notifications. Cancellation is not supported for `useSuspenseQuery`, `useSuspenseQueries` or `useSuspenseInfiniteQuery`.

## Dependent queries

Use `enabled` to wait for a prerequisite, and choose the loading flag carefully:

```ts
const { data: user } = useQuery(userOptions(email))
const { data: projects, isLoading } = useQuery({
  ...projectListOptions(user?.id ?? ''),
  enabled: Boolean(user?.id),
})
```

`isPending` is true while the query has no data, including when it is disabled, so a disabled query can look like a permanent spinner. Use `isLoading` (`isPending && isFetching`) for the initial load, or render the missing precondition. `skipToken` gives a type-safe disabled query without a non-null assertion:

```ts
queryFn: id ? ({ signal }) => request<Post>(`/api/posts/${id}`, signal) : skipToken
```

`refetch` does not work with `skipToken`; use `enabled: false` when a manual refetch must remain available.

## Pagination and placeholders

- Include the page or cursor in the key.
- Keep the previous page visible with `placeholderData: keepPreviousData`; disable navigation while `isPlaceholderData`.
- Deduplicate appended items by stable ID for infinite queries; never append an old filter's page to a new list.
- Use `initialData` only when data is already available, with `initialDataUpdatedAt`; `placeholderData` is per-observer and not persisted.

`initialData` is written into the cache and persists; `placeholderData` is only for the current observer. Do not use either to hide a missing server contract.

## Verification checklist

- Keys are serializable, stable and include every response-changing variable.
- `queryOptions` is shared by hooks, prefetching and imperative calls.
- `staleTime`, `gcTime` and refetch triggers are documented per data class.
- `queryFn` passes the signal and throws on non-2xx responses.
- Retry predicates exclude terminal errors; mutations are not retried blindly.
- Key changes cancel or ignore stale work and do not mix pages.

## Sources

- TanStack Query v5, Query Keys and Query Options, accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/guides/query-keys, https://tanstack.com/query/latest/docs/framework/react/guides/query-options
- TanStack Query v5, Important Defaults, Query Retries, Query Cancellation and Dependent Queries, accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults, https://tanstack.com/query/latest/docs/framework/react/guides/query-retries, https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation, https://tanstack.com/query/latest/docs/framework/react/guides/dependent-queries
- TanStack Query v5, Pagination and Prefetching, accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/guides/pagination, https://tanstack.com/query/latest/docs/framework/react/guides/prefetching
- TanStack Query v5, `useQuery` reference (`isPending`, `isLoading`, `placeholderData`, `staleTime`, `gcTime`), accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/reference/useQuery
