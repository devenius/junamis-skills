# Pages, layouts and routing

## File-based routes

| File | Route |
|---|---|
| `app/pages/index.vue` | `/` |
| `app/pages/about.vue` | `/about` |
| `app/pages/users/[id].vue` | `/users/:id` |
| `app/pages/users/index.vue` | `/users` |
| `app/pages/[...slug].vue` | catch-all |
| `app/pages/parent.vue` + `app/pages/parent/child.vue` | `/parent` and `/parent/child` (nested when the parent has `<NuxtPage />`) |
| `app/pages/post-[slug].vue` | `/post-:slug` |

Use the manifest Nuxt generates in `.nuxt` when the mapping is unclear. Do not guess from the folder name.

## `app.vue`, pages and layouts

```vue
<!-- app/app.vue -->
<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
```

- With no `pages/` directory, `vue-router` is not included unless `pages: true` is set.
- A layout must have one root element and a `<slot />`. The root cannot be `<slot />` itself.
- `definePageMeta({ layout: 'admin' })` selects a layout; `layout: false` disables it.
- `setPageLayout('admin')` changes it at runtime.
- Route rules can set `appLayout` for many paths at once (Nuxt 4.3+; verify in the installed version).
- Layouts and pages with transitions need a single root per component.

## Page metadata

```ts
definePageMeta({
  layout: 'dashboard',
  middleware: ['auth'],
  alias: ['/dash'],
  keepalive: true,
})
```

`definePageMeta` is macro-compiled and static. It cannot read a local variable. Anything dynamic belongs in middleware, a plugin or `setPageLayout`.

## Middleware

Three kinds:

1. Inline in `definePageMeta`.
2. Named files in `app/middleware/`, referenced by name.
3. Global files ending in `.global.ts`, run on every navigation.

Rules:

- Signature: `defineNuxtRouteMiddleware((to, from) => { ... })`.
- Return nothing to continue, `navigateTo(...)` to redirect, `abortNavigation()` or `abortNavigation(error)` to stop.
- No `next()` argument in Nuxt middleware.
- Global order is alphabetical; prefix numbers (`01.setup.global.ts`) when order matters.
- Middleware runs on the server for the first request and again during client hydration. Skip a side with `import.meta.server` / `import.meta.client` when needed.
- Use `to`/`from`, not `useRoute()`, inside middleware.
- Middleware is not authorization. A server route or API must enforce access.

## Navigation

- `<NuxtLink to="/users">` for internal routes; it prefetches and avoids full reloads.
- `<NuxtLink external>` or a plain `<a>` for external URLs and forced reloads.
- `navigateTo('/path', { redirectCode: 301 })` from middleware or a handler.
- `useRouter()` for imperative Vue Router actions after mount.
- Preserve focus and announce route changes for accessibility; a route change is not a full page load for screen readers unless you manage it.

## Common routing mistakes

| Mistake | Result | Fix |
|---|---|---|
| Hero `<NuxtPage />` missing in a parent page | Child route does not render | Add it, or make the parent not nested |
| Index route omitted | `/users` falls through to a catch-all | Add `index.vue` |
| Same path in a layer and the app | Duplicate or shadowed route | Remove one; check layer precedence |
| Redirect middleware redirects to itself | Infinite loop | Check `to.path` before redirecting |
| `useRoute()` inside middleware | Inaccurate route | Use the `to` argument |
| Auth-only client guard | Protected page still server-rendered or data leaked | Also enforce on the server |
