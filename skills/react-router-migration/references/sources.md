# Sources

Checked 2026-12-08. Upgrade steps are version-specific; confirm the exact minor against its own guide.

| Source | URL | Version or date | Claim supported |
|---|---|---|---|
| v5 -> v6 upgrade guide | https://reactrouter.com/6.30.6/upgrading/v5 | v6.30.6 docs | Compatibility package, `Switch` -> `Routes`, element API, relative links, `useNavigate`, `Navigate`, `useRoutes`, `matchPath` |
| v6 -> v7 upgrade guide | https://reactrouter.com/docs/en/v7/upgrading/v6 | v7 docs | `v7_*` flags, `json`/`defer` deprecation, `react-router-dom` replacement |
| v7 -> v8 upgrade guide | https://reactrouter.com/upgrading/v7 | v8 docs | v8 minimums, `v8_*` flags, `meta` `data` -> `loaderData`, removed `react-router-dom` |
| Framework adoption from component routes | https://reactrouter.com/upgrading/component-routes | v8 docs | Catch-all bridge, incremental route modules, `root.tsx`, `entry.client.tsx` |
| Framework adoption from RouterProvider | https://reactrouter.com/upgrading/router-provider | v8 docs | Route-module conversion, `convert()` helper, `routes.ts` conversion |
| Remix v2 upgrade guide | https://reactrouter.com/upgrading/remix | v7 docs | Package map, scripts, `routes.ts`, config, entry components, `AppLoadContext` |
| Routing (framework) | https://reactrouter.com/start/framework/routing | v8 docs | `routes.ts` helpers and nesting |
| Route Module | https://reactrouter.com/start/framework/route-module | v8 docs | Named exports and `HydrateFallback` |
| Changelog | https://reactrouter.com/changelog.md | v8.5.3, 2026-11-24 | v8 future-flag adoption and removals |
| Home | https://reactrouter.com/ | v8 current | Baselines and non-breaking v7 -> v8 statement |
| react-router npm metadata | https://registry.npmjs.org/react-router/latest | 8.5.3; Node >=22.22.0; React >=19.2.7; MIT | Current package baseline |
| React versions | https://react.dev/versions | Latest documented 19.3 | React pairing |
| React npm metadata | https://registry.npmjs.org/react/latest | 19.3.1 | Exact patch |

## Caveats

- The v5 -> v6 guide is hosted under the v6 docs path and describes the v6 API generation, not v7 or v8.
- v7 and v8 guides describe the latest minor of their source major. Update within the major before following them.
- Codemods are third-party tools; their output must be reviewed. This skill does not endorse or run one.
- Minimums differ by major and, for Vite, by feature. The v8 package metadata is authoritative for the current release.
- React Router v8 removed `react-router-dom`; any guide that still imports it is pre-v8.
