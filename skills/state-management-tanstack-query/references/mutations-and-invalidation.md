# Mutations and invalidation

## When to load this reference

Load when implementing a create, update or delete flow, mapping a mutation to the cache entries it affects, choosing between targeted updates and invalidation, or adding an optimistic update with a real rollback.

## Mutation lifecycle

```ts
const queryClient = useQueryClient()

const updatePost = useMutation({
  mutationFn: async (post: Post) => {
    const response = await fetch(`/api/posts/${post.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(post),
    })
    if (!response.ok) throw new Error(`Update failed: ${response.status}`)
    return response.json() as Promise<Post>
  },
  onSuccess: (saved) => {
    queryClient.setQueryData(postKeys.detail(saved.id), saved)
  },
  onSettled: (_data, _error, post) =>
    queryClient.invalidateQueries({ queryKey: postKeys.list({ status: 'published', page: 1 }) }),
})
```

| State | Meaning |
|---|---|
| `isIdle` / `status === 'idle'` | Fresh or reset mutation |
| `isPending` / `status === 'pending'` | Request in flight (or paused) |
| `isError` / `status === 'error'` | Request failed; `error` is available |
| `isSuccess` / `status === 'success'` | Request succeeded; `data` is available |

`mutate` is fire-and-forget from the caller's perspective; `mutateAsync` returns a promise that resolves with data or rejects. Use `mutateAsync` when the component must await and handle failure locally, and `mutate` when lifecycle callbacks own the outcome.

Callbacks run in order: `onMutate`, then `onSuccess` or `onError`, then `onSettled`. Returning a promise from a callback pauses the next step until it resolves. Callbacks passed to `mutate` do not run if the component unmounts first; callbacks defined on `useMutation` run for each call.

In 5.108.x the documented callback signatures include a final context object:

```ts
useMutation({
  mutationFn: updatePost,
  onMutate: async (post, context) => {
    await context.client.cancelQueries({ queryKey: postKeys.detail(post.id) })
  },
  onSettled: (_data, _error, post, _result, context) =>
    context.client.invalidateQueries({ queryKey: postKeys.detail(post.id) }),
})
```

Older v5 code closes over `useQueryClient()`; confirm the installed version and do not mix forms.

## Invalidation

`invalidateQueries` marks matching entries stale and refetches active observers.

```ts
// Every posts query
await queryClient.invalidateQueries({ queryKey: ['posts'] })

// Only the exact key
await queryClient.invalidateQueries({ queryKey: postKeys.list(filters), exact: true })

// A predicate over cache entries
await queryClient.invalidateQueries({
  predicate: (query) =>
    query.queryKey[0] === 'posts' && query.queryKey[1] === 'detail',
})
```

Keys match by prefix by default. `invalidateQueries({ queryKey: ['posts'] })` matches `['posts', 'list', ...]` and `['posts', 'detail', ...]`. `exact: true` matches only the exact key. Invalidate after the mutation succeeds; on failure, the previous server state is still valid unless the request may have partially applied.

Return the invalidation promise from `onSettled` when the mutation should remain pending until the refetch completes:

```ts
onSettled: () => queryClient.invalidateQueries({ queryKey: ['posts'] }),
```

| Change | Invalidate | Consider updating directly |
|---|---|---|
| Create | List and count | Seed the detail entry from the response |
| Update | Detail, list and any aggregate | Replace the detail with the server response |
| Delete | Detail, list and count | Remove the detail entry |
| Reorder | Ordered list and pagination | Patch the list if the server returns the order |

Prefer targeted invalidation over a normalized cache. TanStack Query deliberately keeps list and detail copies separate; invalidation is the supported consistency mechanism, while a direct update is an optimization for a known shape.

## UI-only optimism

When only the component that triggered the mutation needs to show the pending value, use `variables` and do not touch the cache.

```tsx
const addTodo = useMutation({ mutationFn: createTodo })

return (
  <ul>
    {todos.map((todo) => <li key={todo.id}>{todo.text}</li>)}
    {addTodo.isPending && <li className="opacity-60">{addTodo.variables.title}</li>}
    {addTodo.isError && (
      <li role="alert">
        Could not add “{addTodo.variables.title}”.
        <button onClick={() => addTodo.mutate(addTodo.variables)}>Retry</button>
      </li>
    )}
  </ul>
)
```

This avoids rollback entirely. Use cache optimism only when several places must reflect the pending change.

## Cache optimism with rollback

```ts
useMutation({
  mutationFn: updatePost,
  onMutate: async (next, context) => {
    const { client } = context
    await client.cancelQueries({ queryKey: postKeys.detail(next.id) })
    const previous = client.getQueryData<Post>(postKeys.detail(next.id))

    client.setQueryData<Post>(postKeys.detail(next.id), (old) =>
      old ? { ...old, ...next } : next,
    )

    return { previous }
  },
  onError: (_error, next, result, context) => {
    context.client.setQueryData(postKeys.detail(next.id), result?.previous)
  },
  onSettled: (_data, _error, next, _result, context) =>
    context.client.invalidateQueries({ queryKey: postKeys.detail(next.id) }),
})
```

Rules that prevent most optimistic-update defects:

- Cancel in-flight refetches for the affected keys before writing; otherwise a late response overwrites the optimistic value.
- Snapshot the exact previous value, including `undefined`, and restore it on error.
- Invalidate on settle so the server remains authoritative.
- Do not roll back blindly when several mutations target the same entity; either serialize them with `scope` or invalidate on error instead of restoring an older snapshot.
- Do not apply optimism to payments, destructive actions or authorization-sensitive operations without a server idempotency and reconciliation contract.
- If the mutation response is authoritative, replace the optimistic entry in `onSuccess` before the refetch completes.

## Serializing same-entity mutations

Mutations run in parallel by default. Assigning a `scope` makes mutations with the same scope id run in sequence.

```ts
useMutation({
  mutationFn: reorderItem,
  scope: { id: 'board-42' },
})
```

Queued mutations start paused and resume automatically. This is useful for drag-and-drop reordering or rapid edits where server order matters. It does not replace server-side concurrency control; conflicting writes from other clients still need a version or ETag contract.

## Testing mutations

Use a fresh `QueryClient` per test, seed the cache explicitly, and assert the cache and UI after success and failure.

```ts
function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return { client }
}

test('restores the previous post when the update fails', async () => {
  server.use(http.put('/api/posts/1', () => new HttpResponse(null, { status: 500 })))
  const { client } = setup()
  client.setQueryData(postKeys.detail('1'), { id: '1', title: 'Before' })

  const { result } = renderHook(() => useUpdatePost(), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  })

  await act(() => result.current.mutateAsync({ id: '1', title: 'After' }).catch(() => {}))
  expect(client.getQueryData(postKeys.detail('1'))).toEqual({ id: '1', title: 'Before' })
})
```

Also test the success path, invalidation of list and count keys, and `mutateAsync` rejection. Do not mock `useMutation` itself; mock HTTP and assert the observable cache result.

## Checklist

- The mutation has one `mutationFn` and a documented success/failure contract.
- The affected key map is written down: detail, list, count and aggregates.
- Invalidation is targeted; `exact` is used where prefix matching is too broad.
- Optimistic writes cancel in-flight refetches, snapshot, roll back and invalidate on settle.
- Tests cover success, failure, rollback and invalidation.

## Sources

- TanStack Query v5, Mutations (states, callbacks, `mutateAsync`, scopes, retry), accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/guides/mutations
- TanStack Query v5, Optimistic Updates (UI variables and cache rollback), accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates
- TanStack Query v5, Query Invalidation and Invalidation from Mutations, accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation, https://tanstack.com/query/latest/docs/framework/react/guides/invalidations-from-mutations
- TanStack Query v5, `QueryClient` reference (`invalidateQueries`, `cancelQueries`, `setQueryData`, `getQueryData`), accessed 2026-12-07: https://tanstack.com/query/latest/docs/framework/react/reference/QueryClient
