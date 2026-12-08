# State and composables

## Owner per value

Before writing code, name the owner:

| Value | Owner | Lifetime |
|---|---|---|
| Input text, open/closed, hover | Local component `ref` | Component |
| Shared across components in one page render | `useState` key | Request, serialized to client |
| Cross-page client state, actions, derived store | Pinia or another store | Client session |
| Filter, page number, tab that should be shareable | URL / route query | Navigation |
| Theme, token, preference that the server must read | `useCookie` | Cookie lifetime |
| Data fetched from an API | `useFetch`/`useAsyncData` key | Cache entry |
| Value computed from others | `computed` | Dependent |

If a value has two owners, delete one. Copying payload data into `useState`, or URL state into a store, is the usual source of drift.

## `useState`

```ts
// SSR-safe, request-scoped, serialized in the payload
const count = useState('counter', () => 0)
```

- The key must be unique; use a namespace for reusable composables (`useCart:items`).
- On the server it is per request. A module-level `ref` is not: it is shared across requests in a long-running server.
- Everything in it reaches the client. Never store secrets, tokens or server-only objects.
- It is for state, not for caching API responses. Use `useAsyncData`/`useFetch` for data.

## Writing a composable

```ts
export function useCart() {
  const items = useState<CartItem[]>('cart:items', () => [])
  const total = computed(() => items.value.reduce((sum, i) => sum + i.price, 0))
  function add(item: CartItem) {
    items.value = [...items.value, item]
  }
  return { items, total, add }
}
```

Rules:

- Call Nuxt/Vue composables synchronously at the top of a setup or plugin, never after an `await` where the context may be lost.
- Return refs or getters, not plain destructured primitives, so reactivity survives.
- Name files in `app/composables/`; Nuxt auto-imports them.
- Clean up watchers, listeners and timers with `onScopeDispose` or `onUnmounted`.
- Keep server-only logic out of a composable that also runs in the browser.

## Auto-import collisions

When two sources provide the same name:

1. Inspect the generated imports/types in `.nuxt`.
2. Rename the local file or function, or import explicitly from the intended source.
3. Disable only the offending module auto-import, not all imports.

## Client-only state

```ts
const width = ref(0)
onMounted(() => {
  width.value = window.innerWidth
  const onResize = () => { width.value = window.innerWidth }
  window.addEventListener('resize', onResize)
  onUnmounted(() => window.removeEventListener('resize', onResize))
})
```

For markup that cannot be rendered on the server, use `<ClientOnly>` with a fallback rather than reading browser globals during setup.

## Pinia (when installed)

- Use a store for long-lived client domain state and actions, not as a container for server data.
- Reset sensitive stores on logout.
- Do not call a store action as the handler of `useAsyncData`; it can run repeatedly with nullish values. Use `callOnce` for one-time side effects.

## Smells

- `useState` named with a URL parameter that is already in the route.
- A composable that fetches with `$fetch` in setup (double fetch).
- Destructuring a `reactive` object and losing reactivity.
- Global mutable state in a module that runs on the server.
- A store method that silently swallows errors.
