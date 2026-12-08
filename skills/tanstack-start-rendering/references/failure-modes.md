# Failure modes and recovery

## Hydration

| Symptom | Cause | Recovery |
|---|---|---|
| React hydration warning for a subtree | Server and first client render differ | Remove nondeterminism: time, random, browser globals, locale, user-agent branching |
| `window`/`document` undefined | Browser API reached during SSR render or loader | Guard in an effect, isolate the component, or set `ssr: false` |
| Content flashes then disappears | Pending fallback replaced by client render | Provide a matching pending component and stable layout |
| Suppressed warning but still broken | Warning silenced instead of fixed | Remove the suppression and fix the source |

## Rendering mode

| Symptom | Cause | Recovery |
|---|---|---|
| Child still SSRs after setting `ssr: false` | Parent is `'data-only'` or `false`? Check inheritance | Inheritance only tightens; restructure the tree |
| Route unexpectedly client-only | An ancestor set `ssr: false` | Inspect `defaultSsr`, `src/start.ts` and every ancestor route |
| Blank first paint on a client-only route | No pending component | Add `pendingComponent` or `defaultPendingComponent` |
| Root shell missing or broken | Document tags placed in `component` instead of `shellComponent` | Move `<html>`, `<head>`, `<Scripts />` into the shell |
| Enabling SPA mode "fixes" hydration | Real bug hidden | Revert; fix hydration or justify SPA mode on product grounds |

## Streaming

| Symptom | Cause | Recovery |
|---|---|---|
| No streaming, full response at once | Proxy/middleware buffers, or no Suspense boundary | Disable buffering; add boundaries around slow content |
| Error after shell sent, wrong status | Response already flushed | Render an error UI inside the boundary |
| Layout shift while streaming | Fallback differs from final layout | Size the fallback like the content |

## Data and security

| Symptom | Cause | Recovery |
|---|---|---|
| Secret visible in HTML | Loader returned it during SSR | Return a DTO; keep secrets server-side |
| One user sees another's page | Public cache on an identity-dependent SSR response | Use `private`/`no-store` and `Vary` |
| Client-only route still exposed data | Server function behind it lacks authorization | Enforce authorization in the handler |

## Deployment

| Symptom | Cause | Recovery |
|---|---|---|
| Dev works, prod fails | Different bundle or runtime | Reproduce with the production build and the target runtime |
| Deep links 404 in SPA mode | Missing catch-all rewrite | Rewrite 404s to the shell; allow-list server paths |
| Node-only API fails at the edge | Runtime mismatch | Replace the API or move that route to a Node runtime |

## Reporting

Report the route, the effective mode, the server HTML evidence and the console error. If the mode or runtime cannot be established, report `blocked` rather than changing `ssr` options speculatively.
