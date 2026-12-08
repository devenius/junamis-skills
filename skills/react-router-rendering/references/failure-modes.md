# Failure modes

## Hydration

| Symptom | Check | Cause | Recovery |
|---|---|---|---|
| Console mismatch warning | React warning element and text | Browser-only value, time, random, locale, invalid nesting | Make server and client output identical; defer browser-only work. |
| Page blanks after JS loads | Browser console | Client entry error, wrong `hydrateRoot` target, missing route module | Fix the error; hydrate `document` with `HydratedRouter` in framework mode. |
| Content flashes then settles | `HydrateFallback` and loader timing | Fallback renders, then client loader overwrites | Keep data consistent on first render or accept a matched skeleton. |
| Loader runs twice | Network and server logs | `clientLoader.hydrate` plus component fetch, or StrictMode dev double invoke | Remove the duplicate owner; treat StrictMode double invoke as expected. |
| Server HTML ignored | Suspense boundary | React discarded the boundary because hydration failed | Fix the mismatch; check the boundary's server output. |

## Strategy and configuration

| Symptom | Check | Cause | Recovery |
|---|---|---|---|
| Deep link 404 in production | Host config | Static host without SPA fallback | Add `/* -> /index.html 200` or serve via the React Router handler. |
| `window is not defined` at build | Build stack | Browser code in root or module scope while SPA/prerender renders at build | Guard it or move it to a client loader/effect. |
| `actions`/`headers` build error with `ssr:false` | Config | No runtime server | Use `clientAction`; move headers logic. |
| Non-root loader error in SPA mode | Config | SPA only pre-renders root | Prerender the path or move data to the root/client loader. |
| Prerendered page shows old data | Build time | Loader ran at build | Rebuild on content change or switch to SSR. |
| API-only document request 404 | Config | Production API-only handler does not serve documents | Serve HTML/prerender from the client build; route only data to the handler. |

## Streaming

| Symptom | Check | Cause | Recovery |
|---|---|---|---|
| Nothing streams | Response headers and timing | Slow promise awaited before the shell, or buffering proxy | Move it below Suspense; disable buffering. |
| Boundary never resolves | Network | Promise rejected without an error element | Add `errorElement` or an enclosing error boundary. |
| Streamed content disappears on hydrate | Console | Hydration mismatch inside the boundary | Fix the boundary's server/client output. |
| Works locally, not in production | Adapter | Runtime does not support streaming or buffers | Confirm adapter and platform behavior; fall back to non-streaming. |

## Pending and optimistic UI

| Symptom | Check | Cause | Recovery |
|---|---|---|---|
| No pending indicator | `useNavigation` value | Reading after navigation completes, or wrong hook | Render from `navigation.state` and `navigation.location`. |
| Two spinners | Component tree | Global and local pending both shown | Choose one scope. |
| Optimistic value sticks after error | Action result | No rollback path | Render loader data after completion; show the action error. |
| Button never re-enables | `fetcher.state` | Fetcher key mismatch or thrown error | Check the fetcher and the boundary. |

## Security

| Symptom | Check | Cause | Recovery |
|---|---|---|---|
| Secrets in HTML or `.data` | View source and network payload | Loader returned the whole object or a server module value | Return a DTO; remove server-only imports from client modules. |
| Unauthorized client navigation | Direct `.data` request | Server document checked auth, data handler did not | Authorize in every loader/action or in middleware. |
| Session token reachable from JS | Cookie flags | Non-HttpOnly cookie or token in loader data | Use HttpOnly cookies; never serialize the token. |

## Reporting

Say `blocked` when the strategy, entry file, hosting capability or reproduction is missing. State what you could not verify (streaming through the CDN, no-JS form path, production adapter) instead of implying it passed.
