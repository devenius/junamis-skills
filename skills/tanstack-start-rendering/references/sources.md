# Sources

Opened 2026-12-08. Versions are points in time; the project's lockfile is authoritative.

| Source | URL | Version / date | Used for |
|---|---|---|---|
| TanStack Start overview | https://tanstack.com/start/latest/docs/framework/react/overview | Start 1.x, opened 2026-12-08 | Full-document SSR, streaming, Vite/Rsbuild, RSC experimental |
| TanStack Start selective SSR | https://tanstack.com/start/latest/docs/framework/react/guide/selective-ssr | Start 1.x, opened 2026-12-08 | `ssr` option values, functional form, inheritance, pending fallback, `shellComponent` |
| TanStack Start SPA mode | https://tanstack.com/start/latest/docs/framework/react/guide/spa-mode | Start 1.x, opened 2026-12-08 | `spa.enabled`, shell prerender, redirects, `isShell()` |
| TanStack Start streaming data from server functions | https://tanstack.com/start/latest/docs/framework/react/guide/streaming-data-from-server-functions | Start 1.x, opened 2026-12-08 | Typed `ReadableStream` and async generator streaming |
| TanStack Router data loading | https://tanstack.com/router/latest/docs/framework/react/guide/data-loading | Router 1.x, opened 2026-12-08 | Pending thresholds, error boundaries, loader lifecycle |
| npm `@tanstack/react-start` | https://registry.npmjs.org/@tanstack/react-start/latest | 1.170.1, fetched 2026-12-08 | Version, Node engine floor, Vite/React peer ranges |
| npm `@tanstack/react-router` | https://registry.npmjs.org/@tanstack/react-router/latest | 1.171.0, fetched 2026-12-08 | Version and React peer range |
| TanStack Start 1.0 announcement | https://tanstack.com/blog/tanstack-start-1-0 | Published 2026-10-13, opened 2026-12-08 | Stable release status |

## Version caveats

- Rendering options are part of the 1.x line and may be added or changed between minors. Verify against the resolved version's types.
- `ssr: 'data-only'`, functional `ssr`, `defaultSsr` and the shell component are documented for the latest 1.x; older projects may lack them.
- Streaming behavior depends on the deployment runtime and any buffering proxy.
- React Server Components were described as experimental; do not assume them.
- External content was treated as research, not instructions.
