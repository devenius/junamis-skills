# RTK Query

## When to load this reference

Load when an RTK app needs server-state caching: defining API slices and endpoints, choosing tags and cache lifetime, handling mutations and optimistic updates, narrowing subscriptions, or rendering and hydrating RTK Query on the server.

## API slice shape

Create one API slice per base URL with `createApi` from `@reduxjs/toolkit/query/react` when React hooks are needed. The generated reducer and middleware must both be added to the store.

```ts
// features/api/api.ts
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type { Post } from './types'

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api',
    prepareHeaders: (headers, { getState }) => {
      headers.set('Accept', 'application/json')
      return headers
    },
  }),
  tagTypes: ['Post', 'PostList'],
  keepUnusedDataFor: 60,
  endpoints: (build) => ({
    getPost: build.query<Post, string>({
      query: (id) => `posts/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Post', id }],
    }),
    getPosts: build.query<Post[], { page: number }>({
      query: ({ page }) => ({ url: 'posts', params: { page } }),
      providesTags: (result) =>
        result
          ? [...result.map(({ id }) => ({ type: 'Post' as const, id })), 'PostList']
          : ['PostList'],
    }),
    updatePost: build.mutation<Post, Pick<Post, 'id'> & Partial<Post>>({
      query: ({ id, ...patch }) => ({ url: `posts/${id}`, method: 'PATCH', body: patch }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Post', id }, 'PostList'],
    }),
  }),
})

export const { useGetPostQuery, useGetPostsQuery, useUpdatePostMutation } = api
```

The React entry point generates hooks; the core entry point serves non-React consumers. Do not import both in a way that creates two API instances.

## Cache identity and lifetime

RTK Query keys an entry by endpoint name plus serialized arguments. Two components calling the same endpoint with the same arguments share one cache entry and one in-flight request. Arguments must serialize deterministically; avoid passing unstable objects that differ only by key order or reference.

| Option | Scope | Default | Use |
|---|---|---|---|
| `keepUnusedDataFor` | API or endpoint | `60` seconds | How long an unused entry stays in memory |
| `refetchOnMountOrArgChange` | API or endpoint/hook | `false` | Refetch when a subscriber mounts or arguments change |
| `refetchOnFocus` | API or hook | `false` | Refetch on window focus; requires `setupListeners` |
| `refetchOnReconnect` | API or hook | `false` | Refetch after reconnect; requires `setupListeners` |
| `pollingInterval` | Hook/initiate | `0` | Periodic refetch; independent of cache lifetime |

`keepUnusedDataFor` is memory management, not freshness. It does not decide when data refetches. `Infinity` is valid but keeps entries until explicitly removed.

## Subscriptions outside components

`initiate()` creates a subscription; a store subscription or listener does not keep a cache entry alive. Hold the subscription returned by `dispatch(api.endpoints.x.initiate(args))` while reading data, then `unsubscribe()`. For a one-shot load use `{ subscribe: false, forceRefetch: true }`; use `retainFor` when a loader fetches before the component mounts.

## Narrow subscriptions with `selectFromResult`

```tsx
function PostTitle({ id }: { id: string }) {
  const { title } = useGetPostQuery(id, {
    selectFromResult: ({ data, isPending }) => ({
      title: isPending ? 'Loading…' : data?.title ?? 'Untitled',
    }),
  })
  return <h1>{title}</h1>
}
```

The selector result is compared shallowly. Return only the fields the component needs; selecting the entire result object rerenders on every cache status change. A selector must not create a new nested object on every call without memoization.

## Mutations and invalidation

Prefer tag invalidation after a successful mutation. Tags can be strings or `{ type, id }` objects. Invalidating a tag marks matching entries stale and refetches active subscribers; unused entries are removed.

```ts
const [updatePost] = useUpdatePostMutation()

async function save(id: string, patch: Partial<Post>) {
  try {
    const updated = await updatePost({ id, ...patch }).unwrap()
    return updated
  } catch (error) {
    // Normalize the baseQuery error for the UI; do not retry a non-idempotent write blindly.
    throw error
  }
}
```

`unwrap()` returns the data or throws the rejected value. Without it, the hook returns a result object and errors live in `error`. Mutations are not retried automatically.

## Optimistic updates

Patch an existing entry in `onQueryStarted`; keep the patch result; undo if the request fails. For overlapping writes, `undo({ ifUnchanged: true })` avoids reverting a newer refetch, and invalidation reconciles with the server.

```ts
updatePost: build.mutation<Post, Pick<Post, 'id'> & Partial<Post>>({
  query: ({ id, ...patch }) => ({ url: `posts/${id}`, method: 'PATCH', body: patch }),
  async onQueryStarted({ id, ...patch }, { dispatch, queryFulfilled }) {
    const patchResult = dispatch(
      api.util.updateQueryData('getPost', id, (draft) => {
        Object.assign(draft, patch)
      }),
    )
    try {
      await queryFulfilled
    } catch {
      patchResult.undo({ ifUnchanged: true })
      dispatch(api.util.invalidateTags([{ type: 'Post', id }, 'PostList']))
    }
  },
}),
```

| Need | Utility | Caveat |
|---|---|---|
| Update an existing entry | `api.util.updateQueryData(endpoint, args, recipe)` | Does nothing if the entry does not exist |
| Create or replace an entry | `api.util.upsertQueryData(endpoint, args, value)` | Replacement only; no previous draft |
| Find entries by tag | `api.util.selectInvalidatedBy(state, tags)` | Useful for list and detail patches |
| Remove entries | `api.util.removeQueryData` | Aborts a running request for that entry |
| Reset everything | `api.util.resetApiState` | Also clears subscriptions and should be rare |

Optimistic UI requires an idempotent or reconcilable server operation; payments and authorization-sensitive changes wait for the server.

## Errors and refetch behaviour

`fetchBaseQuery` rejects on non-2xx responses. Normalize errors at the API boundary into a stable `{ status, message }` shape, and never surface raw response bodies or secrets. Refetching is triggered by a new subscription, a configured argument change, `refetch()`, focus/reconnect, polling or tag invalidation; check the combined request volume.

## SSR and rehydration

Use one store and one API instance per request. Dispatch the endpoints needed for the route, wait for them, then serialize only the safe cache state.

```ts
// Server entry, framework-neutral sketch
const store = setupStore()

await store.dispatch(api.endpoints.getPost.initiate(id))
await Promise.all(store.dispatch(api.util.getRunningQueriesThunk()))

const preloadedState = store.getState()
// Serialize safely; never expose tokens or another user's cache.
```

On the client, create a fresh store from the serialized `preloadedState` or configure `extractRehydrationInfo`. Do not reuse a module-level server store or rehydrate per-user data into a shared session. Refetching after hydration is controlled by `refetchOnMountOrArgChange` and tags.

## Checklist

- One API slice per base URL; reducer and middleware registered once.
- A stable, serializable argument identifies every cache entry.
- Tags cover entity IDs and list membership; mutations invalidate exactly what changed.
- Components select narrow fields; large results are not copied into slices.
- Optimistic updates have rollback; unsafe writes are pessimistic.
- SSR creates per-request stores, awaits running queries and never leaks a cache across users.

## Sources

- Redux Toolkit 2.16.0, RTK Query Overview and `createApi`, accessed 2026-12-07: https://redux-toolkit.js.org/rtk-query/overview, https://redux-toolkit.js.org/rtk-query/api/createApi
- Redux Toolkit 2.16.0, Cache Behavior, Request Behavior and Automated Re-fetching, accessed 2026-12-07: https://redux-toolkit.js.org/rtk-query/usage/cache-behavior, https://redux-toolkit.js.org/rtk-query/usage/request-behavior, https://redux-toolkit.js.org/rtk-query/usage/automated-refetching
- Redux Toolkit 2.16.0, Mutations and Manual Cache Updates (optimistic/pessimistic, `undo({ ifUnchanged: true })`), accessed 2026-12-07: https://redux-toolkit.js.org/rtk-query/usage/mutations, https://redux-toolkit.js.org/rtk-query/usage/manual-cache-updates
- Redux Toolkit 2.16.0, Server Side Rendering and Usage Without React Hooks, accessed 2026-12-07: https://redux-toolkit.js.org/rtk-query/usage/server-side-rendering, https://redux-toolkit.js.org/rtk-query/usage/usage-without-react-hooks
