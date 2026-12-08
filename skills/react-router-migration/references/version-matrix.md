# Version matrix

The ladder is v5 -> v6 -> v7 -> v8. Each arrow is a separate migration with its own guide. Do not skip a major.

## Minimums

| Major | Node | React / React DOM | Vite (framework) | Notes |
|---|---|---|---|---|
| v6 | Project-dependent | 16.8+ for hooks | n/a (no Vite plugin) | v6.4 added data routers |
| v7 | 20 | 18 | Vite 5/6 era | Merged Remix; framework mode introduced |
| v8 | 22.22+ | 19.2.7+ | 7+ (8 supported in v7.14+) | ESM-only; removed `react-router-dom` |

Always confirm the exact minor's docs. A v6.4 app and a v6.30 app do not have the same flags.

## v5 -> v6

Verified against the v6 upgrade guide (`reactrouter.com/6.30.6/upgrading/v5`).

Preparation:

1. Upgrade React to 16.8+ (hooks).
2. Upgrade to React Router 5.1 and adopt `<Route children>` instead of `component`/`render`, hooks instead of `withRouter`, and remove floating `<Route>` elements.
3. Remove `<Redirect>` directly inside `<Switch>`.
4. Refactor custom `<Route>`-like components inside `<Switch>`.
5. Ship and test before the v6 step.

v6 conversion:

| v5 | v6 |
|---|---|
| `<Switch>` | `<Routes>` |
| `<Route component={X} />` | `<Route element={<X />} />` |
| `<Route render={...} />` | `element` plus hooks (`useParams`, `useLocation`) |
| `useHistory()` | `useNavigate()` |
| `history.push` / `replace` | `navigate(to)` / `navigate(to, { replace: true })` |
| `history.go/goBack/goForward` | `navigate(n)` |
| `<Redirect>` | `<Navigate>` (default is push; add `replace`) |
| `useRouteMatch()` | `useMatch(pattern)` |
| `<NavLink exact>` | `<NavLink end>` |
| `activeClassName`/`activeStyle` | function `className`/`style` with `isActive` |
| `matchPath(url, options)` | `matchPath(patternObject, url)` |
| `withRouter` | hooks |
| `<Prompt>` | `useBlocker` / `unstable_usePrompt` in later v6 |

Also: relative paths and links are the default; `<Route exact>` is gone; a trailing `*` matches descendants in a separate `<Routes>`; the `history` dependency is removed; `StaticRouter` moves to `react-router-dom/server` in v6.

For large apps, the official backwards-compatibility package allows running v5 and v6 side by side and migrating one route or hook at a time.

## v6 -> v7

Verified against `reactrouter.com/docs/en/v7/upgrading/v6`.

1. Update to the latest v6 minor.
2. Enable each `v7_*` future flag on every router instance, one at a time, and ship:
   - `v7_relativeSplatPath`
   - `v7_startTransition`
   - `v7_fetcherPersist`
   - `v7_normalizeFormMethod`
   - `v7_partialHydration`
   - `v7_skipActionErrorRevalidation`
3. Replace deprecated `json()`/`defer()` with plain objects (`Response.json()` only when a real Response is needed).
4. Install v7 and remove `react-router-dom`:
   - `import { X } from "react-router-dom"` -> `import { X } from "react-router"`
   - `RouterProvider`/`HydratedRouter` -> `react-router/dom`
5. Optionally adopt framework mode with `@react-router/dev` and the Vite plugin.

Patch-level notes:

- `v7_partialHydration` replaces `fallbackElement` with `HydrateFallback`/`hydrateFallbackElement`.
- `v7_relativeSplatPath` changes relative links under multi-segment splats; split `dashboard/*` into `dashboard` + `*` if you do not want to adjust every link.
- `v7_skipActionErrorRevalidation` stops revalidation after a 4xx/5xx action response unless `shouldRevalidate` opts in.
- `v7_startTransition` wraps state updates in `React.startTransition`; `React.lazy` inside a component is incompatible.

## v7 -> v8

Verified against `reactrouter.com/upgrading/v7` and the v8 changelog.

1. Meet the baselines: Node 22.22+, React/React DOM 19.2.7+, Vite 7+ for framework mode.
2. Update to the latest v7 minor.
3. Enable the `v8_*` flags, one at a time:
   - `v8_middleware` - middleware and context in data/framework mode; update `getLoadContext` usage.
   - `v8_splitRouteModules` - split client route exports (framework; opt in with `true` or `"enforce"`).
   - `v8_viteEnvironmentApi` - Vite Environment API (requires Vite 6+; v8 requires Vite 7+).
   - `v8_passThroughRequests` - raw request URLs; use the new `url` argument for normalized paths.
   - `v8_trailingSlashAwareDataRequests` - `_.data` format for trailing-slash paths.
4. Apply non-flagged changes:
   - replace `meta`/`matches` `data` with `loaderData`;
   - remove `react-router-dom` (DOM APIs from `react-router/dom`);
   - replace the Cloudflare dev proxy with `@cloudflare/vite-plugin`;
   - update Architect `useRequestContextDomainName` behavior.
5. Install v8 and remove the `future.v8_*` flags; move `splitRouteModules` to a top-level config option if set.

## Adapter package names

| Concern | v6 | v7/v8 |
|---|---|---|
| Core | `react-router-dom` (re-export) | `react-router` |
| DOM-specific | `react-router-dom` | `react-router/dom` |
| Framework dev | n/a | `@react-router/dev` |
| Node runtime | n/a | `@react-router/node` |
| Express | n/a | `@react-router/express` |
| Cloudflare | n/a | `@react-router/cloudflare` |
| Architect | n/a | `@react-router/architect` |
| Serve | n/a | `@react-router/serve` |

## Stop conditions

- The exact minor is unknown.
- The app mixes two router majors.
- The upgrade depends on a Node, React or Vite version the environment cannot run.
- Data or schema changes are coupled to the router change.

Report the stop, the evidence and the smallest decision needed.
