# Data fetching

## The three primitives

```ts
// Simple request, no payload/dedup machinery. Use in handlers or client actions.
const result = await $fetch('/api/todos', { method: 'POST', body: input })

// SSR-safe initial data. Wraps useAsyncData + $fetch.
const { data, error, status, refresh } = await useFetch('/api/todos')

// SSR-safe custom async logic. Always give it a stable key.
const { data } = await useAsyncData('todos', () => fetchTodos())
```

`$fetch` is ofetch. It parses JSON, sets content type, and can return a typed response. It does **not** deduplicate requests or block navigation.

## Why `useFetch`/`useAsyncData`

In universal rendering, setup runs on the server and again on the client. A raw `$fetch` in setup runs twice. `useFetch`/`useAsyncData` store the server result in the Nuxt payload, and the client reuses it during hydration instead of refetching.

Use `$fetch` when:

- the call is triggered by a user action;
- there is no server render (SPA route);
- you are inside a server route handler.

Use `useAsyncData` when:

- the source is not a simple URL (SDK, CMS, database call);
- you need to combine several requests;
- you need a custom key or `getCachedData`.

## Await or not

- `await` pauses your setup until data resolves. It does not change the server HTML: Nuxt waits for the data before serializing either way.
- Without `await`, navigation is not blocked; you must handle `status` and `error`.
- `lazy: true` is the explicit non-blocking option. On client navigation, awaiting a lazy call resolves immediately without the data.
- `immediate: false` waits for `execute()`.

## Client-only

```ts
const { data: comments, status } = useFetch('/api/comments', {
  lazy: true,
  server: false,
})
```

On first load the data is absent until hydration completes. Render a pending state. On later client navigation it is awaited before the page loads. Use it for non-SEO data only.

## Reactive inputs

```ts
const id = ref('1')
// Good: reactive query rebuilds the request
const { data } = useFetch('/api/user', { query: { id } })

// Good: computed URL
const { data: user } = useFetch(() => `/api/users/${id.value}`)

// Risky: URL captured once; watch refetches the same URL
const { data: same } = useFetch(`/api/users/${id.value}`, { watch: [id] })
```

## Parallel requests

```ts
const { data } = await useAsyncData('dashboard', (_nuxtApp, { signal }) => {
  return Promise.all([
    $fetch('/api/stats', { signal }),
    $fetch('/api/activity', { signal }),
  ])
})
```

Pass the abort `signal` to upstream calls so navigation cancels work.

## Headers and cookies

- On the server, `useFetch` with a relative URL proxies the incoming request headers/cookies via `useRequestFetch`.
- For raw `$fetch`, forward only what the upstream needs:

```ts
const headers = useRequestHeaders(['cookie'])
await $fetch('/api/me', { headers })
```

- Never forward `host`, `content-length`, `x-forwarded-*` or platform IP headers to an external service.
- To send a `Set-Cookie` from an internal call back to the client, append it to the response explicitly.

## Mutations

```ts
async function save() {
  await $fetch('/api/todos', { method: 'POST', body: form })
  await refreshNuxtData('todos')
}
```

Keep one owner for server data: mutate, then refresh or clear the key. Do not copy the response into `useState` as a second copy.

## Anti-patterns

- `useFetch` inside `onMounted` or an event handler.
- Awaiting a lazy fetch and assuming data is present.
- Fetching in setup with `$fetch` and also with `useFetch`.
- Fetching in both a page and a child component under different keys.
- Storing secrets or huge objects in the payload.
