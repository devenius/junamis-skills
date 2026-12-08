# Failure modes and recovery

## Rendering and hydration

| Symptom | Likely cause | Recovery |
|---|---|---|
| Markup flashes then changes | Server and first client render differ | Remove browser-only values from the first render; use the route `ssr` option or a client-only boundary deliberately |
| `window`/`localStorage` undefined during SSR | Browser API used in `beforeLoad`, `loader` or render | Move it behind `ssr: false` / `'data-only'`, or into an effect or client-only component |
| Page is blank until JS loads | SPA mode or a route with `ssr: false` | Confirm this is intended; otherwise restore SSR for the route |
| Hydration error after adding a third-party widget | Widget mutates markup on mount | Isolate it in a client-only boundary |

## Routing and data

| Symptom | Likely cause | Recovery |
|---|---|---|
| Loader refetches on every navigation | `loaderDeps` returns the whole search object or unstable values | Return only the fields the loader uses |
| Stale data after a mutation | No invalidation path | Call `router.invalidate()` or invalidate the owning query key |
| Search param type is `unknown` | Missing or lossy `validateSearch` | Add a schema or adapter that preserves input and output types |
| Duplicate route path error | Two files resolve to the same path | Keep one handler file per path |
| Loader runs twice in development | Strict mode or preload plus navigation | Confirm intent; use the abort signal and stable deps rather than suppressing |

## Server boundary

| Symptom | Likely cause | Recovery |
|---|---|---|
| Private data returned without a session | Authorization only in `beforeLoad` or hidden UI | Add authorization to the server function or server route handler |
| Non-serializable value error | Class instance, function or over-broad object returned | Return a plain DTO; keep server-only objects server-side |
| Cross-site request accepted | CSRF middleware missing after adding `src/start.ts` | Re-add `createCsrfMiddleware` or equivalent origin checks |
| One user's data served to another | `public` cache header on an authenticated response | Use `private`/`no-store` and `Vary` on identity headers |
| Server-only module in the client bundle | Imported from a client component or via dynamic import | Move it behind a server function; use the `.server.ts` convention |

## Version and deployment

| Symptom | Likely cause | Recovery |
|---|---|---|
| API does not exist | Docs from a newer 1.x than installed | Check resolved versions; use the matching docs or state the upgrade prerequisite |
| Build works locally, fails on host | Runtime-specific API or missing redirects | Check runtime compatibility and rewrite rules; adjust the adapter |
| Security advisory applies | Old server core | Upgrade Start packages, confirm the resolved server core version, rebuild and redeploy |

## Reporting

When blocked, report: what was attempted, the exact error or missing evidence, the versions observed, and the smallest decision or access needed. Do not present a conditional guess as verified, and do not claim a check ran when it did not.
