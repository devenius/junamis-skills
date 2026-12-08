# Sources

Checked 2026-12-08. The project's lockfile and generated `.nuxt` types are authoritative for what is installed.

| Source | URL | Scope | Notes |
|---|---|---|---|
| Nuxt (npm) | https://registry.npmjs.org/nuxt/latest | `4.7.1` | Requires Vue `^3.5.46`; Node `^22.22.3 || ^24.15.0 || >=26.0.0`. |
| Pages | https://nuxt.com/docs/4.x/directory-structure/app/pages | File-based routing, client/server-only pages, layers | Nuxt 4 docs |
| Layouts | https://nuxt.com/docs/4.x/directory-structure/app/layouts | Default and named layouts, dynamic layout, props | Nuxt 4 docs |
| Middleware | https://nuxt.com/docs/4.x/directory-structure/app/middleware | Kinds, ordering, return values, server/client execution | Nuxt 4 docs |
| Error handling | https://nuxt.com/docs/4.x/getting-started/error-handling | `createError`, `clearError`, `error.vue`, boundary | Nuxt 4 docs |
| Hydration | https://nuxt.com/docs/4.x/guide/best-practices/hydration | Mismatch causes and fixes | Nuxt 4 docs |
| `useHydration` | https://nuxt.com/docs/4.x/api/composables/use-hydration | Advanced hydration control in plugins | For module/plugin authors |
| Components | https://nuxt.com/docs/4.x/directory-structure/app/components | Auto-imports, `.client`/`.server`, lazy hydration | Nuxt 4 docs |
| Rendering modes | https://nuxt.com/docs/4.x/guide/concepts/rendering | SSR, SPA, hybrid | Shared with `nuxt-data-rendering` |
| Vue (npm) | https://registry.npmjs.org/vue/latest | `3.5.47` | Vue core semantics are owned by the `vue` family. |

## Caveats

- Nuxt 4 moved app files to `app/`. Paths in older blog posts and Nuxt 3 examples omit that prefix.
- Features such as `appLayout` route rules, `useLayout`, named views and lazy hydration have minimum Nuxt versions. Confirm the installed version before relying on them.
- Docs pages can lag the npm release. Treat the lockfile as the final authority.
- Vue-specific behavior (reactivity, component contracts, router) is documented by the `vue` skill; do not duplicate it here.
