# Sources

Checked 2026-12-08. The project's lockfile is authoritative over any version here.

| Source | URL | Version or date | Claim supported |
|---|---|---|---|
| Routing (framework) | https://reactrouter.com/start/framework/routing | v8 docs | `routes.ts`, `route`/`index`/`layout`/`prefix`, nesting, `Outlet`, params, optional segments, splats |
| Route Object (data) | https://reactrouter.com/start/data/route-object | v8 docs | Route object fields, `loader`, `action`, `ErrorBoundary`, `lazy`, `handle`, `shouldRevalidate` |
| Route Module (framework) | https://reactrouter.com/start/framework/route-module | v8 docs | Named exports, `clientLoader.hydrate`, `ErrorBoundary`, `HydrateFallback`, `headers` |
| Data Loading (data) | https://reactrouter.com/start/data/data-loading | v8 docs | `loader` and `useLoaderData` |
| Data Loading (framework) | https://reactrouter.com/start/framework/data-loading | v8 docs | Server/client loaders, parallel execution and the authorization caveat |
| Actions (data) | https://reactrouter.com/start/data/actions | v8 docs | `action`, `<Form>`, `useSubmit`, fetchers, `useActionData` |
| Error Boundaries | https://reactrouter.com/how-to/error-boundary | v8 docs | Closest boundary, `useRouteError`, nested boundary table, production sanitization |
| redirect | https://reactrouter.com/api/utils/redirect | v8 docs | Default 302, absolute URLs and the input-validation warning |
| Type Safety | https://reactrouter.com/explanation/type-safety | v8 docs | Generated `Route` types, `ComponentProps`, `typegen` |
| Route Module Type Safety | https://reactrouter.com/how-to/route-module-type-safety | v8 docs | `.react-router/types`, `rootDirs`, typecheck ordering |
| Declarative Routing | https://reactrouter.com/start/declarative/routing | v8 docs | `<Routes>`/`<Route>`, layout and index routes |
| Upgrading from v6 | https://reactrouter.com/docs/en/v7/upgrading/v6 | v7 docs | `v7_relativeSplatPath` and other v7 flags |
| react-router npm metadata | https://registry.npmjs.org/react-router/latest | 8.5.3; Node >=22.22.0; React >=19.2.7; MIT | Current package baseline |
| React versions | https://react.dev/versions | Latest documented 19.3 | React pairing |

## Caveats

- The live docs describe v8. v7 and v6 projects must be checked against their own version's docs.
- `redirect()` behavior is version-sensitive; the "does not mutate the passed init" fix is visible in the v8 changelog (v8.5.2).
- Unstable APIs named in the docs can change in a minor release; do not present them as stable.
- Route type generation only works in framework mode with the Vite plugin.
