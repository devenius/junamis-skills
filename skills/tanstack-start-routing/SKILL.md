---
name: tanstack-start-routing
description: "Use for TanStack Start routing work in an existing app: designing or restructuring file-based routes and the generated route tree, choosing layouts and pathless routes, validating path params and search params, writing loaders and beforeLoad logic, wiring typed navigation, or diagnosing stale data and broken route types. Owns the URL contract and route data flow; leaves rendering strategy to tanstack-start-rendering and server-only logic to tanstack-start-server."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: tanstack-start
  category: full-stack
  kind: capability
---

# TanStack Start routing

## Purpose and activation

Design and repair the routing layer of a TanStack Start application: the file-route structure, the generated route tree, layout nesting, the path and search contract, loader data flow and typed navigation. TanStack Start relies on TanStack Router for its routing system, so the route contract is the same one Router documents.

The outcome is a route change where the URL is the single source of truth for navigation state, loaders depend only on what they use, types flow from the route definition to links and hooks, and the route tree builds cleanly.

Activate when:

- adding, moving, renaming or flattening route files;
- choosing between directory routes, flat routes, pathless layouts or break-out routes;
- a route needs params or search validation;
- a loader refetches too often, runs with the wrong data, or duplicates a cache;
- navigation links lose type safety or pass the wrong search;
- the generated route tree is stale, duplicated or fails to build.

For the overall app design, load `tanstack-start` first. For SSR/hydration decisions load `tanstack-start-rendering`; for server functions and authorization load `tanstack-start-server`.

## When not to use

- Rendering mode, hydration or streaming is the subject: use `tanstack-start-rendering`.
- Server functions, middleware, cookies or server route handlers are the subject: use `tanstack-start-server`.
- React component, hook or state mechanics dominate: use `react-*`.
- The router is used without Start: use Router documentation and a general frontend skill.
- Shared UI navigation, menus or accessibility method belongs to `frontend-navigation` or `frontend-accessibility`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | Resolved `@tanstack/react-router` and `@tanstack/react-start`; the Router major changes APIs across 1.x minors. |
| Route source | `src/routes` (or configured directory), file conventions in use (directory, flat, mixed), `__root.tsx`, pathless layouts, break-out routes. |
| Generated tree | `routeTree.gen.ts` and how it is regenerated (Vite plugin, CLI). Never hand-edit it. |
| Router setup | `src/router.tsx`, `createRouter`, context registration, default preload/stale/pending options, scroll restoration. |
| Params and search | Existing `validateSearch`, schema library and adapter, `loaderDeps`, search middlewares (`retainSearchParams`, `stripSearchParams`). |
| Loaders | Loader and `beforeLoad` patterns, router loader cache vs TanStack Query, error and pending components. |
| Navigation | `<Link>`, `useNavigate`, `from`/`to` usage, typed hooks, redirects. |
| Type safety | `tsr.config.json` or plugin options, registered router type, lint rules, the project's type-check command. |
| Conventions | Feature layout, naming, colocated components, the nearest two or three routes. |
| Acceptance | The URL states that must work and the evidence: a navigation test, a type check, a build of the route tree. |

If the Router major or the route directory cannot be established, stop before recommending options.

## Workflow

1. **Model the URL.** Write the path and search states as a small table: which values belong in the path, which in search, which are ephemeral UI state. Path segments identify a resource; search params describe a view of it.
2. **Map the tree.** Draw the current route hierarchy and the layout nesting. Decide which segments are layouts (shared shell, guards, loaders) and which are leaves.
3. **Choose file conventions.** Prefer the convention already used. Use directories for wide hierarchies, dot notation for deep one-off nesting, `_pathless` for layout-only grouping, and a trailing `_` to break out of a parent layout when a route must not inherit it.
4. **Define params and search validation.** Validate every value that comes from the URL. Provide fallbacks for malformed search so the UI stays usable, or an error component when failure must be visible.
5. **Place data loading.** Use `beforeLoad` for context and redirects, `loader` for route data, `loaderDeps` for the search values the loader actually uses. Choose router cache or TanStack Query, not both for the same data.
6. **Wire navigation.** Use typed `<Link>` and `useNavigate` with `from`/`to` so search and params are checked. Add `retainSearchParams` or `stripSearchParams` when a value must survive or disappear across links.
7. **Handle states.** Add pending, error and not-found components at the right level; do not let a child error blank the whole app.
8. **Regenerate and verify.** Rebuild the route tree, run type check and the route tests. Record what was not checked.

## Correctness, security and operations

- **URL input is untrusted.** `params.parse` and `validateSearch` are the boundary. Validate shape, range and enum membership; never pass raw search into a query or a server call.
- **`beforeLoad` is not authorization.** It is route UX and context. Data authorization belongs in the server function or server route that reads the data.
- **`loaderDeps` is a cache key.** Return only the fields the loader uses; returning the whole search object invalidates on every unrelated change. Keep it deterministic and side-effect free.
- **One owner per datum.** Do not hold the same filter in the URL, a store and component state.
- **Loader data is serialized on SSR.** Return plain data, not class instances or functions.
- **Abort stale work.** Pass `abortController.signal` into fetches so outdated navigations cancel.
- **Pending thresholds are not loading logic.** Defaults are optimistic delays; do not put business logic in them.
- **Types are generated.** If a link or hook is untyped, regenerate the tree and check the registered router type before casting.

Version-dependent advice: the `validateSearch` adapter behavior (Zod v3 vs v4), object-form `loader`, `staleReloadMode`, search middlewares and route context APIs depend on the installed Router minor. Confirm against the resolved version.

## Route review checklist

Use this when reviewing an existing routing change rather than writing a new one.

- **URL model:** every durable view state has one home; ephemeral state is not in the URL.
- **Tree shape:** layouts are intentional, no route inherits a shell it does not want, and no path is defined twice.
- **Params:** dynamic segments are parsed to their real type exactly once.
- **Search:** `validateSearch` covers every param, gives fallbacks or an error path, and preserves input/output types.
- **Loaders:** `loaderDeps` is minimal and deterministic; the loader is cancellation-aware; no second cache owns the same data.
- **Navigation:** links and imperative navigation are typed; `retainSearchParams`/`stripSearchParams` are used where values should persist or disappear.
- **States:** pending, error and not-found handling exists at a level that does not blank the whole app.
- **Guards:** `beforeLoad` gates UX only; private data is still authorized where it is read.
- **Artifacts:** the generated route tree is current and is not hand-edited.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Loader refetches on unrelated search change | Narrow `loaderDeps` to the used fields |
| Search param arrives as `unknown` or a string | Add `validateSearch` with a schema or adapter that preserves input/output types |
| Duplicate route path error | Keep one file per path; check `index`, `route.tsx` and flat names that collide |
| Stale route tree after moving a file | Delete the generated tree only if the tool regenerates it, then restart the dev server or run the generator |
| Child route inherits an unwanted layout | Use a break-out (`_` suffix) route or restructure the layout |
| Redirect loop in `beforeLoad` | Check the condition against the current location and ensure the login route is excluded |
| Data stale after mutation | Invalidate the router or the owning query key; do not mutate loader cache by hand |
| API missing in this version | Check the resolved Router version and matching docs; state the upgrade prerequisite |
| Blocked by missing reproduction or generated types | Report `blocked` with the missing evidence |

## Verification and completion criteria

```bash
pnpm exec tsc --noEmit     # route types and registered router
pnpm test                 # route/navigation tests
pnpm build                # route tree generation and production build
```

Task-specific evidence:

- a test that navigates to a URL with search params and asserts the rendered result;
- a type-level check that an invalid link fails;
- a check that a malformed param falls back or renders the error component;
- a check that a mutation invalidates the owning cache;
- a back/forward navigation check for state kept in the URL.

If the project has no route test harness, state that and verify with a type check plus a manual navigation record. Do not describe a manual check as an automated test.

Complete when:

- the URL contract (path, search, ephemeral state) is written down;
- the route tree and layout nesting are intentional;
- every URL-derived value is validated;
- loaders depend only on used values and have one data owner;
- pending, error and not-found behavior is defined;
- navigation is typed and the tree regenerates cleanly;
- checks ran and their results are reported;
- unverified assumptions and residual risk are listed.

## Related first-party skills

- `tanstack-start` — family entry for cross-cutting design and discovery.
- `tanstack-start-rendering` — when route-level `ssr` options or hydration interact with the route.
- `tanstack-start-server` — when the loader calls a server function or authorization matters.
- `react` and `react-*` — component, hook and state mechanics inside route components.
- `typescript` — advanced inference and type-level testing.
- `state-management` — when URL state competes with a store or server-state library.
- `testing` — test strategy and fixtures.
- `frontend-navigation`, `frontend-accessibility` — shared navigation and accessibility method.

## External recommendations

None. No verified external skill in `catalog/external-skills.yaml` applies specifically to TanStack Start routing. Use official TanStack Router documentation and first-party guidance.

## Sources

Opened 2026-12-08; versions and caveats are recorded in `references/sources.md`.

- TanStack Router documentation, "File-Based Routing", "Search Params" and "Data Loading".
- TanStack Start documentation, "Overview", "Server Routes" and "Selective SSR".
- npm registry metadata for `@tanstack/react-router` and `@tanstack/react-start`.
- The project's installed Router version and generated route tree are authoritative.

## Reference map

| File | Load when |
|---|---|
| [Routing model](references/routing-model.md) | Designing the route tree, layouts, pathless routes and file conventions |
| [Data and navigation](references/data-and-navigation.md) | Writing params/search validation, loaders, loader dependencies and typed links |
| [Failure modes](references/failure-modes.md) | A route, loader, cache or type failure needs a cause and recovery |
| [Sources](references/sources.md) | Verifying which Router page or version supports a claim |
