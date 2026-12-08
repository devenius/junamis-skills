---
name: react-router-routing
description: "Use when React Router routing itself is the task: designing a nested route tree with layouts, index and splat routes, converting component routes to route objects or route modules, typing params, writing loaders and actions, handling error boundaries, throwing redirects, or using type-safe route helpers. Covers declarative, data and framework mode differences and v6/v7/v8 API changes. Discovers the installed version and mode first; SSR, hydration and upgrade work belong to the rendering and migration siblings."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: react-router
  category: full-stack
  kind: capability
---

# React Router routing

## Purpose and activation

Own the route model: how a URL maps to a branch of nested routes, which layout renders which outlet, where data is loaded and mutated, which boundary catches an error, and how navigation redirects. The outcome is a route tree a reader can trace from URL to component to data source, with typed params, explicit loader/action ownership and tested error and redirect paths.

Activate when:

- a feature needs a new route area, nested layout, index route, optional segment or splat;
- loaders or actions are being designed, duplicated or debugged;
- params are untyped, stale or reused incorrectly across navigations;
- an error boundary renders the wrong level, or a redirect loops;
- route objects and route modules must be converted or reconciled;
- type-safe `href`/`Route` helpers are missing or misconfigured.

The family entry (`react-router`) owns mode and version selection when the task is still broad. Once the route model is the subject, this skill owns it.

## When not to use

- The task is SSR, SPA, prerender, hydration, streaming or pending UI: use `react-router-rendering`.
- The task is a major upgrade, Remix move or data-API conversion: use `react-router-migration`.
- React hooks, component identity or state ownership cause the bug: use `react-hooks` or `react-state`.
- The question is generic navigation UX, focus management or form design: use `frontend-navigation` or `frontend-accessibility`.
- Authorization policy is the subject: a route guard is not security. Use `authentication-authorization` and still protect each loader/action.
- A production incident is active: restore service first, then redesign routes.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Version | `react-router` (and stale `react-router-dom`), `@react-router/dev`, React, from `package.json` and the lockfile. Note the major. |
| Mode | `<Routes>` (declarative), `createBrowserRouter` (data), `routes.ts` + Vite plugin (framework). |
| Route tree | `app/routes.ts`, `root.tsx`, route modules, `children`, index/layout/splat routes, component routes nested inside a route. |
| Data exports | `loader`, `clientLoader`, `action`, `clientAction`, `middleware`, `shouldRevalidate`, `HydrateFallback`, `ErrorBoundary`. |
| Params | Dynamic, optional and splat segments; who reads `useParams`, `params` props or generated types. |
| Errors | Root and nested boundaries, `isRouteErrorResponse`, `data()`, thrown `Response`. |
| Redirects | `redirect`, `redirectDocument`, `replace`, navigation in loaders/actions/effects. |
| Types | `.react-router/types`, `rootDirs`, `Route` imports, `href` helper, `generatePath`. |
| Conventions | Route file layout, path naming, auth redirect, breadcrumbs, test harness. |

If the version or mode is unknown where an API depends on it, state the branch instead of guessing.

## Workflow

1. **State the outcome.** "An admin can deep-link to one invoice, see the right record after a param change, and get a 404 boundary for a missing id."
2. **Discover** the version, mode and current route tree; capture a baseline test or build result.
3. **Draw the tree.** URL pattern -> matched routes -> layouts -> outlet -> loader/action -> component. Mark index, layout, optional and splat routes.
4. **Assign data ownership.** One loader per data need; parent loaders must not be treated as authorization for children. Decide server vs client loader.
5. **Assign error ownership.** Put a boundary where the shell should survive; always have a root boundary. Decide which errors are expected (`data(..., {status: 404})`) and which are bugs.
6. **Assign mutation ownership.** Actions handle form submissions and revalidate affected loaders. Use fetchers when navigation is not wanted.
7. **Type the boundary.** Generated `Route` types in framework mode; explicit param types in data mode; type-safe `href` for links.
8. **Implement one slice** including loading, empty, error, unauthorized and success states.
9. **Verify** with route tests, direct URL entry, back/forward, a missing-id 404 and a mutation.
10. **Report** the route model, data/error ownership, evidence and unverified cases.

## Route model patterns

- **Layout owns chrome, leaf owns data.** A layout renders header/sidebar plus `<Outlet />`; the leaf loader fetches the record. Put a boundary on the layout if the shell should survive a leaf failure.
- **Index is a default child.** `/dashboard` renders the dashboard layout plus its index route. Do not give the index route a path.
- **One URL, one owner.** When a legacy `<Routes>` tree and a route module tree coexist, decide per URL which tree renders. A catch-all bridge is temporary and must be tracked.
- **Params flow down, not sideways.** A child reads its own params; a parent that needs a child's param is usually the wrong shape.
- **Actions colocate with the form target.** A fetcher action can live on a different route than the form; name the target explicitly with `action`.
- **Type-safe links beat string concatenation.** Use the framework `href` helper or `generatePath` so a renamed param fails typecheck instead of at runtime.

## Correctness, security and operations

- **Version before API.** v6.4 added data routers. v7 merged Remix and added framework mode. v8 is non-breaking from v7 after flags, removes `react-router-dom`, and requires React 19.2.7+, Node 22.22+ and (framework) Vite 7+.
- **Parallel loaders.** Matched loaders run in parallel and can be requested independently. A parent loader cannot protect a child; authenticate and authorize in each loader/action or in middleware.
- **No secrets in loader data.** Return a DTO. The browser receives everything the loader returns, including fields the UI does not render.
- **Params are strings.** Validate and parse ids in the loader; do not trust a param for authorization or database syntax.
- **Index vs layout.** An index route renders at the parent URL and cannot have children. A pathless layout adds nesting without a URL segment.
- **Splat semantics.** `files/*` puts the remainder in `params["*"]`. v6 to v7 changed relative-splat-path behavior behind `v7_relativeSplatPath`; split `dashboard/*` during migration.
- **Redirects are responses.** Throw `redirect()` from loaders/actions, return it from actions where appropriate, and never redirect in a loop guarded by the same rule. Validate user-supplied redirect targets because the helper accepts absolute URLs.
- **Revalidation.** Actions revalidate loaders by default. `shouldRevalidate` opts a route out; always returning false can leave the UI stale.
- **Error boundaries are not control flow.** Use them for unexpected errors and genuine 404/403 responses; use form validation for expected input errors.
- **Generated types are build artifacts.** Add `.react-router/` to `.gitignore` and run `react-router typegen` before `tsc` in CI.

## Failure modes and recovery

| Symptom | Likely cause | Recovery |
|---|---|---|
| Child shows the previous record | Param changed but a component read the param once | Read the param in the loader and key the data to the loader result; avoid storing params in state. |
| Error boundary at the wrong level | No boundary between throw site and root | Add a boundary on the nearest layout that should survive; test by throwing from each level. |
| 404 renders as a generic crash | Thrown `Error` instead of a response | `throw data("Not found", { status: 404 })` and branch on `isRouteErrorResponse`. |
| Redirect loop | Loader redirects to a path that re-runs the same rule | Whitelist login/error paths and log the redirect reason. |
| Data fetched twice | Loader and component both fetch | Choose one owner; pass loader data down. |
| Stale list after submit | Action mutates but revalidation is disabled | Remove the blanket `shouldRevalidate: false` or revalidate explicitly. |
| `params.id` undefined | Route path and link path disagree | Print the matched routes with `useMatches`; fix the path or the link. |
| Type errors after adding a route | Types not regenerated | Run `react-router typegen`; check `rootDirs` includes `.react-router/types`. |
| Unauthorized data returned | Parent guard only | Enforce in the child loader/action or middleware; test the direct data URL. |
| `react-router-dom` import conflict | Duplicate majors during migration | Dedupe; in v8 import from `react-router` and DOM APIs from `react-router/dom`. |

When blocked, report the missing evidence (version, route file, reproduction, auth contract) and the smallest decision needed.

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
pnpm exec tsc --noEmit
pnpm test
pnpm build        # react-router build in framework mode
```

Task-specific evidence:

- a route test for URL -> component -> loader data;
- direct entry and refresh on a nested and a parameterized URL;
- back/forward after navigation;
- a missing-id request rendering the intended 404 boundary;
- a form submission that revalidates the list;
- an unauthorized direct data request proving the loader, not the UI, enforces access.

Complete when the route tree, param types, loader/action ownership, error boundaries and redirects are recorded; loading, empty, error, unauthorized and success paths are covered; and checks ran with reported results or an explicit unverified list.

## Related first-party skills

Load on demand; none is mandatory.

- `react-router` - family entry for mode, version and child selection.
- `react-router-rendering` - SSR, hydration, pending UI and server/client data boundaries.
- `react-router-migration` - version upgrades and data-API conversion.
- `react` / `react-hooks` / `react-components` - React mechanics behind route components.
- `frontend-navigation` / `frontend-accessibility` - navigation UX, focus and announcements.
- `typescript` - advanced param, loader and generated-type problems.
- `testing` - strategy and CI for route tests.
- `authentication-authorization` - the real authorization boundary.
- `devops-deployment` - SPA fallback and hosting when a deep link 404s in production.

## External recommendations

None. No external recommendation entry applies to React Router routing; use the official React Router docs and this first-party guidance.

## Sources

- React Router docs, `reactrouter.com`: Routing, Route Object, Route Module, Actions, Error Boundaries, `redirect`, Type Safety. Current major v8. Accessed 2026-12-08.
- `react-router` npm metadata, `registry.npmjs.org/react-router/latest`: 8.5.3, Node >=22.22.0, peer React >=19.2.7. Checked 2026-12-08.
- React versions, `react.dev/versions`: latest documented major 19.3; npm 19.3.1. Accessed 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Route configuration](references/route-configuration.md) | Designing the tree, layouts, index/optional/splat routes, converting component routes to objects or modules |
| [Data APIs](references/data-apis.md) | Writing loaders/actions, fetchers, revalidation, middleware and server/client data ownership |
| [Errors and redirects](references/errors-and-redirects.md) | Choosing boundaries, throwing responses, redirect targets and recovery |
| [Failure modes](references/failure-modes.md) | Diagnosing stale params, wrong boundaries, loops, duplicate fetches and type errors |
| [Sources](references/sources.md) | Checking the exact URL, version or date behind a routing claim |
