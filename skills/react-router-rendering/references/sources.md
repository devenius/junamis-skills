# Sources

Checked 2026-12-08. The installed packages and lockfile are authoritative over this table.

| Source | URL | Version or date | Claim supported |
|---|---|---|---|
| Rendering Strategies | https://reactrouter.com/start/framework/rendering | v8 docs | SSR default, SPA via `ssr:false`, prerender, API-only unstable |
| SPA | https://reactrouter.com/how-to/spa | v8 docs | Build-time root render, `HydrateFallback`, root loader, no actions/headers, host fallback |
| Pre-Rendering | https://reactrouter.com/how-to/pre-rendering | v8 docs | `prerender` forms, `.html`/`.data`, `ssr:false` combinations, invalid exports |
| Client Data | https://reactrouter.com/how-to/client-data | v8 docs | `clientLoader`, `clientLoader.hydrate`, `HydrateFallback`, SSR of client-data routes |
| Data Loading (framework) | https://reactrouter.com/start/framework/data-loading | v8 docs | Server vs client loaders, streaming pointer, authorization caveat |
| Route Module | https://reactrouter.com/start/framework/route-module | v8 docs | `HydrateFallback`, `clientLoader`, `ErrorBoundary`, `headers` |
| Pending UI | https://reactrouter.com/start/framework/pending-ui | v8 docs | `useNavigation`, `NavLink isPending`, fetchers, optimistic UI |
| Error Boundaries | https://reactrouter.com/how-to/error-boundary | v8 docs | Boundary selection and production sanitization |
| Changelog | https://reactrouter.com/changelog.md | v8.5.3 (2026-11-24) | Release line; v8.2.0 Web Streams default server entry; v8.5.0 view-transition deprecation |
| Home / upgrade overview | https://reactrouter.com/ | v8 current | Node 22.22+ (page says 22+), Vite 7+, React 19+, ESM-only, non-breaking from v7 |
| Updating from v7 | https://reactrouter.com/upgrading/v7 | v8 docs | Minimum versions, `v8_*` flags, `meta` `data` -> `loaderData`, removed `react-router-dom` |
| Upgrading from v6 | https://reactrouter.com/docs/en/v7/upgrading/v6 | v7 docs | `v7_partialHydration`, `HydrateFallback` replacing `fallbackElement` |
| react-router npm metadata | https://registry.npmjs.org/react-router/latest | 8.5.3; Node >=22.22.0; React >=19.2.7; MIT | Current baseline |
| React versions | https://react.dev/versions | Latest documented 19.3 | React pairing |
| React npm metadata | https://registry.npmjs.org/react/latest | 19.3.1 | Exact patch |

## Caveats

- Live docs describe v8; v7/v6 projects need their own docs.
- SPA and prerender output paths (`index.html` vs `__spa-fallback.html`) depend on whether `/` is prerendered. Read the build output rather than assuming.
- Streaming behavior also depends on the adapter and hosting platform, which are not documented by version number here.
- API-only mode is explicitly unstable and may change in a minor or patch release.
- View transition APIs are deprecated in v8 in favor of React's `<ViewTransition>` (React 19.3+), but remain for v8.
