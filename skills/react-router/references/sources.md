# Sources

Checked 2026-12-08. Versions are what the source stated on that date; a project's lockfile always wins.

| Source | URL | Version or date | What it supports |
|---|---|---|---|
| React Router home | https://reactrouter.com/ | v8 current; "Get React Router 8.0"; Node 22.22+ (page says 22+), Vite 7+, React 19+, ESM-only; v7 to v8 upgrade described as non-breaking | Current major and baseline |
| React Router changelog | https://reactrouter.com/changelog.md | Latest entry v8.5.3, 2026-11-24 | Release line, removed `react-router-dom`, future-flag adoption |
| React Router releases (v6 branch) | https://github.com/remix-run/react-router/blob/v6/CHANGELOG.md | v6 line, linked from the changelog | Where v6 release notes live |
| Picking a Mode | https://reactrouter.com/start/modes | v8 docs | Declarative vs data vs framework; API availability |
| Routing (framework) | https://reactrouter.com/start/framework/routing | v8 docs | `routes.ts`, nesting, layouts, index, prefix, params, splats |
| Route Object (data) | https://reactrouter.com/start/data/route-object | v8 docs | `Component`, `loader`, `action`, `ErrorBoundary`, `lazy`, `handle`, `shouldRevalidate` |
| Route Module (framework) | https://reactrouter.com/start/framework/route-module | v8 docs | `loader`, `clientLoader`, `action`, `ErrorBoundary`, `HydrateFallback`, `headers`, `meta` |
| Rendering Strategies | https://reactrouter.com/start/framework/rendering | v8 docs | SSR default, SPA with `ssr:false`, prerender, API-only (unstable) |
| Data Loading (framework) | https://reactrouter.com/start/framework/data-loading | v8 docs | `loader`/`clientLoader`, `hydrate`, authorization caveat |
| Data Loading (data) | https://reactrouter.com/start/data/data-loading | v8 docs | Loaders and `useLoaderData` |
| Actions (data) | https://reactrouter.com/start/data/actions | v8 docs | `action`, `<Form>`, `useSubmit`, fetchers |
| Navigating (data) | https://reactrouter.com/start/data/navigating | v8 docs | Points to framework navigation |
| Pending UI (framework) | https://reactrouter.com/start/framework/pending-ui | v8 docs | `useNavigation`, `NavLink isPending`, fetcher state |
| Error Boundaries | https://reactrouter.com/how-to/error-boundary | v8 docs | Root boundary, `useRouteError`, nested boundaries, sanitization |
| redirect API | https://reactrouter.com/api/utils/redirect | v8 docs | Default 302; absolute URLs need input validation |
| Type Safety | https://reactrouter.com/explanation/type-safety | v8 docs | Generated `Route` types, `ComponentProps`, `typegen` |
| Route Module Type Safety | https://reactrouter.com/how-to/route-module-type-safety | v8 docs | `rootDirs`, `.react-router/types`, typecheck order |
| SPA | https://reactrouter.com/how-to/spa | v8 docs | Build-time root render, `HydrateFallback`, SPA fallback |
| Pre-Rendering | https://reactrouter.com/how-to/pre-rendering | v8 docs | `prerender` forms, `.html`/`.data` output, `ssr:false` combinations |
| Client Data | https://reactrouter.com/how-to/client-data | v8 docs | `clientLoader`, `clientLoader.hydrate`, `HydrateFallback` |
| Declarative routing | https://reactrouter.com/start/declarative/routing | v8 docs | `<Routes>`/`<Route>` model |
| Upgrading from v6 | https://reactrouter.com/docs/en/v7/upgrading/v6 | v7 docs | v7 future flags, `json`/`defer` deprecation, `react-router-dom` replacement |
| Updating from v7 | https://reactrouter.com/upgrading/v7 | v8 docs | v8 minimums, `v8_*` flags, `meta` `data` -> `loaderData`, removed `react-router-dom` |
| Framework adoption from component routes | https://reactrouter.com/upgrading/component-routes | v8 docs | Incremental Vite-plugin adoption from `<Routes>` |
| Framework adoption from RouterProvider | https://reactrouter.com/upgrading/router-provider | v8 docs | Incremental adoption from a data router |
| react-router npm metadata | https://registry.npmjs.org/react-router/latest | 8.5.3; Node >=22.22.0; peer React >=19.2.7; MIT | Installed baseline |
| React versions | https://react.dev/versions | Latest documented 19.3 | React pairing |
| React npm metadata | https://registry.npmjs.org/react/latest | 19.3.1 | Exact current patch |

## Caveats

- The docs site serves the current major (v8) by default. A v7 or v6 project must be read against its own version's docs, not the live page.
- Version numbers move. Re-check the registry or lockfile before quoting one.
- The project's installed packages, lockfile and configuration are authoritative over any table here.
