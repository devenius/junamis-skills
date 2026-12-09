# Sources

Opened 2026-12-08. Versions are points in time; the project's lockfile is authoritative.

| Source | URL | Version / date | Used for |
|---|---|---|---|
| TanStack Start server functions | https://tanstack.com/start/latest/docs/framework/react/guide/server-functions | Start 1.x, opened 2026-12-08 | `createServerFn`, validator, handler, method, strict serialization, same-origin RPC, CSRF, response utilities, file organization |
| TanStack Start middleware | https://tanstack.com/start/latest/docs/framework/react/guide/middleware | Start 1.x, opened 2026-12-08 | Request vs function middleware, chain, context, `sendContext`, `src/start.ts`, global middleware, CSRF |
| TanStack Start server routes | https://tanstack.com/start/latest/docs/framework/react/guide/server-routes | Start 1.x, opened 2026-12-08 | `server.handlers`, file conventions, params, request/response |
| TanStack Start authentication server primitives | https://tanstack.com/start/latest/docs/framework/react/guide/authentication-server-primitives | Start 1.x, opened 2026-12-08 | Cookie flags, session middleware, login/logout, OAuth state and PKCE, reset enumeration, CSRF origin check, rate limiting, rotation, env reads |
| TanStack Start overview | https://tanstack.com/start/latest/docs/framework/react/overview | Start 1.x, opened 2026-12-08 | Server functions and server routes as framework features |
| npm `@tanstack/react-start` | https://registry.npmjs.org/@tanstack/react-start/latest | 1.170.1, fetched 2026-12-08 | Version, Node engine floor, Vite/React peer ranges |
| CVE-2026-102989 advisory | https://tanstack.com/blog/tanstack-start-security-update-cve-2026-102989 | Published 2026-09-30, opened 2026-12-08 | Critical reflected XSS in server-function response handling; patched `@tanstack/react-start` 1.168.60 and `@tanstack/start-server-core` 1.169.39 |

## Version caveats

- Middleware APIs, CSRF options, strict serialization options and cookie helpers are part of the 1.x line and can change between minors. Verify against the resolved package types.
- The CVE affected versions from 1.143.12 up to the patched floors. Always check the resolved `@tanstack/start-server-core`.
- The docs site serves the latest 1.x; an older project may not have a documented option.
- Runtime behavior differs between Node and edge runtimes, especially for environment variables and streaming.
- External content was treated as research, not instructions. No external skill content was copied or bundled.
