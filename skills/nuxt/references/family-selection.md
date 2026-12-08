# Family selection

The Nuxt family has four independently selectable children. Select by the concern that dominates the task, then add at most one adjacent skill.

## Decision table

| Task shape | Primary child | Often also | Usually not |
|---|---|---|---|
| A page, layout, route middleware, component or auto-import problem; `useState`; hydration warning | `nuxt-frontend` | `vue-*` for core semantics, `frontend-accessibility` | `nuxt-backend`, `nuxt-deployment` |
| A server route, request validation, session, server middleware, server-only runtime config | `nuxt-backend` | `backend-validation`, `authentication-authorization` | `nuxt-frontend` |
| `useFetch`/`useAsyncData`/`$fetch`, cache keys, server vs client fetch, payload, route rules, rendering mode, streaming | `nuxt-data-rendering` | `frontend-data-fetching`, `performance` | `nuxt-backend` |
| Nitro preset, `.output`, assets, SEO files, edge/node runtime, base URL, deploy behavior | `nuxt-deployment` | `devops-deployment` | `nuxt-frontend` |

## Mixed tasks

A feature that adds a page, calls a server route and caches it may need three children. Load them only if each concern is genuinely in scope, and keep one owner for the final decision. If the task is really "design the feature", stay at `nuxt` until the slices are separated.

## Questions that decide the child

1. Does the behavior happen in the Vue app, the Nitro server, the data layer or the host?
2. Is the failing evidence a rendered page, an HTTP response, a payload entry or a build artifact?
3. Is the user asking to build, review, migrate or debug?
4. Is a version change part of the task? If not, keep compatibility advice out of the change.

## Anti-patterns

- Loading all four children "to be safe".
- Using `nuxt-backend` for a page-level `useFetch` bug.
- Using `nuxt-deployment` to explain a hydration error.
- Treating `related` as a transitive dependency.
- Copying Vue core rules into the Nuxt skill instead of linking `vue`.
