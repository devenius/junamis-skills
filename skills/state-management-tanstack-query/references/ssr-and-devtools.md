# SSR, hydration, devtools and tests

## When to load this reference

Load when server-rendering or streaming a route that uses TanStack Query, integrating a router loader, diagnosing a hydration mismatch or double fetch, configuring devtools, or building the test harness around a fresh `QueryClient`.

## Request-scoped client

The cache must belong to one request. A module-level `QueryClient` on the server is shared by every user.

```tsx
// app/providers.tsx
import { useState, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000, // avoid an immediate client refetch of SSR data
            gcTime: 5 * 60_000,
          },
        },
      }),
  )

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
```

On the server, construct the client inside the request handler, not in a module constant. On the client, `useState(() => new QueryClient())` creates one client per app instance and keeps it stable across renders. If the framework supplies a request-scoped client, use that instead of creating a second one.

## Prefetch, dehydrate, hydrate

```tsx
// Server handler / loader, framework-neutral sketch
import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query'
import { postDetailOptions, postListOptions } from './queries'

export async function handleRequest(id: string) {
  const queryClient = new QueryClient()

  await Promise.all([
    queryClient.query(postDetailOptions(id)),
    queryClient.query(postListOptions({ status: 'published', page: 1 })),
  ])

  const dehydratedState = dehydrate(queryClient)

  return {
    dehydratedState,
    render: (
      <Providers>
        <HydrationBoundary state={dehydratedState}>
          <PostPage id={id} />
        </HydrationBoundary>
      </Providers>
    ),
  }
}
```

The loader's client and the rendering client are separate. `dehydrate` serializes successful query state; `HydrationBoundary` places it into the client cache before descendants render, so the first client render matches the server.

| Decision | Use when | Tradeoff |
|---|---|---|
| `queryClient.query(options)` in the loader | The route must render with data | The loader blocks on failure |
| `prefetchQuery(options)` | Data is useful but not critical | Failures are not thrown by default |
| `dehydrate` + `HydrationBoundary` | Multiple nested queries and full cache transfer | Requires framework plumbing |
| `initialData` prop | One simple query already fetched by a loader | Duplicates data through props; can be stale on navigation |
| Client-only fetch | Content appears after interaction or below the fold | A request waterfall after hydration |

`queryClient.query` rejects on failure, so the framework can return an error status. To degrade gracefully, catch the error, render a loading/error state and let the client retry. `prefetchQuery` is the non-throwing alternative. `dehydrate` omits failed queries by default; use `shouldDehydrateQuery` only with a deliberate policy.

## Freshness across the boundary

- `staleTime` defaults to `0`, so SSR data is immediately stale and refetches on the client. Set a positive `staleTime` for data that should survive the handoff.
- Staleness is measured from `dataUpdatedAt`. A wrong server clock can make fresh data look old.
- On the server, `gcTime` defaults to `Infinity`; keep it that way unless the client sets a memory policy for the browser only. A finite server `gcTime` leaves timers and request context alive.
- Do not set `gcTime: 0`; hydration may remove data before rendering completes.
- Use `initialDataUpdatedAt` when seeding a detail query from a list so its freshness is measured from the list's fetch time.
- `initialData` is written to the cache and never overwrites existing data; `placeholderData` is per-observer and is not dehydrated.

## Serialization and security

The dehydrated state is embedded in HTML or transferred as props. It must be serializable and escaped.

- Plain JSON is safest. `Date`, `Map`, `Set`, `BigInt`, `Infinity`, `NaN` and `undefined` need a documented serializer.
- Do not interpolate `JSON.stringify(state)` into a `<script>` tag. `</script>`, `<!--` and U+2028/U+2029 can break out or corrupt parsing. Use a serializer that escapes HTML, or a framework API that does.
- Dehydrate only what the route needs. Avoid putting secrets, tokens, full personal records or another user's data in the payload.
- Server rendering must use the same identity scope as the client. If a cache is shared or persisted, clear it on sign-out and tenant change.
- Do not trust dehydrated state as authorization input. Re-check permissions on the server for every mutation.

## Devtools

```tsx
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'

<QueryClientProvider client={queryClient}>
  {children}
  <ReactQueryDevtools initialIsOpen={false} />
</QueryClientProvider>
```

The devtools package is separate. By default it is included only when `process.env.NODE_ENV === 'development'`; verify the production build does not ship it. If production debugging is genuinely required, lazy-load the documented production entry point behind an explicit opt-in, and treat cached personal data as visible to anyone with access.

Use the devtools to inspect keys, freshness, fetch status, observers, mutation state and cache contents. A key that looks correct in code but differs in the panel is usually an unstable object or a missing serialization step. Do not use devtools as the only verification; add tests for the paths that matter.

## Test harness

Create a fresh `QueryClient` per test, disable retries unless the test exercises them, and wrap hooks/components in a provider.

```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, renderHook } from '@testing-library/react'

function createTestClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false },
    },
  })
}

function wrapper(client: QueryClient) {
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
}

test('uses a separate cache per test', async () => {
  const client = createTestClient()
  const { result } = renderHook(() => usePost('1'), { wrapper: wrapper(client) })
  await waitFor(() => expect(result.current.isSuccess).toBe(true))
  expect(client.getQueryData(postKeys.detail('1'))).toMatchObject({ id: '1' })
})
```

- Use MSW or route interception, not a mocked `useQuery`.
- Use fake timers to assert retry delays and debounce behaviour; advance them with the async variant so promises settle.
- Seed cache data with `setQueryData` rather than rendering a chain of dependencies when the test is about one component.
- Test SSR by calling the loader twice with different users and asserting the dehydrated payloads and rendered markup do not cross.
- Test sign-out by clearing the client and asserting that a subsequent render does not read the previous user's entry.

## Verification checklist

- Server client is created per request; no module-scope cache holds user data.
- Prefetch uses the same `queryOptions` as the component.
- `HydrationBoundary` receives the dehydrated state on both server and client paths.
- `staleTime` prevents an unintended immediate refetch of hydrated data.
- Server `gcTime` remains `Infinity` unless deliberately overridden.
- Dehydrated payload is serializable, escaped and free of secrets.
- Devtools are absent from production builds.
- Each test uses a fresh client; retries and timers are deterministic.

## Sources

- TanStack Query v5, Server Rendering & Hydration (request-scoped client, prefetch, `dehydrate`, `HydrationBoundary`, `staleTime`, `gcTime`, serialization), accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/guides/ssr
- TanStack Query v5, Advanced Server Rendering, accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr
- TanStack Query v5, Devtools (installation, floating and embedded modes, production exclusion), accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/devtools
- TanStack Query v5, Testing, accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/guides/testing
- TanStack Query v5, `QueryClient` and `dehydrate` references, accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/reference/QueryClient, https://tanstack.com/query/latest/docs/framework/react/reference/dehydrate
