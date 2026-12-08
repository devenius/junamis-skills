---
name: tanstack-start-rendering
description: "Use for TanStack Start rendering work in an existing app: choosing between default SSR, selective SSR, data-only rendering and SPA mode; fixing hydration mismatches; isolating browser-only components; reasoning about streaming and pending fallbacks; or checking that the rendering strategy is compatible with the deployment target. Owns where markup comes from on the first request and how it becomes interactive; leaves the URL contract to tanstack-start-routing and server-only logic to tanstack-start-server."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: tanstack-start
  category: full-stack
  kind: capability
---

# TanStack Start rendering

## Purpose and activation

Decide and repair how a TanStack Start route is rendered on the first request and hydrated on the client. Start provides full-document SSR by default, streaming, per-route rendering control and an SPA mode. The goal is a deliberate mode per route, matching server and client output, and a deployment target that supports the chosen behavior.

The outcome is a rendering decision recorded per route (SSR, data-only, client-only or SPA shell), a hydration strategy for browser-only code, and evidence from a production build and a smoke check.

Activate when:

- a route needs `ssr: false`, `ssr: 'data-only'`, a functional `ssr` option or a change to `defaultSsr`;
- a hydration mismatch or browser-only API error appears;
- you are choosing between SPA mode and SSR;
- streaming, pending components or suspense fallbacks need to be understood;
- the deployment target changes and rendering compatibility is in question.

For route structure and loaders load `tanstack-start-routing`; for server functions and sessions load `tanstack-start-server`.

## When not to use

- Route tree, params, search validation or navigation is the subject: use `tanstack-start-routing`.
- Server functions, middleware, cookies or authorization is the subject: use `tanstack-start-server`.
- React Suspense, transitions or render purity mechanics dominate: use `react-rendering`.
- Static hosting, CDN or runtime configuration is the subject: use `devops*`.
- A plain client SPA with no Start rendering concern: use `react` and `frontend*`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | Resolved `@tanstack/react-start`, `@tanstack/react-router`, `@tanstack/start-server-core`, React and Vite. |
| Mode | `spa.enabled` in the Start plugin, `defaultSsr` in `src/start.ts`, per-route `ssr` options, and any `ssr: false` already present. |
| Root shell | `__root.tsx` with `shellComponent`, `HeadContent`, `Scripts` and `<Outlet />`. The shell is always SSRed even when the root component is not. |
| Entry points | `src/server.ts`, `src/client.ts`, `src/router.tsx`, custom server handler. |
| Data | Loaders, `beforeLoad`, server functions and query cache that run during SSR. |
| Browser-only code | `window`, `document`, `localStorage`, `matchMedia`, canvas, third-party widgets, random or time-based markup. |
| Streaming | Suspense boundaries, `pendingComponent`, deferred data, streamed server function responses. |
| Deployment | Runtime target, prerender/SPA rewrites, CDN caching rules, edge vs Node APIs. |
| Acceptance | Which routes must be SEO-visible, which may be client-only, and the smoke evidence for each. |

If the rendering mode or deployment target cannot be established, stop before changing `ssr` options.

## Workflow

1. **State the rendering goal per route.** SEO-visible content, fast first paint, browser-only widget, or pure client app. One sentence each.
2. **Discover the current mode.** Read the plugin config, `src/start.ts`, root route and every route with an `ssr` option. Record the effective mode, remembering inheritance.
3. **Classify the route.** Default SSR for content; `'data-only'` when server data is useful but the component is browser-dependent; `ssr: false` when `beforeLoad`, `loader` and component all need the browser; SPA mode only when the whole app does not need SSR.
4. **Respect inheritance.** A child can only become more restrictive than its parent (`true` to `'data-only'` or `false`, `'data-only'` to `false`). Restructure rather than fighting an inherited `false`.
5. **Design the hydration boundary.** Keep the first client render identical to the server output. Move browser-only values into effects, a client-only component or a route with `ssr: false`.
6. **Handle the fallback.** For the first `ssr: false` or `'data-only'` route the server renders `pendingComponent`, else `defaultPendingComponent`, else nothing; the client keeps it for at least the minimum pending time. Make the fallback meaningful.
7. **Check streaming.** Confirm whether a Suspense boundary or deferred value actually streams, and that the deployment runtime supports it.
8. **Verify in a production build.** Compare server HTML with the hydrated page, check console errors, and test the browser-only route on a cold load.

## Correctness, security and operations

- **SSR is not a security boundary.** A route rendered on the server is not automatically authorized; server data access must still be checked in the server function or route handler.
- **Do not put secrets in loader data.** Loader results are serialized into the page and delivered to the client.
- **SSR data is serialized into HTML.** Never return tokens, session secrets, or unfiltered internal objects from a loader used during SSR.
- **Client-only is not hidden.** `ssr: false` changes rendering, not reachability; the server function behind it is still a public endpoint.
- **Hydration determinism.** Time, random IDs, `matchMedia`, locale differences and third-party DOM mutation are the usual mismatch sources. Fix the source, do not suppress the warning.
- **Cache headers follow identity.** SSR responses that vary by cookie must not be cached publicly.
- **SPA mode trades SEO and time-to-content for simple hosting.** Choose it for apps that do not need SSR, not to avoid a hydration bug.
- **RSC is experimental.** Do not assume React Server Components in a Start 1.x project.

Version-dependent advice: `ssr: 'data-only'`, functional `ssr`, `defaultSsr`, `shellComponent`, SPA shell options, streaming behavior and pending timing depend on the installed 1.x versions. Confirm them before use.

## Rendering review checklist

- **Mode is explicit:** each route's effective `ssr` value is known, including inherited values.
- **Justification:** every `ssr: false` or `'data-only'` names the browser dependency or product reason.
- **Fallback:** non-SSR routes have a pending component that matches the final layout.
- **Shell:** the document shell lives in `shellComponent` and always renders on the server.
- **Determinism:** no time, random, locale or browser-global values in the first render.
- **Boundary size:** client-only is scoped to the widget unless loaders or guards also need the browser.
- **Data:** loader output is a minimal DTO with no secrets.
- **Caching:** authenticated SSR responses are not publicly cached.
- **Streaming:** Suspense boundaries surround slow content, and no proxy buffers the response.
- **SPA mode:** chosen for product reasons, with catch-all rewrites and server paths allow-listed.
- **Evidence:** the production build was exercised, not only the dev server.

When a review finds no explicit mode, do not assume `true`: read the root route, `src/start.ts` and the plugin config, and state the inherited value you observed.

Record the effective mode per route in the review output, so a later reader can tell a deliberate client-only route from an accidental one.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Hydration mismatch | Make server and first client render identical; move browser-only work after hydration |
| `window is not defined` during SSR | Guard the code, move it to an effect, or set the route to `ssr: false` |
| `ssr: false` child still server-renders | A parent set `ssr: false` or `'data-only'`; inheritance only tightens |
| Blank flash on a client-only route | Add a pending component; the fallback is shown during hydration |
| Loader data leaks to the client | Remove secrets and internal fields; return a DTO |
| Streamed content never arrives | Check the Suspense boundary, the runtime, and whether buffering middleware holds the response |
| SPA mode 404s on deep links | Add catch-all rewrites to the shell and allow-list server paths |
| Works in dev, breaks in production build | Reproduce with the production build; dev and prod bundles differ |

## Verification and completion criteria

```bash
pnpm build                 # production Start build
pnpm test                  # rendering/hydration tests where present
pnpm exec tsc --noEmit      # ssr option and loader types
```

Task-specific evidence: view the server HTML for the route (curl or the build output), load the page with JavaScript disabled where SSR is expected, and load the client-only route cold with the console open. Record which routes were checked in which mode.

Complete when:

- the effective rendering mode per changed route is recorded;
- inheritance was checked, not assumed;
- browser-only code has a deliberate boundary;
- pending fallbacks are defined for non-SSR routes;
- loader data has no secrets or over-broad objects;
- the production build was exercised and console errors reported;
- deployment compatibility and unverified assumptions are listed.

## Related first-party skills

- `tanstack-start` — family entry for cross-cutting design.
- `tanstack-start-routing` — route structure, params, search and loaders.
- `tanstack-start-server` — server functions, sessions and authorization.
- `react-rendering` and `react` — Suspense, transitions and render purity.
- `frontend-performance` or `performance` when a measured rendering budget exists.
- `devops*` for runtime, CDN and deployment configuration.
- `testing` for test strategy and browser automation.

## External recommendations

None. No verified external skill in `catalog/external-skills.yaml` applies to TanStack Start rendering. Use official TanStack documentation and first-party guidance.

## Sources

Opened 2026-12-08; versions and caveats are recorded in `references/sources.md`.

- TanStack Start documentation, "Overview", "Selective SSR", "SPA mode" and "Streaming Data from Server Functions".
- TanStack Router documentation, "Data Loading" for pending and error behavior.
- npm registry metadata for `@tanstack/react-start`, `@tanstack/react-router` and `vite`.
- The project's installed versions and deployment configuration are authoritative.

## Reference map

| File | Load when |
|---|---|
| [Rendering modes](references/rendering-modes.md) | Choosing SSR, data-only, client-only or SPA, and understanding inheritance and fallbacks |
| [Hydration and streaming](references/hydration-and-streaming.md) | Diagnosing mismatches, isolating client-only code, or reasoning about streamed and deferred content |
| [Failure modes](references/failure-modes.md) | A rendering symptom needs a cause and recovery |
| [Sources](references/sources.md) | Verifying which Start page or version supports a claim |
