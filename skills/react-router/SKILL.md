---
name: react-router
description: "Use for broad or mixed React Router work: identifying whether a project uses declarative, data or framework mode; deciding between React Router as a library and as a full meta-framework; handling v6, v7 and v8 differences; and choosing the smallest useful child (routing, rendering or migration) plus any React or frontend capability. Discovers the installed react-router and React versions, the mode-defining top-level API, the route configuration and the rendering strategy before recommending anything."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: react-router
  category: full-stack
  kind: framework
---

# React Router

## Purpose and activation

Own the React Router decision layer: which mode the project actually uses, which major it runs, where routing ends and React or frontend concerns begin, and which child capability the task needs. The outcome is a scoped plan or review with a named mode, a version-backed API set, a route model, the minimum set of loaded skills and a verification path that matches the project's real toolchain.

Activate when:

- a request names React Router but not a specific concern ("our routing is a mess", "should we move to framework mode");
- the same symptom could belong to route configuration, data loading, rendering or an upgrade;
- you must choose between React Router as a library (declarative or data mode) and as a framework (Vite plugin, route modules);
- an existing v6, v7 or v8 project needs a direction before a narrow change;
- a routing decision has to be compared with `nextjs` or another React meta-framework.

Deactivate once the task resolves to one child; load that child directly instead of carrying the family.

## When not to use

- A React hook, component, state or effect question without routing impact: use `react` or its children.
- Route-tree design, loaders/actions, error boundaries or params are the whole task: use `react-router-routing`.
- SSR, SPA, prerender, hydration, streaming or pending UI is the whole task: use `react-router-rendering`.
- A version upgrade, Remix move or data-API conversion is the whole task: use `react-router-migration`.
- Generic layout, navigation, form or accessibility method that is framework-agnostic: use `frontend` and `frontend-*`.
- Choosing a meta-framework rather than working inside React Router: compare with `nextjs` or the planned `tanstack-start`.
- React Native routing: out of scope.

## Project discovery

Record evidence, not a memory of "current React Router". Versions change the answer sharply.

| Area | Evidence to collect |
|---|---|
| Packages | `package.json` and the lockfile for `react-router`, `react-router-dom`, `@react-router/dev`, `@react-router/node` and any adapter (`@react-router/express`, `@react-router/cloudflare`, `@react-router/architect`). Note duplicates and stale `react-router-dom`. |
| React | `react` and `react-dom` versions from the lockfile. React Router v8 requires React and React DOM 19.2.7 or newer; v7 requires 18. |
| Mode | The top-level API: `<BrowserRouter>` and `<Routes>` (declarative), `createBrowserRouter` with `<RouterProvider>` (data), or `routes.ts` plus the React Router Vite plugin (framework). Mixed trees are common during adoption. |
| Route config | `app/routes.ts`, file-system routes (`@react-router/fs-routes`), route objects, component routes, the root route and any splat/catch-all route. |
| Rendering | `react-router.config.ts` for `ssr` and `prerender`; server and client entry files; `HydrateFallback`; hosting adapter. |
| Data | Which routes export `loader`, `clientLoader`, `action`, `clientAction` or middleware; what `shouldRevalidate` does; where sessions and cookies are read. |
| Type safety | `react-router typegen`, `.react-router/types`, `rootDirs`, and whether `Route` types or a type-safe `href` helper are in use. |
| Conventions | File layout, error boundary style, redirect helpers, pending UI, test harness and the exact CI commands. |

If the major, mode or rendering strategy cannot be established where the advice depends on it, report the missing evidence and give conditional branches instead of guessing.

## Workflow

1. **State the outcome.** One or two sentences: what must be true for the user, and how it will be observed.
2. **Discover the stack** with the table above; capture a baseline check before changing anything.
3. **Classify the work:** greenfield feature, existing-feature change, review, upgrade, rendering change or incident.
4. **Establish the mode and major.** Read the top-level API rather than the folder name. A project with `routes.ts` is framework mode even if it also renders `<Routes>` somewhere.
5. **Map the route model.** URL -> matched route -> layout -> loader/action -> component. Note index, layout, optional and splat routes and which boundary owns each error.
6. **Select children minimally.** Use the table below; record why each selected child is needed and why adjacent children are not.
7. **Add cross-domain skills only for a real concern.** A navigation component does not need a store, a backend or deployment guidance.
8. **Plan one vertical slice** that includes loading, empty, error, unauthorized and success paths where they exist.
9. **Decide under constraints.** Prefer the project's existing convention. When recommending a newer API, state the minimum version, interop and fallback.
10. **Verify and report.** Run project-native commands plus one task-specific scenario; distinguish passed, failed and not run.

### Child selection

All three children are independently selectable. Never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `react-router-routing` | The route tree, nested layouts, params, loaders/actions, error boundaries, redirects or type-safe route helpers are central. | The task is purely how the page renders or upgrades. | `react-router-rendering`, `react-router-migration` |
| `react-router-rendering` | SSR, SPA, prerender, hydration, `HydrateFallback`, streaming, pending UI or server/client boundaries shape the task. | The route model or data API is the actual subject. | `react-router-routing` |
| `react-router-migration` | A v5/v6/v7 upgrade, data-API conversion, Remix move, adapter change or incremental adoption is central. | The project already runs the target major and only a feature changes. | `react-router` plus the relevant child |

### Cross-domain composition

- `react` and `react-*` for React mechanics: hooks, state ownership, Suspense and rendering boundaries, component API, performance, tests. React Router owns the routing adaptation, not React itself.
- `frontend` and `frontend-*` for layout, navigation, forms, feedback, accessibility and design-system method.
- `nextjs` (ready) or `tanstack-start` (planned) when the real decision is which meta-framework to use; state a criterion rather than mixing their conventions into a React Router answer.
- `typescript` for generated route types and non-trivial param/loader typing.
- `testing` for strategy and CI; the project's own harness for router tests.
- `authentication-authorization` when authorization crosses a loader, action or middleware.
- `devops-deployment` for adapters, hosting and SPA fallback.

## Correctness, security and operations

- **Version before API.** v6.4 introduced data routers; v7 merged Remix into React Router and added framework mode; v8 is non-breaking from v7 after future flags but raises baselines (Node 22.22+, React 19.2.7+, Vite 7+, ESM-only) and removes `react-router-dom`. Do not present a v8 API as available on v6.
- **Mode is not a folder.** Declarative mode has no loaders/actions; data mode has them without the Vite plugin; framework mode adds route modules, type generation, code splitting and configurable SSR/prerender.
- **Loaders are not authorization.** Parent loaders run in parallel with children and can be requested independently. Protect each loader/action or use middleware, and still authorize inside the handler.
- **Server is a trust boundary.** Do not pass secrets or internal objects through loader data. Return only what the client renders.
- **Hydration is correctness.** Server and first client render must match; browser-only values need a deliberate strategy.
- **Errors are part of the route model.** Every app needs a root error boundary; nested boundaries decide how much of the shell survives.
- **Unstable APIs are not defaults.** Features marked unstable in the installed major can change in a minor release; name the flag and the fallback.
- **One owner per URL state.** Do not keep filters in both the URL and a store.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Wrong mode assumed (`<BrowserRouter>` advice for a framework app) | Re-read the entry point and `routes.ts`; restate the mode before changing code. |
| Version fiction (v7 or v8 API quoted for a v6 app) | Check the lockfile and the matching docs; downgrade the recommendation or state the upgrade prerequisite. |
| Duplicate router packages (`react-router` and `react-router-dom` at different majors) | Deduplicate to one version; in v8 remove `react-router-dom` and import DOM APIs from `react-router/dom`. |
| Mixed route trees during adoption | Name which tree owns each URL; migrate one route at a time behind a catch-all. |
| Over-composition (family plus every child plus frontend, testing and deployment) | Return to the selection table and justify each skill by a concrete concern. |
| Unauthorized data exposed by a loader | Move the check into the loader/action or middleware, return a DTO, and test the direct data request. |
| Hydration mismatch after an SSR or prerender change | Compare server HTML with the hydrated tree; move browser-only work behind hydration or a client loader. |
| Blocked by unknown version, missing reproduction or production-only data | Report `blocked`, name the missing evidence and the smallest decision needed. |

## Verification and completion criteria

Run the project's own commands and report exact results:

```bash
pnpm exec tsc --noEmit        # or the project's typecheck
pnpm exec eslint .            # or the project's lint
pnpm test                     # unit/route tests
pnpm build                    # react-router build in framework mode
```

Add task-specific evidence: a route test for the changed path, a direct URL load and refresh, a hydration smoke check, an unauthorized data request, or an upgrade smoke test on the target major. Never claim a check you did not run.

Complete when the React and React Router versions and mode are recorded with evidence; the route model and touched boundaries are explicit; selected and rejected children are justified; loading, empty, error, unauthorized and success paths are covered where they exist; checks ran with reported results; and residual risk is listed.

## Related first-party skills

Load on demand; none is mandatory.

- `react-router-routing`, `react-router-rendering`, `react-router-migration` - children, selected with the table above.
- `react` and `react-*` - React mechanics behind the routing layer.
- `frontend` and `frontend-*` - framework-agnostic UI, navigation and accessibility.
- `nextjs` - the ready competing React meta-framework; `tanstack-start` (planned) - the other comparison.
- `typescript` - route type generation and typing.
- `testing` - test strategy and CI.
- `authentication-authorization` - the authorization boundary behind loaders and actions.
- `devops-deployment` - adapters, hosting and SPA fallback.

## External recommendations

None. No entry in the external recommendation catalog applies specifically to React Router; use the official React Router and React documentation, and this family's first-party guidance.

## Sources

- React Router documentation and changelog, `reactrouter.com`: modes, routing, rendering strategies, data APIs and releases. Living documentation; current major v8. Accessed 2026-12-08.
- React Router npm package, `registry.npmjs.org/react-router/latest`: version 8.5.3, Node engine >=22.22.0, peer React >=19.2.7, MIT. Checked 2026-12-08.
- React documentation and versions page, `react.dev`: latest documented major 19.3; npm latest 19.3.1. Accessed 2026-12-08.
- The project's installed `react-router`, `@react-router/*`, `react` and `react-dom` versions and lockfile are authoritative for what applies.

The dated register with versions and caveats is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Discovery](references/discovery.md) | Reading a project's packages, mode, route config and rendering setup before advising |
| [Modes and selection](references/modes-and-selection.md) | Choosing library vs framework mode, a child capability or a cross-domain skill |
| [Failure modes](references/failure-modes.md) | Diagnosing wrong-mode advice, duplicate packages, mixed trees, hydration and upgrade failures |
| [Sources](references/sources.md) | Checking the exact version, URL or date behind a claim |
