# Hydration and errors

## Why hydration mismatch matters

The server sends HTML. Vue then re-renders the same components in the browser and attaches to that HTML. If the first client render produces different output, Vue logs a mismatch, may discard and re-render DOM, and can lose event listeners or state. It is a correctness bug, not a cosmetic warning.

## Finding a mismatch

1. Run the app in development with `ssr: true`.
2. Open the browser console; Vue names the component and often the differing text or attributes.
3. View the server HTML (`curl` the URL, or the network response) and compare with the first client render.
4. Bisect the component: render the suspect value as text, then remove branches one at a time.

## Common causes and fixes

| Cause | Example | Fix |
|---|---|---|
| Non-deterministic value | `Math.random()`, `Date.now()` in template | `useState` seeded on server, `<NuxtTime>`, or `ClientOnly` |
| Browser-only API in setup | `localStorage`, `window`, `document` | `onMounted`, `useCookie`, or `ClientOnly` |
| Different data source | Server reads a cookie, client reads a store | One source: cookie or server payload |
| Locale/timezone | `toLocaleString()` differs on server | Fix the locale and timezone explicitly or render client-side |
| Invalid HTML | `<div>` inside `<p>`, nested `<a>` | Fix markup; the browser repair diverges from Vue's tree |
| Client-only branch | `v-if="isClient"` true only after mount | Initialize `isClient` consistently or use `ClientOnly` with a fallback |
| Extension-injected DOM | Browser extension modifies the page | Test in a clean profile before chasing it |

## `ClientOnly`

```vue
<ClientOnly fallback-tag="span" fallback="Loading chart...">
  <ExpensiveChart />
</ClientOnly>
```

- The default slot is tree-shaken from the server build. CSS used only inside it may not be inlined in the initial HTML.
- Children mount after hydration; use a template ref watch, not `onMounted` alone, when you need their DOM.
- Do not wrap the whole page. Isolate the smallest non-SSR-safe part.

## `.client` and `.server` components

- `.client.vue` renders only after mount. It is a deliberate client boundary, not an escape hatch for a bug.
- `.server.vue` renders on the server and is rendered as an island; it must have a single root element.
- Lazy hydration (`hydrate-on-visible`, `hydrate-on-idle`) defers interactivity. Keep critical controls eager.

## Error handling

```ts
throw createError({
  status: 404,
  statusText: 'Not Found',
  message: 'Article not found',
  fatal: true,
})
```

- On the server, an unhandled error renders the error page (or JSON for API clients).
- On the client, `createError` is non-fatal unless `fatal: true`.
- `showError()` triggers the full error page directly; prefer `throw createError`.
- `clearError({ redirect: '/' })` recovers.
- `useError()` reads the current error, useful in middleware.

## `error.vue`

- Lives next to `app.vue` (`app/error.vue` in Nuxt 4).
- It is a separate page load: plugins may not be available, and middleware runs again.
- Receive the error as a prop, render safe copy, and offer a way back.
- Do not expose stack traces or internal messages in production.

## `NuxtErrorBoundary`

```vue
<NuxtErrorBoundary>
  <RiskyWidget />
  <template #error="{ error, clearBoundaryError }">
    <p>Widget failed: {{ error.message }}</p>
    <button @click="clearBoundaryError">Retry</button>
  </template>
</NuxtErrorBoundary>
```

It catches render errors in its default slot. It does not catch `showError`, middleware or navigation errors, or fetch failures that `useFetch` returns in `error`. Server-side boundary rendering depends on an experimental option; verify it in the installed version.
