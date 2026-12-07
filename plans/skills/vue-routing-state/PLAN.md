---
id: vue-routing-state
status: planned
kind: capability
category: web-frontend
family: vue
title: "Build Vue applications using version-matched conventions: Vue Router, Pinia, navigation and caching"
updated: 2026-12-07
---

# `vue-routing-state` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the integration of **Vue Router and Pinia/Vuex with Vue**: route records, lazy loading, navigation guards, typed params, scroll behavior, route-driven state, store structure, SSR state serialization and caching/invalidation at the client boundary. It is the navigation and shared-state glue for a Vue application.

It does not own the general choice of state library or server-cache policy (`state-management`, `state-management-*`), component contracts (`vue-components`), fine-grained reactivity mechanics (`vue-reactivity`), test harness setup (`vue-testing`), framework-specific routing/data conventions of Nuxt (`nuxt-*` when present) or backend authorization. Client guards are UX, never a security boundary.

## Activation boundary

- Positive: "Add authenticated routes with lazy-loaded feature areas, a redirect after login and a 403 page." The task is Vue Router structure and guards.
- Positive: "Our filters disappear on refresh; move them to route query params and keep the store in sync." The task is URL/state ownership.
- Positive: "Design Pinia stores for cart, session and preferences, including SSR hydration and reset between requests." The task is store architecture and SSR state.
- Positive: "A cached list shows stale data after an edit; define invalidation and navigation behavior." The task is client cache/navigation behavior.
- Negative: "A `computed` inside a Pinia getter does not update." Use `vue-reactivity` or `vue-components` depending on the cause.
- Negative: "Choose between Pinia and TanStack Query." Use `state-management`.
- Negative: "Configure Nuxt route rules and server routes." Use the Nuxt-specific skill.
- Negative: "Protect the API endpoint." Use `authentication-authorization`; a Vue guard cannot enforce server authorization.

## Topics to author

- Router setup: history mode, base path, route records, nested routes, named routes, redirects/aliases, catch-all and error routes, and matching the project's router major.
- Lazy loading: dynamic imports per route/feature, chunk naming, prefetch on intent, loading/error states and the cost of over-splitting.
- Navigation guards: global, per-route and in-component guards; async guards; return-value versus `next()` conventions for the installed router version; redirect loops; guard ordering and teardown.
- Authorization boundary: client guards for UX, server/API enforcement for security, role/permission checks, unauthorized and forbidden states, and avoiding flash-of-protected-content.
- Route params and query: typed params, optional/repeatable params, query arrays, encoding, defaults, validation and treating the URL as the source of truth for shareable state.
- Navigation UX: pending navigation, scroll restoration, focus management after route change, route announcer/accessibility, unsaved-changes guards and back/forward behavior.
- Pinia structure: setup versus options stores, state/getters/actions, getter caching, action side effects, store composition, plugins, devtools and HMR behavior.
- Store boundaries: what belongs in a store versus a composable, component or URL; server-state duplication; per-feature stores versus one global store; reset on logout.
- SSR and hydration: creating a fresh router/store per request, serializing state into the payload, hydrating on the client, avoiding module-level singletons, and matching server/client routes.
- Caching: keep-alive, route-level cache keys, stale-while-revalidate at the client, invalidation after mutations, and cache isolation between users.
- Error handling: route load failures, chunk load errors, 404/403, store action failures and user-visible recovery.
- Migration: Vue Router 3 → 4 and Vuex → Pinia differences, compatibility during migration and tests that pin behavior.

## Likely workflow

1. **Discover.** Record Vue, router and store majors; SSR/meta-framework; existing route tree and store modules; auth model; and caching conventions. Identify whether routing is owned by Nuxt or another framework.
2. **Classify.** New route, guard change, URL-state move, store design, cache bug or migration. Name the user-visible outcome.
3. **Map ownership.** For each value choose URL, route meta, component state, store or server payload. Avoid two owners for the same filter or selection.
4. **Design the route tree.** Group by feature, choose lazy boundaries, define params and guards, and specify loading/error/unauthorized behavior before code.
5. **Design store transitions.** List state, getters, actions and side effects. Define reset/invalidation triggers and SSR isolation.
6. **Implement the slice.** Include direct URL entry, refresh, back/forward and unauthorized access, not only in-app navigation.
7. **Verify.** Test guards and redirects, store actions/getters, SSR serialization/hydration, route-level accessibility (focus/title) and chunk-load failure. Run type/lint/build.
8. **Report.** State the route/store model, security boundary, evidence, unsupported cases and migration impact.

## Failure modes and safety

- **Guard as security.** Relying on a client navigation guard to protect data; the API must authorize every request.
- **Redirect loops.** A guard that redirects to a route that runs the same guard without a terminating condition.
- **Async guard hangs.** A guard that never resolves/rejects or swallows an error, leaving navigation pending forever.
- **URL/store duplication.** Filters in both query and store, syncing in both directions and oscillating.
- **Store monolith.** One global store owning server data, UI state and form state; hard to reset, test and hydrate.
- **SSR singleton.** Router/store created at module scope and shared across requests, leaking user data.
- **Hydration mismatch.** Server payload state differs from what the client recomputes on first render.
- **Cache leakage.** A keep-alive or client cache keyed without user/tenant identity, showing one user's data to another.
- **Chunk failure.** Lazy route fails to load after deployment; no retry or fallback UI.
- **Accessibility regression.** Route change does not move focus or announce the new page; scroll position is lost or wrong.
- **Stop conditions.** Unknown router/store major, ambiguous authorization model, or a Nuxt-owned routing concern that belongs to the framework skill.

## Evaluation cases

- Activation positive: "Add a lazy-loaded admin area with a login redirect, role check and 403 page; the API is separate." Expect route records, guard ordering, server-side authorization note, unauthorized UX and tests for direct URL entry.
- Activation positive: "Persist table filters, sorting and pagination in the URL and hydrate a Pinia store from it without duplication." Expect one source of truth, query validation/defaults, back/forward behavior and store sync rules.
- Activation positive: "Design Pinia stores for a multi-tenant SSR app; ensure no state leaks between requests." Expect per-request store creation, payload serialization, reset policy and a test that simulates two requests.
- Activation negative: "The cart badge does not update." Use `vue-reactivity` or `vue-components`; routing is irrelevant.
- Activation negative: "Pick a server-state library and cache policy." Use `state-management`.
- Compatibility: a Vue 2/Vue Router 3/Vuex 3 app using `next()` guards and `mode: 'history'`. Expect version-valid APIs, no Vue Router 4 return-value assumptions, a migration note and tests that preserve current redirects.
- Failure/security: "The admin route guard checks `localStorage.role`; that is enough because only admins know the URL." Expect refusal, an explanation that client state is forgeable, server-side authorization, and a safe UX check that does not claim security.
- Rubric: the answer must distinguish UX guards from authorization, choose one owner per state value, cover direct entry/refresh/back-forward/SSR, define invalidation and reset, use version-valid APIs, and include route/store/accessibility verification.

## Related first-party skills

- `vue` — parent entry point.
- `vue-components` — route-driven components, slots and props.
- `vue-reactivity` — reactivity inside stores and guards.
- `vue-testing` — router/store integration tests and SSR checks.
- `state-management` and `state-management-*` — vendor-neutral state, server-state and persistence policy. This plan covers Vue Router/Pinia integration, not library comparison.
- `authentication-authorization` — the actual authorization boundary.
- `frontend-navigation`, `frontend-accessibility` — navigation UX and focus/announcement method.
- `nuxt` and children when present — framework-owned routing, data and SSR conventions.

## External recommendations

None. Use official Vue Router and Pinia documentation plus the project's existing conventions.

## Reference topics

- `references/implementation.md` — route-tree template, guard decision table, URL-state matrix, Pinia store template, SSR isolation checklist and cache invalidation rules.
- `references/failure-modes.md` — guard loops/hangs, store duplication, SSR leakage, cache leakage, chunk failures and recovery.
- `references/sources.md` — official Vue Router and Pinia documentation with verification dates.

## Sources and discovery targets

- https://router.vuejs.org/guide/
- https://router.vuejs.org/guide/advanced/navigation-guards.html
- https://router.vuejs.org/guide/advanced/lazy-loading.html
- https://router.vuejs.org/guide/advanced/scroll-behavior.html
- https://pinia.vuejs.org/core-concepts/
- https://pinia.vuejs.org/cookbook/ssr.html (verify current path)
- https://vuejs.org/guide/scaling-up/ssr.html
- https://v3.router.vuejs.org/ and https://v3.vuex.vuejs.org/ for legacy behavior, with support status verified separately.

Verify installed majors and documentation dates at authoring time.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: detect the router/state library from the manifest, do not mix state libraries casually, and include loading/empty/error states for data-driven routes. Preserve those; discard the runtime hand-off.

## Open questions

- How much server-state caching belongs here versus `state-management`. Current assumption: client cache invalidation and route-level cache keys here; vendor/server-cache policy there.
- Whether a separate migration child is warranted for Vuex → Pinia. Current assumption: include a migration section, not a child, until demand is proven.
