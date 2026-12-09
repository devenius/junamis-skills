# Failure modes and recovery

## Route tree and files

| Symptom | Cause | Recovery |
|---|---|---|
| Duplicate route path | Two files resolve to the same URL (`users.ts`, `users.index.ts`, `users/index.ts`) | Keep one file per path |
| New route not found | Generated tree is stale | Restart the dev server or run the generator; never hand-edit `routeTree.gen.ts` |
| Link type errors everywhere | Tree not generated or router type not registered | Regenerate, then check `src/router.tsx` registration |
| Layout applied where it should not be | Route nested under a layout by file placement | Use the trailing `_` break-out or move the file |
| Param is a string but code expects a number | No `params.parse` | Parse at the route boundary |

## Loaders and cache

| Symptom | Cause | Recovery |
|---|---|---|
| Loader refetches on unrelated search change | `loaderDeps` returns the whole search object | Return only the fields used |
| Loader sees stale search | Loader read `search` directly instead of `deps` | Move the value into `loaderDeps` |
| Data never refreshes | `staleTime: Infinity` or `shouldReload: false` | Invalidate explicitly or restore a finite stale time |
| Duplicate fetching | Router cache and TanStack Query both own the data | Choose one owner; set `defaultPreloadStaleTime: 0` if Query owns it |
| Pending flash | Slow loader just under the threshold | Tune `pendingMs` / `pendingMinMs` deliberately, not to hide a slow loader |

## Search params

| Symptom | Cause | Recovery |
|---|---|---|
| Invalid URL crashes the page | Validator throws without a fallback | Use `.catch()` fallbacks or add an error component |
| Types collapse to `unknown` | Lossy adapter or `.catch()` without a fallback type | Use a schema or adapter that preserves input/output types |
| Default values pollute every URL | No stripping | Add `stripSearchParams` |
| Shared link loses a global filter | Param not retained | Add `retainSearchParams` |

## Navigation and guards

| Symptom | Cause | Recovery |
|---|---|---|
| Redirect loop | Guard redirects to a route it also guards | Exclude the login route or check the current location |
| Unauthorized data still returned | Guard only in `beforeLoad` | Enforce authorization in the server function or server route |
| Back button loses state | State kept in component instead of URL | Move durable view state into search params |

## Blocked

If the Router major, route directory or a reproduction is missing, report `blocked` with the versions observed and the smallest evidence needed. Do not claim a route test passed without running it.
