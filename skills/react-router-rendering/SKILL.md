---
name: react-router-rendering
description: "Use when React Router rendering is the task: choosing or reviewing SSR, SPA (ssr:false), static prerender or unstable API-only mode; fixing hydration mismatches and HydrateFallback; configuring clientLoader hydrate; streaming with Suspense; designing pending and optimistic UI; or deciding what runs on the server versus the client. Covers framework-mode entries and data-mode hydration on v6, v7 and v8. Routing structure and version upgrades belong to the sibling skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: react-router
  category: full-stack
  kind: capability
---

# React Router rendering

## Purpose and activation

Own how a matched route becomes a document and then an interactive page: the rendering strategy, where HTML is produced, what hydrates, what streams, what the user sees while data resolves, and which code crosses the server/client boundary. The outcome is a rendering model with an explicit `ssr`/`prerender` setting, a hydration contract, a pending-state design and evidence from a direct URL load.

Activate when:

- choosing SPA, SSR, prerender or a mixed strategy;
- a hydration mismatch, flicker or double render appears;
- `HydrateFallback` or `clientLoader.hydrate` must be designed;
- a slow loader needs streaming or a pending UI;
- browser-only code breaks a server render;
- server/client data ownership or serialization is unclear;
- a deployment cannot run a server and the app must still render.

## When not to use

- Route tree, loaders/actions, params, error boundaries or redirects are the subject: use `react-router-routing`.
- A major upgrade, Remix move or framework adoption is the subject: use `react-router-migration`.
- Suspense, transitions or React Server Components mechanics dominate: pair with `react-rendering`.
- The question is generic web performance or caching: pair with `performance` or `frontend-performance`.
- Hosting, CDN or SPA fallback configuration is the whole task: use `devops-deployment`.
- A production incident is active: restore service before redesigning rendering.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Version | `react-router`, `@react-router/dev`, `@react-router/node`/adapter, `react`, `react-dom` from the lockfile. |
| Mode | `routes.ts` + Vite plugin (framework), `createBrowserRouter` (data), `<BrowserRouter>` (declarative). |
| Strategy | `react-router.config.ts`: `ssr` (`true`, `false`, `"unstable_api-only"`), `prerender`, `splitRouteModules`. |
| Entries | `entry.client.tsx` (`hydrateRoot` + `HydratedRouter`), `entry.server.tsx` (`ServerRouter`, streaming), `root.tsx` (`Layout`, `HydrateFallback`, `Scripts`, `ScrollRestoration`). |
| Data | `loader` vs `clientLoader`, `clientLoader.hydrate`, `HydrateFallback` presence, `headers`, `meta`. |
| Streaming | Suspense boundaries, `<Await>`, deferred promises, the server entry's stream implementation. |
| Boundaries | `.server`/`.client` modules, server-only imports, what is passed as loader data. |
| Hosting | Adapter, static host, CDN, SPA fallback, whether the runtime streams. |
| Gates | Typecheck, tests, `react-router build`, a direct URL smoke check. |

If `ssr` or the hosting capability is unknown, give conditional branches; do not assume a runtime server.

## Workflow

1. **State the outcome.** "The invoice page returns complete HTML for SEO, hydrates without warnings, and shows a pending state during client navigations."
2. **Discover** the mode, version and current strategy; save the current build output and a direct URL response.
3. **Classify:** strategy choice, hydration bug, streaming/pending design, server/client boundary or deployment constraint.
4. **Choose the strategy explicitly.** SSR for per-request data and dynamic pages; prerender for static paths; SPA when no runtime server exists; API-only only when a runtime API server is wanted without runtime document rendering (unstable).
5. **Draw the render path.** Request -> matched routes -> loaders -> HTML -> scripts -> hydration -> client navigation -> client loaders.
6. **Define the hydration contract.** What HTML is rendered before data resolves (`HydrateFallback`), what runs on hydration (`clientLoader.hydrate`), and how browser-only values are deferred.
7. **Design pending and streaming.** Where a Suspense boundary sits, which promises stream, what `useNavigation`/`fetcher.state` shows, and what is optimistic.
8. **Set the boundary.** Server-only modules stay server-side; loader data is serializable and minimal.
9. **Implement one slice** and cover loading, empty, error, unauthorized and success states.
10. **Verify** with a direct request (HTML present), a hydration check (no warnings), a client navigation, and a slow-data case.
11. **Report** the strategy, evidence, what was not checked and residual risk.

## Correctness, security and operations

- **Version before API.** v6.4 added data hydration; v7 added framework mode and partial hydration behind `v7_partialHydration`; v8 requires React 19.2.7+, Node 22.22+ and (framework) Vite 7+, is ESM-only and removes `react-router-dom`. v8.2.0 changed the default server entry to Web Streams.
- **SPA is still server-rendered at build time.** With `ssr:false`, the root route is rendered to `index.html` at build time, so the root must be SSR-safe (no `window` at module/render scope) and can use a loader whose data is baked in. SPA mode allows a loader only on the root route unless paths are prerendered.
- **No actions or headers with `ssr:false`.** There is no runtime server to run them; use `clientAction` instead.
- **Hydration must match.** The first client render must equal the server output. Causes of mismatch: `Date.now()`, `Math.random()`, `localStorage`/`window` reads during render, locale differences, invalid nesting, extensions mutating the DOM. Fix the source; do not paper over it with `suppressHydrationWarning`.
- **Partial hydration is deliberate.** `clientLoader.hydrate = true` forces the client loader to run before rendering and requires a `HydrateFallback`; without it, the server HTML renders while the loader runs.
- **Streaming is ordered.** The shell flushes early, Suspense boundaries stream later. A slow promise inside a boundary must not hold the shell. Test with an artificially slow loader.
- **Pending UI is the app's job.** Use `useNavigation` for global navigation, `NavLink isPending` for local links, `fetcher.state` for mutations, and `fetcher.formData` for optimistic values.
- **Server is a trust boundary.** Loader data is serialized to the client. Never ship sessions, tokens or whole records; return a DTO. Authorization belongs in loaders/actions/middleware, not in a hidden UI.
- **Prerender is a build-time request.** Loaders run at build time; a stale CMS or missing env var becomes stale HTML. Record what data was frozen into the build.
- **Progressive enhancement is a verification claim.** Check the document response and form behavior without JavaScript rather than assuming it.

## Render path checklist

Trace one URL end to end and mark where each fact is decided:

1. **Request** - document request, `.data` request or static file?
2. **Match** - which route branch, layouts and leaf?
3. **Server data** - which `loader` runs, with what request context?
4. **Shell** - does `root.tsx` render `<html>`, `<Meta />`, `<Links />`, `<Scripts />` and `<ScrollRestoration />`?
5. **Fallback** - is `HydrateFallback` the first thing a slow route shows?
6. **Stream** - which Suspense boundary flushes after the shell?
7. **Hydrate** - does `entry.client.tsx` call `hydrateRoot(document, <HydratedRouter />)`?
8. **Client data** - which `clientLoader` runs on hydration and on navigation?
9. **Pending** - what does the user see between click and new data?
10. **Error** - which boundary catches a loader, action or render failure?

Any step that cannot be answered from the code is a discovery gap, not a detail to guess.

## Failure modes and recovery

| Symptom | Likely cause | Recovery |
|---|---|---|
| Hydration mismatch | Browser-only value in first render | Move to an effect or client loader; render a stable placeholder server-side. |
| Blank page after hydration | Error in client entry or route module | Check the browser console and the error boundary; verify `HydratedRouter` and `hydrateRoot(document, ...)`. |
| Flash of loading UI | `HydrateFallback` rendered but loader resolves instantly | Keep the fallback for slow paths; ensure it matches the eventual layout to avoid layout shift. |
| Double data fetch | `clientLoader.hydrate` plus a component fetch | Remove the second fetch; use `serverLoader()` in the client loader. |
| `window is not defined` | Browser API in root or server loader | Guard with `typeof window` or move to a client loader/effect. |
| Streaming never starts | Promise awaited before the shell or boundary too high | Move the slow fetch below a Suspense boundary; confirm the server entry streams. |
| SPA deep links 404 | Static host has no fallback | Configure `/* -> /index.html 200` or the host equivalent. |
| Prerendered page stale | Data captured at build | Rebuild on content change or move that path to SSR. |
| Secrets in page source | Loader returned the full object | Return a DTO; inspect the HTML and data payload. |
| Auth bypass on client navigation | Only the server document request checked | Authorize in each loader/action or middleware. |

When blocked, report `blocked`, the missing evidence (strategy, entry file, hosting, reproduction) and the smallest decision needed.

## Verification and completion criteria

Run the project's commands and report results honestly:

```bash
pnpm exec tsc --noEmit
pnpm test
pnpm build          # react-router build
```

Task-specific evidence:

- `curl` or a browser request to a nested URL showing the expected server HTML (or the prerendered file);
- a hydration run with no React hydration warnings;
- a client-side navigation showing the pending state;
- a deliberately slow loader showing streaming or the fallback;
- a no-JavaScript document request for a form path where progressive enhancement is claimed;
- a `.data` request proving loader authorization;
- the build output listing prerendered `.html`/`.data` files when prerendering.

Complete when the strategy and its configuration are recorded; the hydration contract and boundaries are explicit; pending, error, unauthorized and success paths are covered; and checks ran with reported results or an explicit unverified list.

## Related first-party skills

Load on demand; none is mandatory.

- `react-router` - family entry for mode and child selection.
- `react-router-routing` - route tree, loaders/actions, error boundaries and redirects.
- `react-router-migration` - upgrading majors, adopting framework mode, moving from Remix.
- `react` / `react-rendering` - Suspense, transitions, hydration and RSC mechanics.
- `frontend-performance` / `performance` - budgets and measurement beyond the router.
- `frontend-feedback` - loading and skeleton UX.
- `testing` - browser and integration test strategy.
- `authentication-authorization` - the authorization boundary.
- `devops-deployment` - hosting, CDN and SPA fallback.

## External recommendations

None. No external recommendation entry applies to React Router rendering; use the official React Router and React documentation and this first-party guidance.

## Sources

- React Router docs, `reactrouter.com`: Rendering Strategies, SPA, Pre-Rendering, Client Data, Data Loading, Route Module, Pending UI, Error Boundaries. Current major v8. Accessed 2026-12-08.
- React Router changelog, `reactrouter.com/changelog.md`: v8.5.3 (2026-11-24), v8.2.0 Web Streams default server entry, v8.5.0 view-transition deprecations. Accessed 2026-12-08.
- `react-router` npm metadata, `registry.npmjs.org/react-router/latest`: 8.5.3, Node >=22.22.0, peer React >=19.2.7. Checked 2026-12-08.
- React versions, `react.dev/versions`: latest documented 19.3; npm 19.3.1. Accessed 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Rendering modes](references/rendering-modes.md) | Choosing SSR, SPA, prerender or API-only and configuring `react-router.config.ts` |
| [Hydration](references/hydration.md) | Diagnosing mismatches, designing HydrateFallback and clientLoader.hydrate, understanding entries |
| [Streaming and pending UI](references/streaming-and-pending.md) | Adding Suspense streaming, pending indicators and optimistic UI |
| [Failure modes](references/failure-modes.md) | Recovering from blank pages, double renders, stale prerender, 404 deep links and leaks |
| [Sources](references/sources.md) | Checking the exact URL, version or date behind a rendering claim |
