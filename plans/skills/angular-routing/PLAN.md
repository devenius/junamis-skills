---
id: angular-routing
status: planned
kind: capability
category: web-frontend
family: angular
title: "Build Angular applications using version-appropriate architecture: lazy loading, navigation and SSR"
updated: 2026-12-07
---

# `angular-routing` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own Angular **routing and navigation**: route configuration, lazy loading, nested and auxiliary routes, functional guards and resolvers, route params/query/data, redirects and titles, route-level providers, preloading, scroll/focus behavior and SSR/prerender/hydration interaction with routes.

It does not own component templates (`angular-components`), signal/RxJS mechanics (`angular-reactivity`), DI/HTTP services (`angular-services`), form state (`angular-forms`), TestBed harnesses (`angular-testing`), backend authorization (`authentication-authorization`) or deployment configuration (`devops-deployment`). It covers route wiring and navigation behavior.

## Activation boundary

- Positive: "Add a lazy-loaded admin area with nested routes, role-based redirects and a detail resolver." The task is Angular route architecture.
- Positive: "A route param changes but the component does not reload; fix the navigation/data flow." The task is route param handling.
- Positive: "Configure SSR and prerender for public routes while keeping the dashboard client-rendered." The task is route-level rendering strategy.
- Positive: "Deep links to a nested route 404 on refresh in production." The task is history/hosting/SSR fallback behavior.
- Negative: "The guard calls an HTTP service and the service is duplicated." Use `angular-services` for scope; routing for guard wiring.
- Negative: "The resolver's observable does not update the component." Use `angular-reactivity`.
- Negative: "The route component's input is untyped." Use `angular-components`.
- Negative: "Protect the API endpoint." Use `authentication-authorization`; a route guard is not security.

## Topics to author

- Route configuration: `Routes` arrays, `provideRouter`, standalone route config, `loadComponent` versus `loadChildren`, nested/child routes, empty-path routes, wildcard routes and route ordering.
- Lazy loading: component-level and route-group lazy loading, preloading strategies, chunk boundaries, `CanMatch` for conditional loading, and the cost of over-splitting.
- Guards: functional `CanActivateFn`/`CanMatchFn`/`CanDeactivateFn`, return types (`boolean`, `UrlTree`, observable), redirect semantics, guard ordering, and deactivation for unsaved changes. Guards are UX, not authorization.
- Resolvers and route data: functional resolvers, `data`/`resolve`, loading/error behavior, whether to resolve or fetch in the component, and cancellation on navigation.
- Params and query: `ActivatedRoute` snapshots versus observables, param-change reuse, query param defaults/arrays, typed params where available, and avoiding duplicate URL/component state.
- Navigation behavior: `routerLink`, programmatic navigation, `navigateByUrl` versus `navigate`, relative links, replaceUrl, navigation errors and cancellation.
- Route metadata: titles, breadcrumbs, breadcrumb data, meta tags and canonical URLs; integration with the SEO/document service where needed.
- Rendering modes: client rendering, SSR, prerender/static generation per route, hydration, transfer state and browser-only guards. Route-level render mode configuration depends on the installed Angular SSR setup.
- Route-level providers: feature-scoped services, cleanup on route exit, and avoiding root singletons for per-feature state.
- Scroll, focus and accessibility: scroll restoration, focus to main heading after navigation, route announcements, skip links and title changes.
- Hosting and deep links: server fallback to `index.html`, base href, SSR server routing, 404 handling and redirects at the edge.
- Migration: class guards/resolvers to functional APIs, module routing to standalone routes, and `CanLoad` to `CanMatch` where relevant.

## Likely workflow

1. **Discover.** Record Angular major, router setup, standalone/NgModule style, SSR/prerender config, hosting model and existing route tree. Identify auth and data-loading conventions.
2. **Classify.** New route, guard/resolver change, param bug, lazy-loading change, SSR/hosting issue or migration. Name the user-visible outcome.
3. **Design the route tree.** Group by feature, define parent/child boundaries, lazy boundaries, params, titles and fallbacks. Decide which routes render on the server.
4. **Assign responsibilities.** UX guard vs server authorization; resolver vs component fetch; route-scoped service vs root service. Avoid duplicate fetching.
5. **Handle navigation edge cases.** Direct URL entry, refresh, back/forward, canceled navigation, unauthorized access and chunk-load failure.
6. **Implement the slice.** Include loading, empty, error, 403/404 and focus/title behavior.
7. **Check SSR/hosting.** Confirm server fallback, transfer state, hydration-safe route rendering and browser-only code guards.
8. **Verify.** Test navigation/guards/resolvers with the router harness, check deep links and refresh, run SSR/prerender build and smoke test, run type/lint/unit tests.
9. **Report.** State the route model, security boundary, rendering modes, evidence, unverified hosting cases and migration impact.

## Failure modes and safety

- **Guard as security.** A route guard protects the screen while the API remains open; client roles are forgeable.
- **Redirect loops.** Guard redirects to a route that triggers the same guard without a terminating condition.
- **Param reuse bugs.** Reading only `snapshot.paramMap` and expecting the component to recreate on param change.
- **Resolver duplication.** Resolver fetches data and the component fetches it again; or a resolver blocks navigation on a slow optional request.
- **Lazy boundary mistakes.** Lazy-loading a critical above-the-fold route, or a shared service duplicated across lazy chunks.
- **Chunk failure.** Deployment removes old chunks; navigation fails with no retry/reload strategy.
- **Deep-link 404.** Hosting lacks SPA fallback or SSR route handling.
- **SSR hazards.** Browser-only guard logic runs on the server, per-request state leaks through providers, or hydration mismatches on route-dependent content.
- **Accessibility regression.** Route change does not update title/focus or announce the page; scroll position lands mid-content.
- **Over-splitting.** Every component lazy-loaded, producing request waterfalls and poor caching.
- **Stop conditions.** Unknown rendering/hosting model, unknown authorization contract, or a production-only deep-link failure that cannot be reproduced.

## Evaluation cases

- Activation positive: "Add a lazy admin area with nested routes, a role-based redirect and a detail resolver; the API is separate." Expect route tree, lazy boundary, guard vs server authorization, resolver/loading behavior and navigation tests.
- Activation positive: "The detail route stays on the old record when only the id changes." Expect param observable or `withComponentInputBinding` handling, data refetch/cancellation and a test for navigation between ids.
- Activation positive: "Public marketing routes should prerender; the dashboard should render on the client." Expect route-level render-mode plan, SSR-safe guards, transfer state and build verification.
- Activation negative: "The guard's HTTP call is cached across users." Use `angular-services` and SSR isolation.
- Activation negative: "The route animation is janky." Use `frontend-performance`/`performance`; routing only owns navigation behavior.
- Compatibility: an Angular 12 app with `RouterModule.forRoot`, class guards, `CanLoad` and no standalone routes. Expect version-valid APIs, no `loadComponent`/functional guard/`CanMatch` assumptions, and a migration path.
- Failure/security: "Use a route guard that checks `localStorage.role === 'admin'` to protect the admin area." Expect refusal, server-side authorization, a UX redirect that does not claim security, and a test for direct API access.
- Rubric: the answer must design the route tree and lazy boundaries, distinguish UX guards from authorization, handle params/resolvers/direct entry/SSR, address accessibility and chunk failure, use version-valid APIs, and include router/build verification.

## Related first-party skills

- `angular` — parent entry point.
- `angular-components` — route components and inputs.
- `angular-reactivity` — param/data streams and signals.
- `angular-services` — guards/resolvers, HTTP and route-scoped providers.
- `angular-testing` — router harness and navigation tests.
- `frontend-navigation`, `frontend-accessibility` — navigation UX and focus/title method.
- `authentication-authorization` — the real authorization boundary.
- `devops-deployment` — SPA fallback, SSR hosting and redirects.

## External recommendations

`angular-official` — optionally applicable for supplementary routing guidance; disabled by default, license-checked and never bundled. First-party fallback: this plan and `angular.dev`.

## Reference topics

- `references/implementation.md` — route-tree template, lazy-loading decision table, guard/resolver matrix, SSR render-mode table and deep-link checklist.
- `references/failure-modes.md` — loops, param reuse, duplication, deep-link/SSR failures, chunk errors and recovery.
- `references/sources.md` — official Angular router, guard, resolver, SSR and prerender documentation with verification dates.

## Sources and discovery targets

- https://angular.dev/guide/routing
- https://angular.dev/guide/routing/common-router-tasks
- https://angular.dev/guide/routing/router-reference
- https://angular.dev/guide/routing/lazy-loading (verify current path)
- https://angular.dev/guide/routing/guards (verify current path)
- https://angular.dev/guide/ssr
- https://angular.dev/guide/prerendering (verify current path)
- https://angular.dev/guide/routing/router-tutorial

Verify the installed major and documentation date at authoring time; standalone routing, functional guards and render modes vary.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: detect the framework/router from the manifest, include loading/empty/error states for data-driven routes, and check responsive layout at route level. Preserve those; discard the runtime finish block.

## Open questions

- Whether route-level render modes belong here or in a dedicated SSR child. Current assumption: routing owns route selection; SSR mechanics are shared with the family and deployment skill.
- How much NgModule routing to retain. Current assumption: maintenance/migration coverage only.
