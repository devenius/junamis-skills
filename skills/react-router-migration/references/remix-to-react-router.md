# Remix v2 to React Router

React Router v7 is the next major version of Remix after v2. The move is mostly dependency and import changes when all Remix v2 future flags are enabled first.

## Order

1. **Adopt every Remix v2 future flag** and ship.
2. **Update dependencies and imports.**
3. **Update scripts.**
4. **Add `routes.ts`.**
5. **Add `react-router.config.ts`.**
6. **Swap the Vite plugin.**
7. **Enable type safety.**
8. **Rename entry components.**
9. **Register `AppLoadContext` types.**
10. **Verify, then upgrade v7 -> v8 separately.**

## Package mapping

| Remix v2 | React Router v7+ |
|---|---|
| `@remix-run/react` | `react-router` |
| `@remix-run/server-runtime` | `react-router` |
| `@remix-run/testing` | `react-router` |
| `@remix-run/dev` | `@react-router/dev` |
| `@remix-run/node` | `@react-router/node` (runtime-specific APIs only) |
| `@remix-run/express` | `@react-router/express` |
| `@remix-run/cloudflare` | `@react-router/cloudflare` |
| `@remix-run/architect` | `@react-router/architect` |
| `@remix-run/serve` | `@react-router/serve` |
| `@remix-run/fs-routes` | `@react-router/fs-routes` |
| `@remix-run/route-config` | `@react-router/dev` |
| `@remix-run/routes-option-adapter` | `@react-router/remix-routes-option-adapter` |

Shared APIs such as `redirect`, `json` (later deprecated) and `useLoaderData` now come from `react-router`, not the runtime package. Import from `@react-router/node` only for runtime-specific APIs such as `createFileSessionStorage`.

A community codemod exists (`npx codemod remix/2/react-router/upgrade`). Commit before running it; review its diff rather than trusting it.

## Scripts

| Script | Remix v2 | React Router v7+ |
|---|---|---|
| `dev` | `remix vite:dev` | `react-router dev` |
| `build` | `remix vite:build` | `react-router build` |
| `start` | `remix-serve build/server/index.js` | `react-router-serve build/server/index.js` |
| `typecheck` | `tsc` | `react-router typegen && tsc` |

## Config

Move the `remix()` plugin options into `react-router.config.ts`, and replace the plugin with `reactRouter()`:

```ts
// react-router.config.ts
import type { Config } from "@react-router/dev/config";
export default { ssr: true } satisfies Config;
```

```ts
// vite.config.ts
import { reactRouter } from "@react-router/dev/vite";
export default defineConfig({ plugins: [reactRouter(), tsconfigPaths()] });
```

Remove the v3 future flags after the move.

## Routes

- **Flat routes:** `export default flatRoutes() satisfies RouteConfig` from `@react-router/fs-routes`.
- **Nested v1 convention:** `remixRoutesOptionAdapter(createRoutesFromFolders)` with `@remix-run/v1-route-convention`.
- **Config routes:** `remixRoutesOptionAdapter((defineRoutes) => ...)`, and remove the old `routes` option from the Vite config.

## Entry files

```tsx
// entry.server.tsx
- import { RemixServer } from "@remix-run/react";
+ import { ServerRouter } from "react-router";
- <RemixServer context={remixContext} url={request.url} />
+ <ServerRouter context={remixContext} url={request.url} />
```

```tsx
// entry.client.tsx
- import { RemixBrowser } from "@remix-run/react";
+ import { HydratedRouter } from "react-router/dom";
  hydrateRoot(document, <StrictMode><HydratedRouter /></StrictMode>);
```

## Type safety

- Add `.react-router/` to `.gitignore`.
- Include `.react-router/types/**/*` in `tsconfig`.
- Set `rootDirs: [".", "./.react-router/types"]`.
- Replace `@remix-run/node` in `types` with `@react-router/node`.
- Run `react-router typegen && tsc`.

For a custom server, `AppLoadContext` can be registered by module augmentation. Migrate loaders to `Route.LoaderArgs` and actions to `Route.ActionArgs` afterward.

## What not to do

- Do not run Remix and React Router routers in the same app.
- Do not skip the Remix v2 future flags; they are what makes the move mechanical.
- Do not jump from Remix v2 directly to v8 without the v7 baseline and its v8 flags.
- Do not assume the codemod covered custom servers, adapters or session storage; review them manually.
- Do not carry `json()`/`defer()` forward; they are deprecated in v7.

## Verification

- `react-router dev` boots and the route tree matches.
- Direct URL entry, nested routes, forms and error boundaries behave as before.
- Session/cookie storage and auth redirects still work on the real adapter.
- Typecheck runs generation before `tsc`.
- The build produces the expected server and client output.
- Roll back is a package/config revert plus redeploy, with no data change.
