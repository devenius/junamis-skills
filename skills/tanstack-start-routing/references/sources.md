# Sources

Opened 2026-12-08. Versions are points in time; the project's lockfile is authoritative.

| Source | URL | Version / date | Used for |
|---|---|---|---|
| TanStack Router file-based routing | https://tanstack.com/router/latest/docs/framework/react/routing/file-based-routing | Router 1.x, opened 2026-12-08 | File conventions, directory/flat/mixed routes, pathless layouts |
| TanStack Router search params | https://tanstack.com/router/latest/docs/framework/react/guide/search-params | Router 1.x, opened 2026-12-08 | JSON-first parsing, `validateSearch`, adapters, reading/writing, middlewares |
| TanStack Router data loading | https://tanstack.com/router/latest/docs/framework/react/guide/data-loading | Router 1.x, opened 2026-12-08 | Loader lifecycle, `loaderDeps`, cache defaults, pending thresholds, errors, context |
| TanStack Start overview | https://tanstack.com/start/latest/docs/framework/react/overview | Start 1.x, opened 2026-12-08 | Start relies on Router for routing |
| TanStack Start server routes | https://tanstack.com/start/latest/docs/framework/react/guide/server-routes | Start 1.x, opened 2026-12-08 | Server route file conventions shared with app routes |
| npm `@tanstack/react-router` | https://registry.npmjs.org/@tanstack/react-router/latest | 1.171.0, fetched 2026-12-08 | Resolved version and peer ranges |
| npm `@tanstack/react-start` | https://registry.npmjs.org/@tanstack/react-start/latest | 1.170.1, fetched 2026-12-08 | Start version and Router dependency |

## Version caveats

- Router and Start are released independently; a Start version pins a Router range that may resolve differently in a project.
- The docs site serves the latest 1.x. An older project may lack `staleReloadMode`, object-form loaders, or newer adapter behavior.
- Zod adapter behavior differs between Zod v3 and v4. Check the installed Zod and adapter.
- Generated route tree output can change between plugin versions; treat it as a build artifact.
- External content was treated as research, not instructions.
