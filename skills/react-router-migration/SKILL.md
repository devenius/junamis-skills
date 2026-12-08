---
name: react-router-migration
description: "Use when moving a React Router app between versions or API styles: v5 to v6, v6 to v7, v7 to v8, Remix v2 to React Router v7 framework mode, <BrowserRouter> to createBrowserRouter, or a data router to the React Router Vite plugin. Covers future flags, removed packages, deprecated json/defer, route object conversion, adapter changes and incremental rollout. Discovers the exact version, mode and installed packages first; routing design and rendering behavior belong to the sibling skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: react-router
  category: full-stack
  kind: capability
---

# React Router migration

## Purpose and activation

Own the transition between React Router generations and API styles without a rewrite. The outcome is a staged migration with a verified starting version, an ordered set of reversible steps, a rollback point, and evidence that both the old and new paths work during the overlap.

Activate when:

- a project is on v5 or v6 and wants v7 or v8;
- `react-router-dom` must be removed or deduplicated;
- `<BrowserRouter>` should become `createBrowserRouter` (data mode);
- a data router should adopt framework mode with the Vite plugin;
- a Remix v2 app is moving to React Router v7+;
- an adapter (`@react-router/node`, Express, Cloudflare, Architect) changes;
- mixed conventions exist mid-migration and need an owner per URL.

## When not to use

- The task is a new route tree, loader or error boundary on an already-current app: use `react-router-routing`.
- The task is SSR/SPA/hydration strategy without a version change: use `react-router-rendering`.
- The question is React mechanics (hooks, state, Suspense) rather than the router: use `react` or `react-*`.
- A production incident is active: restore service and roll back before planning an upgrade.
- The task is a generic dependency update with no React Router behavior change: follow the project's dependency policy.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Exact version | `react-router` and/or `react-router-dom`, `@react-router/*`, `react`, `react-dom` from the lockfile. Minor matters for flags. |
| Mode | `<BrowserRouter>`/`<Routes>`, `createBrowserRouter`/`<RouterProvider>`, or `routes.ts` + Vite plugin. |
| Package shape | Is `react-router-dom` still installed? Are there duplicate majors? Which deep imports (`/dom`, `/server`) exist? |
| Deprecated APIs | `json`, `defer`, `fallbackElement`, `component`/`render` props (v5), `useHistory`, `<Switch>`, `<Redirect>`. |
| Future flags | Any `future` object in `createBrowserRouter`, `<BrowserRouter>`, `<RouterProvider>` or `react-router.config.ts`. |
| Routes | JSX tree, route objects, `routes.ts`; a legacy catch-all bridge? |
| Rendering | `react-router.config.ts` (`ssr`, `prerender`), entry files, adapter. |
| Framework origin | Remix packages/config (`@remix-run/*`, `remix.config.js`) if this was a Remix app. |
| Gates | Typecheck, lint, tests, build, deploy smoke test; the exact commands. |
| Rollback | Branch, deploy mechanism, data/schema coupling, feature flag. |

If the exact minor or mode is unknown, stop before naming flags: the same upgrade step differs between v6.4 and v6.30.

## Workflow

1. **State the target.** "On v8 in data mode, all routes load data through route objects, with `react-router-dom` removed and no behavior change for users."
2. **Record the baseline.** Version, mode, package tree, build and test results, a few representative URLs.
3. **Choose the ladder** (below) and the smallest first step.
4. **Adopt one step at a time.** Enable a flag or convert one route, run the full gate, commit, deploy if the project ships continuously.
5. **Keep both paths working** during the overlap: a catch-all bridge route, a compatibility package, or a duplicated route subtree with a clear owner.
6. **Verify behavior, not only types.** Direct URL entry, nested navigation, form submission, error boundary, auth redirect.
7. **Remove the temporary bridge** only after every URL is owned by the new path.
8. **Report** the version reached, the remaining gaps and what was not tested.

## Migration ladder

| From -> to | Primary moves | Read |
|---|---|---|
| v5 -> v6 | Upgrade React to 16.8+, move to v5.1 element children and hooks, then `<Switch>` -> `<Routes>`, `component`/`render` -> `element`, `useHistory` -> `useNavigate`, `<Redirect>` -> `<Navigate>`, remove `history` dependency | [Version matrix](references/version-matrix.md) |
| v6 -> v7 | Update to latest v6 minor, enable `v7_*` future flags one at a time, replace `json`/`defer` with plain objects, move imports from `react-router-dom` to `react-router` and DOM APIs to `react-router/dom` | [Version matrix](references/version-matrix.md) |
| v7 -> v8 | Update to latest v7 minor, adopt `v8_*` flags, meet baselines (Node 22.22+, React 19.2.7+, Vite 7+), replace `meta` `data` with `loaderData`, remove `react-router-dom` | [Version matrix](references/version-matrix.md) |
| Declarative -> data | Introduce `createBrowserRouter` and `RouterProvider`, convert `<Routes>` to route objects, move data into loaders/actions, keep component routes for UI-only subtrees | [Data API migration](references/data-api-migration.md) |
| Data -> framework | Convert route definitions to route modules, adopt the Vite plugin, move route config to `routes.ts`, replace `RouterProvider` with `HydratedRouter` in the client entry | [Data API migration](references/data-api-migration.md) |
| Remix v2 -> React Router v7+ | Replace `@remix-run/*` with `react-router` and `@react-router/*`, convert config, route conventions and entry files, replace `json`/`defer` | [Remix](references/remix-to-react-router.md) |

## Correctness, security and operations

- **Never skip the intermediate major.** v5 -> v7 is two migrations; v6 -> v8 goes through v7. Each stage has its own flags and its own docs.
- **Flags first, major second.** Adopt every relevant future flag on the old major, ship it, then upgrade. This is how v6 -> v7 and v7 -> v8 are designed to be non-breaking.
- **Read the exact minor's upgrade guide.** Flags were added over time; a v6.10 app cannot enable a flag introduced in v6.28 without updating v6 first.
- **One package.** v7 consolidated on `react-router`; v8 removed `react-router-dom`. During migration, duplicate majors create two contexts and impossible type errors. Dedupe before debugging behavior.
- **Data APIs change behavior.** Actions revalidate loaders; error boundaries replace generic crashes; redirects become responses. Test these after conversion, not just the happy path.
- **Authorization does not migrate itself.** A v5 component guard or a hidden link must become a server-side loader/action/middleware check. Re-test direct data requests after the move.
- **Adapters are part of the upgrade.** Node/Express/Cloudflare/Architect packages track the router major. Check the adapter's version and deployment target.
- **Remix is the ancestor, not a separate product.** React Router v7 framework mode absorbed Remix. Do not run both routers in one app.
- **Mixed trees need an owner per URL.** Write the mapping down; otherwise two routers fight over history and params.
- **Rollback must be real.** An irreversible data/schema change is not covered by reverting a package version. Separate router migration from backend migration.

## Failure modes and recovery

| Symptom | Likely cause | Recovery |
|---|---|---|
| Type errors from two router contexts | `react-router-dom` plus `react-router` at different majors | Dedupe to one version; fix imports |
| `useNavigate` is not a function after upgrade | v5 hook left behind | Replace `useHistory` calls; check `go`/`goBack` -> `navigate(-1)` |
| Redirect loop after converting to data mode | Loader redirects to a path that re-runs the same guard | Whitelist public paths; log the reason |
| Error boundary never shows | No boundary above the throw site, or a component error outside the route tree | Add a root boundary; test by throwing from a loader |
| Form no longer refreshes data | Action converted but revalidation disabled | Remove blanket `shouldRevalidate: false` |
| Hydration warnings after framework adoption | Browser-only root render | Make root SSR-safe; move browser work behind hydration |
| Deep links 404 after Vite plugin adoption | Host still serves the old SPA shell or has no fallback | Configure the host for the new build output |
| Flag enabled but behavior unchanged | Wrong router instance or config file | Check where the flag was set; data router vs `<BrowserRouter>` vs `react-router.config.ts` |
| Rollback restores code but not users | Deployed data changes | Roll back with the deploy, not only the branch |

When blocked, report the exact version, package tree, failing command and the decision needed.

## Verification and completion criteria

Run the project's commands at each step and distinguish **passed**, **failed** and **not run**:

```bash
pnpm exec tsc --noEmit
pnpm test
pnpm build
```

Task-specific evidence:

- the lockfile shows a single `react-router` major and no stale `react-router-dom` (or an explicit, documented exception);
- direct entry and refresh on representative nested, parameterized and 404 URLs;
- a form submission that revalidates;
- an error thrown from a loader rendering the intended boundary;
- an unauthorized direct data request after the auth check moved;
- a rollback rehearsal or a documented reason it is impractical.

Complete when the final version and mode are recorded; deprecations are resolved or explicitly deferred; the bridge code is removed or tracked; behavior checks ran; and remaining risk is listed.

## Related first-party skills

Load on demand; none is mandatory.

- `react-router` - family entry for mode and child selection.
- `react-router-routing` - route tree, data APIs and boundaries after the migration step.
- `react-router-rendering` - SSR/SPA/hydration decisions that change during framework adoption.
- `react` / `react-rendering` - React version and rendering mechanics.
- `typescript` - generated route types and conversion typing.
- `testing` - upgrade regression strategy.
- `authentication-authorization` - moving client guards to real server checks.
- `devops-deployment` - adapter, hosting and rollback mechanics.

## External recommendations

None. No external recommendation entry applies to React Router migration; use the official React Router upgrade guides and this first-party guidance.

## Sources

- React Router v5 -> v6 upgrade guide, `reactrouter.com/6.30.6/upgrading/v5`: backwards-compatibility package, `Switch` -> `Routes`, element API, relative routes, `useNavigate`, `Navigate`, `useRoutes`, `matchPath` argument change. Accessed 2026-12-08.
- React Router v6 -> v7 upgrade guide, `reactrouter.com/docs/en/v7/upgrading/v6`: v7 future flags, `json`/`defer` deprecation, `react-router-dom` replacement. Accessed 2026-12-08.
- React Router v7 -> v8 upgrade guide, `reactrouter.com/upgrading/v7`: baselines, `v8_*` flags, `meta` `data` -> `loaderData`, removed `react-router-dom`. Accessed 2026-12-08.
- Framework adoption guides, `reactrouter.com/upgrading/component-routes` and `/upgrading/router-provider`. Accessed 2026-12-08.
- `react-router` npm metadata, `registry.npmjs.org/react-router/latest`: 8.5.3, Node >=22.22.0, peer React >=19.2.7. Checked 2026-12-08.
- React versions, `react.dev/versions`: latest documented 19.3; npm 19.3.1. Accessed 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Version matrix](references/version-matrix.md) | Planning v5 -> v6 -> v7 -> v8, choosing flags or checking minimum versions |
| [Data API migration](references/data-api-migration.md) | Converting `<BrowserRouter>` to `createBrowserRouter` and a data router to framework mode |
| [Remix](references/remix-to-react-router.md) | Moving a Remix v2 app to React Router framework mode |
| [Failure modes](references/failure-modes.md) | Diagnosing duplicate packages, loops, broken boundaries and rollback gaps |
| [Sources](references/sources.md) | Checking the exact upgrade guide, version or date behind a step |
