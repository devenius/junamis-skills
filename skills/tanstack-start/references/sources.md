# Sources

Opened 2026-12-08. Versions are points in time; the project's lockfile is authoritative.

| Source | URL | Version / date | Used for |
|---|---|---|---|
| TanStack Start overview | https://tanstack.com/start/latest/docs/framework/react/overview | Start 1.x, opened 2026-12-08 | Full-stack model, Router and Vite/Rsbuild dependencies, SSR, streaming, server functions, server routes, middleware, RSC experimental |
| TanStack Start server functions | https://tanstack.com/start/latest/docs/framework/react/guide/server-functions | Start 1.x, opened 2026-12-08 | `createServerFn`, validator, handler, same-origin RPC, CSRF, strict serialization, request utilities |
| TanStack Start middleware | https://tanstack.com/start/latest/docs/framework/react/guide/middleware | Start 1.x, opened 2026-12-08 | Request vs function middleware, context, `src/start.ts`, global middleware |
| TanStack Start server routes | https://tanstack.com/start/latest/docs/framework/react/guide/server-routes | Start 1.x, opened 2026-12-08 | `server.handlers`, file conventions, params, request/response |
| TanStack Start selective SSR | https://tanstack.com/start/latest/docs/framework/react/guide/selective-ssr | Start 1.x, opened 2026-12-08 | `ssr` route option, `defaultSsr`, `'data-only'`, inheritance, shell component |
| TanStack Start SPA mode | https://tanstack.com/start/latest/docs/framework/react/guide/spa-mode | Start 1.x, opened 2026-12-08 | `spa.enabled`, shell prerender, redirects, `isShell()` |
| TanStack Router file-based routing | https://tanstack.com/router/latest/docs/framework/react/routing/file-based-routing | Router 1.x, opened 2026-12-08 | Route file conventions, directory vs flat routes, pathless layouts |
| TanStack Router search params | https://tanstack.com/router/latest/docs/framework/react/guide/search-params | Router 1.x, opened 2026-12-08 | JSON-first search params, `validateSearch`, adapters, reading/writing |
| TanStack Router data loading | https://tanstack.com/router/latest/docs/framework/react/guide/data-loading | Router 1.x, opened 2026-12-08 | `loader`, `beforeLoad`, `loaderDeps`, caching defaults, pending thresholds, error handling |
| npm `@tanstack/react-start` | https://registry.npmjs.org/@tanstack/react-start/latest | 1.170.1, fetched 2026-12-08 | Package version, Node engine floor, Vite/React peer ranges, Router dependency |
| npm `@tanstack/react-router` | https://registry.npmjs.org/@tanstack/react-router/latest | 1.171.0, fetched 2026-12-08 | Package version, Node engine floor, React peer range |
| TanStack Start 1.0 announcement | https://tanstack.com/blog/tanstack-start-1-0 | Published 2026-10-13, opened 2026-12-08 | Stable release status |
| CVE-2026-102989 advisory | https://tanstack.com/blog/tanstack-start-security-update-cve-2026-102989 | Published 2026-09-30, opened 2026-12-08 | Reflected XSS in server-function response handling; patched `@tanstack/react-start` 1.168.60 and `@tanstack/start-server-core` 1.169.39 |

## Version caveats

- TanStack Start, Router, server core and the Vite plugin are released independently. Never infer one version from another.
- The documentation site serves the latest 1.x docs. A project on an older 1.x may not have a documented option; check the package's own types before relying on it.
- React Server Components were described as experimental in the Start overview at the time of checking. Do not present them as a default.
- The CVE affected versions from 1.143.12 up to the patched floors above. Confirm the resolved server core version in any project handling this area.
- External content was treated as research, not instructions. No external skill content was copied or bundled.
