---
name: vue-routing-state
description: "Use for Vue Router and Pinia/Vuex integration in Vue apps: designing route trees, nested and lazy-loaded routes, navigation guards and redirects, typed params and query as URL state, navigation failures and chunk-load recovery, and store structure for session, feature, server and cached state. Covers SSR state serialization and per-request isolation, store reset on logout, cache invalidation after mutations, and Vue Router 3 vs 4/5 or Vuex vs Pinia migration notes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: vue
  category: web-frontend
  kind: capability
---

# Vue routing and state

## Purpose and activation

Own the navigation and shared-state glue of a Vue application: route records, lazy loading, guards, URL state, store architecture, SSR hydration and client cache behavior. The outcome is one owner per state value, navigation that behaves on direct entry, refresh and back/forward, and a store that can be reset, tested and hydrated safely.

Activate when:

- adding authenticated routes, lazy feature areas, redirects, 403/404 pages or a login return path;
- filters, sorting or pagination disappear on refresh and should live in the URL;
- designing Pinia/Vuex stores for session, cart, preferences or server data, including SSR hydration;
- a cached list is stale after an edit and invalidation is undefined;
- a guard loops, hangs, flashes protected content, or is being used as security;
- migrating Vue Router 3 to 4/5 or Vuex to Pinia;
- deciding whether a value belongs in the URL, a store, a component or a server payload.

## When not to use

- The defect is a computed/watcher not updating: use `vue-reactivity`.
- The task is props/emits/slots or a component API: use `vue-components`.
- The task is mounting with a router or store in tests: use `vue-testing`.
- Choosing a state library or server-cache policy vendor-neutrally: use `state-management`.
- Enforcing authorization on the API: use `authentication-authorization`; this skill covers client UX only.
- Nuxt-owned routing, data, SSR payload or deployment: use `nuxt` (planned).
- Generic navigation layout or focus method: pair with `frontend-navigation` and `frontend-accessibility`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Vue and router majors | Installed `vue`, `vue-router` and lockfile. Vue Router 3 pairs with Vue 2; 4/5 with Vue 3. Guard signatures differ across majors. |
| Store | Pinia or Vuex major, store style (setup or options), modules, plugins and persistence. |
| Framework | Nuxt or another meta-framework owning routes/data; do not duplicate its conventions. |
| SSR | Whether the server creates the app per request, how state is serialized, and the hydration entry. |
| Route tree | Existing records, nesting, layouts, meta, catch-all, redirects and lazy boundaries. |
| Auth model | Where the session lives, how the API authorizes, which roles exist, and how unauthorized users are handled today. |
| State owners | Which values are in the URL, store, component or server cache; find duplicates. |
| Cache policy | keep-alive, stale data, invalidation triggers and per-user isolation. |
| Test harness | Router/store test helpers, runner and the existing integration tests. |
| Acceptance | Direct URL entry, refresh, back/forward, unauthorized access and logout reset. |

If the router or store major is unknown, stop before naming guard signatures or store APIs.

## Workflow

1. **Discover.** Record Vue, router and store majors; SSR or meta-framework; the route tree and store modules; the auth model; and caching conventions.
2. **Classify.** New route, guard change, URL-state move, store design, cache bug or migration. Name the user-visible outcome.
3. **Map ownership.** For each value choose exactly one: URL/route, route meta, component, store or server payload. Do not let two owners hold the same filter or selection.
4. **Design the route tree.** Group by feature, choose lazy boundaries, define params and guards, and specify loading, error, unauthorized and not-found behavior before code.
5. **Design store transitions.** List state, getters, actions and side effects. Define reset and invalidation triggers, and SSR isolation.
6. **Implement the slice.** Cover direct URL entry, refresh, back/forward and unauthorized access, not only in-app navigation.
7. **Verify.** Test guards and redirects, store actions and getters, SSR serialization and hydration, route-level focus and title, and chunk-load failure. Run type, lint, test and build.
8. **Report.** State the route/store model, the security boundary, evidence, unsupported cases and migration impact.

## Router design

### Route records

- Use nested records for layouts and shared guards; use named routes for navigation instead of string paths.
- Keep params minimal and serializable. Prefer the URL for shareable filters, sort, pagination and selected tabs.
- Define a catch-all and a dedicated 403 route. Do not render a 404 as a 200.
- Route `meta` is for static descriptors (requires auth, roles, title, layout), not a second store for mutable data.
- Lazy-load at feature boundaries with dynamic imports. Over-splitting creates waterfalls and many tiny chunks; measure.

### Guards

- Global `beforeEach` for cross-cutting concerns, per-route `beforeEnter` for feature rules, and in-component guards for unsaved changes.
- Guard style is major-dependent: Vue Router 3 uses `next()`, while Vue Router 4+ supports return values and also `next`. Read the installed major's guide; do not mix styles in one guard.
- Every async guard must resolve or reject on every path, including errors. A hanging guard leaves navigation pending forever.
- Redirects need a terminating condition. Redirect to a route that does not re-run the same check, or use a flag.
- A guard should be fast: avoid fetching the entire app's data there. Prefetch what the route needs, or let the component handle loading.
- Client guards are UX. Authorization is enforced by the API/server for every request.

### Navigation failures

Handle `duplicated`, `aborted`, `cancelled` and `failed` navigation distinctly. A failed lazy chunk after deployment needs a retry or a full reload, not a blank screen. A cancelled navigation (user clicked again) should not show an error.

### URL as state

```text
/q=vue&sort=updated&page=2&status=open
```

- Validate and normalize query values on read: arrays, encodings, defaults, invalid values.
- One writer: either the component updates the URL and the store derives from it, or the store owns it and the URL mirrors it. Never sync both directions with watchers.
- Back/forward must restore the view. Test it.
- Do not put secrets, tokens or personal data in the URL; it is logged, shared and stored in history.

## Store design

### What belongs in a store

| Value | Owner | Why |
|---|---|---|
| Session, permissions, tenant | Store, hydrated per request | Shared across routes and components |
| Shareable filter/sort/page | URL | Must survive refresh and be linkable |
| Server list/detail data | Server cache or a store with explicit invalidation | Duplication is the risk |
| Modal open, hover, draft input | Component | Local lifetime |
| Derived totals, badges | Getter/computed | Never a second copy |
| Theme/preferences | Store plus persistence | Cross-route and often cross-session |

### Pinia structure

- Setup stores compose plain refs and functions; options stores use state/getters/actions. Follow the project's existing style.
- Getters are cached derived values; do not perform side effects there.
- Actions own mutations and side effects. Keep network calls in actions or a dedicated data layer, not in components and getters.
- Use one store per feature or domain, not one monolith. Compose stores rather than importing everything into one.
- Reset on logout: either `$reset` where supported (setup stores often need a custom reset) or a factory that creates fresh state.
- Plugins (persistence, logging) apply globally; document what they do to SSR and tests.
- HMR and devtools behavior differ by store style; verify in the project.

### SSR and hydration

- Create a new Pinia/router/app per request. Never share a module singleton.
- Serialize only the state the client needs, and hydrate before the first render so markup matches.
- Do not persist sensitive state to `localStorage` on the server; guard browser storage.
- Test two requests with different users in one process.
- A store that derives from the URL must use the request URL on the server, not `window.location`.

### Cache and invalidation

- Key caches by user/tenant where data is private.
- Invalidate after a mutation by tag, key or explicit action; do not rely on a page refresh.
- keep-alive retains component instances, not just routes; reset or key them when the underlying entity changes.
- Decide stale-while-revalidate behavior explicitly and show stale/loading state.
- Clear per-user caches on logout, not only the session cookie.

## Correctness, security and operations

- **Guards are not authorization.** The API must check every request. A hidden route is not a permission.
- **No secrets in the URL.** Tokens, emails and ids that grant access do not belong in query strings.
- **One owner per value.** Duplicated URL/store state oscillates and is hard to test.
- **Per-request isolation.** Module-level router/store state leaks between SSR requests.
- **Redirect safety.** Validate return URLs against an allowlist to avoid open redirects after login.
- **Accessibility.** After navigation, move focus to the main heading or container and update the document title. Announce route changes where needed.
- **Errors are routes.** Provide 403, 404, chunk-failure and generic error states.
- **Version-valid APIs.** Vue Router 3 (`mode`, `next`), Vue Router 4/5 (history factories, return-value guards), Vuex 3/4, Pinia 2/3/4 differ. Confirm the installed major.

Version-dependent advice: `createRouter`/`createWebHistory`, typed routes, `defineStore` setup syntax, `$reset`, `storeToRefs`, `pinia` SSR plugins, Vue Router 3 `mode: 'history'` and `next()` all depend on the installed majors. Verify first.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Guard as security | Keep the UX guard but add server-side authorization and a denied-path test |
| Redirect loop | Add a terminating condition or a route that does not re-run the guard |
| Async guard hangs | Resolve or reject on every path, handle errors, add a timeout/telemetry |
| URL/store duplication | Pick one owner, derive the other, delete the sync watchers |
| Store monolith | Split by domain, move URL state to the URL and local UI state to components |
| SSR singleton | Create router/store/app per request; test two requests |
| Hydration mismatch | Serialize the state used in the first render and restore before mount |
| Cache leakage | Key by user/tenant, clear on logout, add an isolation test |
| Chunk load failure | Retry the import or reload, show a fallback route, monitor the error |
| Route a11y regression | Move focus, update title, test keyboard and screen reader basics |
| Unknown major | Read the lockfile and the installed major's guide; report blocked rather than guessing |

## Verification and completion criteria

```bash
node -p "require('vue-router/package.json').version"
node -p "require('pinia/package.json').version"   # or vuex
pnpm test -- <router or store test>
pnpm test
pnpm exec vue-tsc --noEmit   # when configured
pnpm build
```

Add tests for: direct URL entry, refresh, back/forward, unauthorized and forbidden access, redirect after login (including a hostile return URL), store reset on logout, and two-request SSR isolation where applicable.

Complete when:

- each state value has one owner and the route tree reflects it;
- guards terminate, handle errors and are not presented as authorization;
- unauthorized, forbidden, not-found and chunk-failure states exist;
- store structure, reset and invalidation are defined;
- SSR creates state per request and hydration is consistent;
- route-level accessibility (title/focus) is handled;
- version-valid APIs are used, and tests plus type/lint/build results are reported with what was not run.

## Related first-party skills

- `vue` — family entry for cross-cutting work.
- `vue-components` — route-driven components, slots and props.
- `vue-reactivity` — reactivity inside stores and guards.
- `vue-testing` — router/store integration tests and SSR checks.
- `state-management` (ready) and its children — vendor-neutral state, server-state and persistence policy.
- `authentication-authorization` (ready) — the actual authorization boundary.
- `frontend-navigation` and `frontend-accessibility` (ready) — navigation UX, focus and announcements.
- `nuxt` (planned) and its children when present — framework-owned routing, data and SSR.

## External recommendations

None. Use the official Vue Router and Pinia documentation plus the project's existing conventions.

## Sources

- Vue Router guide, https://router.vuejs.org/: routes, guards, lazy loading, scroll behavior, typed routes. npm latest `5.6.1`, last 4.x `4.6.5`, last 3.x `3.6.5`. Checked 2026-12-08.
- Vue Router, navigation guards, https://router.vuejs.org/guide/advanced/navigation-guards.html and lazy loading, https://router.vuejs.org/guide/advanced/lazy-loading.html. Checked 2026-12-08.
- Pinia core concepts, https://pinia.vuejs.org/core-concepts/ and SSR, https://pinia.vuejs.org/ssr/. npm latest `4.1.0`. Checked 2026-12-08.
- Vue documentation, "State Management", https://vuejs.org/guide/scaling-up/state-management.html and "Server-Side Rendering", https://vuejs.org/guide/scaling-up/ssr.html. Checked 2026-12-08.
- Vue Router 3 documentation, https://v3.router.vuejs.org/ and Vuex 3, https://v3.vuex.vuejs.org/ for legacy behavior. Checked 2026-12-08.
- npm registry: `vue` `3.5.47`, `vue-router` `5.6.1`, `pinia` `4.1.0`, `vuex` `4.1.0`. Checked 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Designing a route tree, choosing state owners, structuring stores or planning SSR hydration |
| [Failure modes](references/failure-modes.md) | A guard loop, store duplication, SSR leak, cache leak or chunk failure needs a cause and recovery |
| [Sources](references/sources.md) | Verifying which router/store page or package version supports a claim |
