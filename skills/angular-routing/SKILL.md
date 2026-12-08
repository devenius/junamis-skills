---
name: angular-routing
description: "Use when work is about Angular route architecture and navigation: designing a Routes tree, lazy loading with loadChildren or loadComponent, functional CanActivate/CanMatch/CanDeactivate guards, resolvers and route data, param and query-param handling, nested or auxiliary outlets, redirects, titles, preloading, route-level providers, SPA deep-link fallback, or SSR/prerender/hydration behavior per route. Discovers the installed Angular major and router style first, because standalone provideRouter, functional guards, CanMatch, component input binding and render modes are version-gated."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: angular
  category: web-frontend
  kind: capability
---

# Angular routing

## Purpose and activation

Own the Angular router as a navigation system: the route tree, where code is split and loaded, how a URL becomes data and a rendered view, and how navigation fails and recovers. The outcome is a route model that a reader can follow from a URL to a component, with lazy boundaries, guard and resolver responsibilities, rendering modes and a tested navigation path.

Activate when:

- a feature needs its own route area, nested routes or a lazy boundary;
- navigation misbehaves: the component ignores a param change, a redirect loops, back/forward loses state, a guard blocks a valid user;
- guards, resolvers or route-level providers must be designed or reviewed;
- deep links 404 on refresh, or SSR/prerender must differ per route;
- a route-level accessibility or title/scroll behavior is missing.

This is the capability behind the `angular` family entry; load the family first only when the framework itself is still unidentified.

## When not to use

- The guard's HTTP service is duplicated, cached across users or leaks a subscription: use `angular-services` for provider scope and HTTP; routing owns only the wiring.
- A resolver's observable or signal does not update the template: use `angular-reactivity`.
- A route component's input type, template or change detection is wrong: use `angular-components`.
- The task is form state on a route: use `angular-forms`.
- Router test setup is the whole task: use `angular-testing`.
- The real question is authorization: a route guard is UX, not security. Use `authentication-authorization` and protect the API.
- The task is SPA fallback, SSR hosting or edge redirects on a specific platform: pair with `devops-deployment`.
- A production incident is active: restore service (rollback, cache purge) before redesigning routes.

## Project discovery

Record evidence before proposing an API. Router features differ sharply by major.

| Area | Evidence to collect |
|---|---|
| Version | `ng version`, `package.json`/lockfile for `@angular/core`, `@angular/router`, `rxjs`. Note the major and whether it is Angular 22 (current), 21 (LTS) or 20 (end of life). |
| Style | Standalone bootstrap (`provideRouter` in `app.config.ts`) versus `RouterModule.forRoot/forChild`; mixed NgModule and standalone. |
| Route tree | The route files, `app.routes.ts`, lazy `*.routes.ts`, `children`, empty-path and wildcard routes, named outlets. |
| Guards/resolvers | Class-based (`CanActivate`) versus functional (`CanActivateFn`), where they are provided, and what they return. |
| Rendering | Whether SSR is enabled, `app.config.server.ts`, `app.routes.server.ts` or server route config, `provideClientHydration`, prerender output, `renderMode` support. |
| Hosting | `baseHref`, `deployUrl`, static host or Node server, SPA/404 fallback rules, CDN, redirects. |
| Conventions | Title strategy, breadcrumb and meta service, error and 403/404 pages, scroll and focus handling, auth redirect convention. |
| Quality gates | The exact `ng build`, `ng test`, lint and type-check commands, plus any SSR/prerender build. |

If the router major, SSR setup or hosting model is unknown where the advice depends on it, say so and give the conditional branches instead of guessing.

## Workflow

1. **State the user-visible outcome.** For example "an admin can deep-link to one invoice and see the right record after a param change".
2. **Discover the stack** with the table above; record the Angular major and router style.
3. **Classify** the work: new route area, guard/resolver change, param/data bug, lazy-loading change, SSR/hosting issue or migration. Name one primary class.
4. **Design the route tree.** Group by feature, choose parent/child boundaries, place lazy boundaries, name params, titles and fallbacks. Draw URL → route → component → data source.
5. **Assign responsibilities.** UX guard versus server authorization; resolver versus component fetch; route-scoped service versus root singleton. Reject duplicate fetching.
6. **Implement the slice.** Include loading, empty, error, 403 and 404 states, plus focus and title behavior on navigation.
7. **Handle navigation edges.** Direct URL entry, refresh, back/forward, canceled navigation, unauthorized redirect and chunk-load failure.
8. **Check rendering and hosting.** Confirm which routes render on the server or prerender, that browser-only code is guarded, and that deep links resolve.
9. **Verify.** Router-harness tests for guards/resolvers/params, a deep-link refresh check, and an SSR/prerender build where applicable.
10. **Report.** State the route model, the security boundary, rendering modes, evidence, and unverified cases.

## Correctness, security and operations

- **Version before API.** Standalone routing, `provideRouter`, functional guards, `CanMatch`, `withComponentInputBinding`, route-level providers and per-route render modes are all version-gated. State the minimum version and the fallback for the installed one.
- **Guards are UX.** `CanActivate`/`CanMatch` decide what to show; the API decides what is allowed. Never claim a client guard protects data. Test the API directly as an unauthenticated and unauthorized user.
- **Return a `UrlTree`, not a blind redirect.** A guard that navigates and also returns `true`, or redirects to a path guarded by the same rule, loops. `router.parseUrl('/login?returnTo=...')` keeps one navigation.
- **Param reuse.** Angular reuses the component when only the param changes. Read `paramMap` (observable) or use input binding, not `snapshot` once, and cancel stale requests (`switchMap`).
- **Lazy boundaries.** Use `loadChildren` for a feature and `loadComponent` for one page. `CanMatch` prevents the chunk from loading; `CanActivate` runs after it does. Avoid over-splitting above-the-fold routes.
- **Chunk failure.** An old deploy can delete a chunk a client still references. Catch `NavigationError`, distinguish a chunk-load failure, offer a reload, and keep a server fallback.
- **Route providers.** A provider on a route is scoped to that route's injector. Use it for feature state that must reset on exit; do not put per-user state in a root singleton under SSR.
- **SSR and hydration.** Server-rendered routes must not touch `window`, `document` or `localStorage` in guards/resolvers. Guard with `isPlatformBrowser` or run after render. Prerendered content must match the hydrated client tree.
- **Deep links.** `base href` must be correct; the host must fall back to `index.html` or render the route on the server. A wildcard route is not a hosting fallback.
- **Accessibility.** On `NavigationEnd`, update the document title, move focus to the main heading, announce the page in a live region and restore scroll intentionally. Keep a skip link.
- **Ordering.** Route matching is first-match: put specific paths before empty-path and wildcard routes, and use `pathMatch: 'full'` where a prefix would swallow siblings.

## Failure modes and recovery

| Symptom | Likely cause | Recovery |
|---|---|---|
| Redirect loop or blank screen | Guard redirects to a route that re-runs the same guard | Return a `UrlTree` once; whitelist the login/error routes; log `NavigationCancel` reasons. |
| Detail page shows the previous record | Component reused on param change; snapshot read once | Subscribe to `paramMap` or enable input binding; refetch with `switchMap`. |
| Guard never runs for a lazy route | Wrong guard type or path never matched | Use `CanMatch` to gate loading; log `router.events`; check route order. |
| Data fetched twice | Resolver and component both fetch | Choose one owner; pass resolved data through input binding or `data`. |
| Deep link 404 in production only | Host has no SPA fallback or SSR route | Configure `try_files`/`_redirects`/error document or server rendering; verify `baseHref`. |
| Hydration mismatch | Route content differs server vs client (date, random, browser-only branch) | Render stable markup server-side; move browser-only work to `afterNextRender`. |
| Navigation hangs | Resolver waits on a request that never completes | Add timeout/error handling; resolve only required data. |
| Stale chunk after deploy | Old chunk removed | Catch `NavigationError`, detect chunk load failure, reload once; keep old assets or a fallback page. |
| Lost unsaved changes | No `CanDeactivate` | Add a functional `CanDeactivateFn` returning a confirm/dialog result. |

When blocked, report `blocked`, name the missing evidence (major, SSR setup, hosting, auth contract) and the smallest decision needed. Do not guess.

## Verification and completion criteria

Run project-native commands and distinguish **passed**, **failed** and **not run**:

```bash
ng build
ng test --watch=false
ng lint        # if configured
# SSR/prerender build if the project has it
ng build --configuration production
```

Add task-specific evidence:

- router-harness or `RouterTestingHarness` tests for a guard redirect, a resolver success and failure, and a param change;
- a direct-load and refresh check on a nested URL (and back/forward);
- an unauthorized direct-API request proving the guard is not the security boundary;
- a chunk-failure simulation or a documented reason it is untested;
- focus, title and scroll observed after navigation;
- SSR output for a prerendered route compared with the hydrated client.

Complete when the route tree, lazy boundaries, guard/resolver responsibilities, rendering modes and fallbacks are recorded; the security boundary is stated; param, direct-entry, error and accessibility paths are covered; and checks ran with reported results or an explicit unverified list.

## Migration notes

These moves are version-gated; keep the old form when the installed major predates the new API.

- `RouterModule.forRoot/forChild` → `provideRouter` when moving to standalone bootstrap; map options to `with*` features (`withComponentInputBinding`, `withInMemoryScrolling`, `withPreloading`).
- Class guards → functional guards: keep the injected services, return `boolean | UrlTree | Observable | Promise` from the function.
- `CanLoad` → `CanMatch`; `CanMatch` can also redirect and runs before the chunk is fetched.
- Route components with `@Input` set by the router → `withComponentInputBinding` and signal inputs, if the major supports it.
- Eager module routes → `loadChildren` per feature, measured before splitting further.
- Keep URLs stable through a migration; add redirects from old paths and test direct entry on each.

## Related first-party skills

Load on demand; none is mandatory.

- `angular` — family entry when the framework or task type is still broad.
- `angular-components` — route components, inputs and templates.
- `angular-reactivity` — param/data streams, signals and `switchMap` lifecycle.
- `angular-services` — guard/resolver services, HTTP and route-scoped providers.
- `angular-testing` — router harness and navigation tests.
- `frontend-navigation` and `frontend-accessibility` — navigation UX, focus, titles and announcements.
- `authentication-authorization` — the real authorization boundary.
- `devops-deployment` — SPA fallback, SSR hosting and redirects.

## External recommendations

- `angular-official` (selector `angular-developer`, repository `github.com/angular/skills`) — optional and conditional. Use only when the team has explicitly opted into external recommendations, the per-skill license has been checked, and the installed Angular version is supported. It is never bundled or required. First-party fallback: this skill plus `angular.dev`.

No other external skill is recommended for Angular routing.

## Sources

- Angular documentation, Routing and Navigation guides, `angular.dev/guide/routing`; Router reference; guards; lazy loading; SSR and prerendering. Living documentation, versioned per release. Accessed 2026-12-08.
- Angular releases, `github.com/angular/angular/releases`; current stable Angular 22.3.2 published 2026-12-01; Angular 21.x is LTS and Angular 20 reached end of life on 2026-11-28. Checked 2026-12-08.
- RxJS, `npmjs.com/package/rxjs`; latest 7.8.2, RxJS 9 is a beta line. Checked 2026-12-08.

The dated register with versions and caveats is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Route architecture](references/route-architecture.md) | Designing a route tree, choosing lazy boundaries, guard/resolver responsibilities or named outlets |
| [Rendering and deep links](references/rendering-and-deep-links.md) | SSR, prerender, hydration, hosting fallback, accessibility and scroll behavior per route |
| [Failure modes](references/failure-modes.md) | Diagnosing loops, param reuse, duplicate fetches, chunk failures, SSR hazards and their recovery |
| [Sources](references/sources.md) | Checking the exact source, version or date behind a routing claim |
