# Failure modes

## Package and version

| Symptom | Check | Cause | Recovery |
|---|---|---|---|
| "Invalid hook call" or two router contexts | `pnpm why react-router react-router-dom` | Duplicate majors | Dedupe to one version; remove `react-router-dom` after v7 |
| Types disagree with runtime | Lockfile and `node_modules/react-router/package.json` | Hoisting picked a different copy | Pin, dedupe, reinstall |
| Flag has no effect | Where `future` was set | Wrong router instance (data vs declarative) or wrong config file | Set it on the actual router or in `react-router.config.ts` |
| Upgrade guide step does not apply | Installed minor | Guide written for the latest minor | Update within the major first, then re-read |
| Peer dependency warning for React | `react`, `react-dom` | v8 needs 19.2.7+ | Upgrade React or stay on v7 |

## v5 -> v6

| Symptom | Cause | Recovery |
|---|---|---|
| `useHistory is not a function` | v5 hook | `useNavigate`; `go(-1)` becomes `navigate(-1)` |
| Route never matches | `<Switch>` kept or `exact` assumed | `<Routes>` picks the best match; remove `exact`, add `*` for descendants |
| Nested links break | Links built from `match.url` | Use relative `to` values; `..` goes up a route, not a segment |
| Redirect at boot loops | `<Redirect>` inside `<Switch>` / render-time navigation | Move it to a route element `<Navigate>` or the server |
| RegExp path fails | v6 simplified syntax | Remove `:id?`, `(\d+)`, mid-path `*`; validate in the component or loader |
| `withRouter` errors | HOC removed | Use hooks |

## v6 -> v7 -> v8

| Symptom | Cause | Recovery |
|---|---|---|
| Form method comparison fails | `v7_normalizeFormMethod` uppercases methods | Compare to `"POST"`/`"GET"` or lowercase explicitly |
| Fetcher persists too long | `v7_fetcherPersist` lifecycle change | Review `useFetchers` consumers |
| Data missing after action error | `v7_skipActionErrorRevalidation` | Opt in via `shouldRevalidate` and `actionStatus` |
| Crash on `React.lazy` inside a component | `v7_startTransition` | Move `React.lazy` to module scope |
| Relative link changed under a splat | `v7_relativeSplatPath` | Split the route or add `..` segments |
| Hydration fallback missing | `v7_partialHydration` | Add `HydrateFallback`, remove `fallbackElement` |
| `meta` fields undefined on v8 | `data` removed | Use `loaderData` |
| `react-router-dom` import fails | Removed in v8 | Import from `react-router`, DOM APIs from `react-router/dom` |
| Request URL has `.data` suffix | `v8_passThroughRequests` | Use the new `url` argument for normalized paths |

## Framework adoption

| Symptom | Cause | Recovery |
|---|---|---|
| `RouterProvider` nested error | The Vite plugin renders its own provider | Convert routes to modules and remove the old provider |
| Blank page after hydration | Client entry still uses `createRoot` or the old `App` | `hydrateRoot(document, <HydratedRouter />)` |
| Hydration mismatch | Root reads browser values | Make root SSR-safe; move browser work behind hydration |
| `window is not defined` at build | SPA mode still renders root at build | Guard browser APIs |
| Deep links 404 | Host serves the old build | Update fallback and deploy the new output |
| Duplicate styles or providers | They stayed in `entry.client.tsx` | Move them to `root.tsx` |

## Remix move

| Symptom | Cause | Recovery |
|---|---|---|
| Runtime import fails | Still importing from `@remix-run/node` for a shared API | Import shared APIs from `react-router` |
| Routes missing | No `routes.ts` or wrong convention | `flatRoutes()` or the routes-option adapter |
| Session/cookie breaks | Runtime-specific storage not moved | Import session storage from the adapter package |
| Types unresolved | `tsconfig` still points at Remix types | Update `types`, `include` and `rootDirs` |
| `json` deprecation warnings | Remix-era helpers | Return plain objects |

## Rollback gaps

A package revert does not undo:

- a deployed build;
- a database/session format change;
- cookies or cached HTML written by the new version;
- user data created during the migration window.

Plan the rollback with the deploy and data changes, and decide whether the migration can run in a feature-flagged subtree.

## Reporting

Report `blocked` with the exact version, package tree, failing command, error text and the smallest decision needed. Distinguish "not run" from "passed".
