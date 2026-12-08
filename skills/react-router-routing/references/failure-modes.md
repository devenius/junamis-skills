# Failure modes

## Param and matching failures

| Symptom | Check | Cause | Recovery |
|---|---|---|---|
| Detail page shows the previous record | Log `useParams` and the loader result on navigation | Component read a param once, or loader data was cached under the wrong key | Read params in the loader; derive UI from loader data; add a test that navigates between two ids |
| `params.id` is undefined | `useMatches()` output | Link and route path disagree, or a pathless route was expected to add a segment | Align the path or fix the link; layout routes add no segment |
| Splat-relative link goes to the wrong place | Installed major and `v7_relativeSplatPath` flag | v6 vs v7 relative-splat semantics | Split `dashboard/*` into `dashboard` + `*`, adjust `..`, or enable the flag and follow the upgrade guide |
| Optional segment never matches | Path syntax | Wrong placement of `?` | `:lang?/categories`, not `:lang/categories?` |

## Data failures

| Symptom | Check | Cause | Recovery |
|---|---|---|---|
| Loader runs twice | Network log and server log | Loader and component both fetch, or StrictMode dev behavior | Choose one owner; dev double-invocation is expected, duplicate fetches are not |
| Action result invisible | `useActionData()` / `fetcher.data` | Read from the wrong route or fetcher | Match the hook to the route that owns the action |
| List stale after submit | Loader revalidation | Blanket `shouldRevalidate: false` | Fall back to `defaultShouldRevalidate` or revalidate explicitly |
| Loader data leaks fields | Response payload in devtools | Returned the whole record | Return a DTO; test the payload |
| Unauthorized user sees data | Direct `.data` request | Only the parent loader checked auth | Authorize in each loader/action or middleware |
| `window is not defined` | Stack trace | Browser API in a server loader | Move it to `clientLoader` or guard it |

## Error and redirect failures

| Symptom | Check | Cause | Recovery |
|---|---|---|---|
| Whole app blank on one bad record | Boundary tree | No nested boundary | Add a boundary on the record layout; throw a 404 for missing data |
| Generic "Unexpected Application Error" | Boundary branch | Error is not a route response | Render `instanceof Error` separately; log the stack server-side |
| Redirect loop | Network tab / server log | Target re-runs the same guard | Whitelist public routes; redirect once |
| Open redirect | Where the target came from | User input passed to `redirect()` | Allowlist paths or enforce same-origin |
| Redirect does not navigate after action | Return value | Action returned a value instead of a response | `return redirect(...)` |

## Type and build failures

| Symptom | Check | Cause | Recovery |
|---|---|---|---|
| `Route` import missing | `.react-router/types` | Types not generated | Run `react-router typegen`; include the directory in `tsconfig` |
| `loaderData` is `unknown` | Generated types | Loader export not statically analyzable, or wrong file | Keep the loader in the route module; regenerate |
| Type error after path rename | Link call sites | String paths | Use the type-safe `href` helper or `generatePath` |
| Build fails on `react-router-dom` | Dependency tree | Duplicate/removed package | Dedupe; in v8 use `react-router` and `react-router/dom` |

## Reporting

State `blocked` with the missing evidence and the smallest decision needed when a version, route file, reproduction or auth contract is absent. Never claim a route test passed without running it.
