---
name: astro-rendering
description: "Use when deciding or changing how an Astro route is rendered: static versus server output, per-route prerender, on-demand or hybrid rendering, streaming, middleware, cache headers and route rules. Chooses a strategy from evidence about the route's data, personalization, latency and host rather than defaulting to a server everywhere or a static page that leaks user data."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: astro
  category: full-stack
  kind: capability
---

# Astro rendering

## Purpose and activation

Choose, implement and verify the render mode of Astro routes. Astro prerenders everything by default and can render any route on demand once an adapter is installed. The hard part is not flipping the switch; it is deciding per route, with evidence, and keeping personalization out of shared caches.

Activate when:

- setting or changing `output` between `static` and `server`;
- adding or removing `export const prerender` on a page or endpoint;
- a route needs cookies, sessions, a request body, a redirect or a personalized response;
- building an API endpoint or an on-demand route;
- adding or changing middleware, `locals`, rewrites or cache headers;
- configuring `Astro.cache`, `routeRules` or an adapter cache provider;
- debugging a page that is stale, cached for the wrong user, or unexpectedly dynamic.

The outcome is a recorded render mode per touched route, the reason and evidence for it, the adapter and cache implications, and a verification that distinguishes static HTML, on-demand output and cached responses.

## When not to use

- Component structure, islands, styles, images or view transitions: use `astro-frontend`.
- Content collections and Markdown: use `astro-content`.
- Adapter installation or platform deployment as the primary subject: use `astro-deployment`.
- The task spans rendering, content and UI without a clear owner: start with `astro`.
- Generic HTTP, caching or CDN theory with no Astro route: use a backend or networking skill.
- A live incident: stabilize and roll back first.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Astro version | `package.json`, lockfile, Node against the engine range (`>=22.23.4` for astro 7.4.x). |
| `output` | `astro.config.*`: `static` (default) or `server`. Note any `output: 'hybrid'` as a migration question. |
| Adapter | Present or absent, which one, its version and `mode` for Node. On-demand rendering needs one. |
| Per-route overrides | Every `export const prerender = true|false` and why it exists. |
| Middleware | `src/middleware.ts`, its matchers or internal logic, `locals` shape, rewrite calls, order via `sequence()`. |
| Request features | Which routes read cookies, headers, the body, `Astro.request`, or return custom status/headers/redirects. |
| Caching | `cache.provider` (`memoryCache()` or an adapter CDN provider), `routeRules`, `Astro.cache` calls, `Cache-Control` headers. |
| Streaming | Whether the host/proxy supports streamed HTML or the adapter disables it. |
| Deployment | Host, runtime, number of instances, shared cache, environment source. |
| Acceptance | The observable behavior: a request trace, cache headers, a two-user check, a response time. |

If `output`, the adapter or the target runtime is unknown, stop before recommending a mode.

## Workflow

1. **State the route and outcome.** Which URLs change, what the visitor must see, and how it will be observed.
2. **Discover** the table above; record the current mode per route.
3. **Classify each route** with the evidence table below.
4. **Choose the smallest change.** Often one route needs `prerender = false`, not a whole-site `output: 'server'`.
5. **Trace the request path.** Request → middleware → route → data → response headers → cache → adapter.
6. **Place authorization.** At the server data read and every mutation, not only in middleware or the UI.
7. **Design the cache.** Decide if the response is shareable, private or uncacheable; key it correctly; name invalidation.
8. **Verify.** Build, preview, then test on the target: static file, on-demand response, cache hit/miss, two users.

## Choosing a render mode

| Evidence about the route | Mode |
|---|---|
| Same HTML for everyone; no request data | Prerender (default in `static`) |
| Reads cookies/session, shows per-user data, mutates | On demand (`prerender = false`, or default in `server`) |
| Mostly static with a few personalized pieces | Prerender the shell; use server islands for the dynamic regions |
| Public and expensive to compute, same for all users | On demand **plus** a shared cache with correct tags |
| Public but changes often | On demand with `maxAge`/`swr`, or rebuild |
| Needs request body, non-GET methods, custom status | On demand endpoint |
| Large number of pages built at once | Prerender, or on demand if build time/cost dominates |

Rules of thumb:

- Start static. Move a route to on demand for a concrete capability, not by habit.
- In `server` mode, explicitly prerender routes that do not need the server (about, privacy, docs).
- A page that reads a cookie is personalized unless proven otherwise. Do not cache it publicly.
- Server islands let a static page stay cacheable while a small region is dynamic; they need an adapter.

## Output modes and prerender

```astro
---
// static mode: this route renders on demand
export const prerender = false;
---
```

```astro
---
// server mode: this route is still static
export const prerender = true;
---
```

- `output: 'static'` (default) prerenders everything; `prerender = false` opts out per route.
- `output: 'server'` renders everything on demand after adding an adapter; `prerender = true` opts back in.
- `prerender` must be a static export, not computed from request data.
- Endpoints follow the same rule: in static mode they are build-time files, in server mode they are request handlers.
- Older `hybrid` projects should be treated as a migration, not as a third current mode.

## Streaming, headers and middleware

- On-demand pages stream by default: HTML is sent as it renders. Slow data can block the chunk that needs it.
- Response headers (`Astro.response.headers`, status, redirects) can only be set at the page level; by the time a component runs they are already sent.
- Middleware runs for on-demand routes, including 404 and 500 handling where the adapter allows. `context.locals` is request-scoped and cannot be replaced at runtime.
- Use `sequence()` to order middleware explicitly; remember `rewrite()` re-runs rendering and middleware.

## Caching

```astro
---
export const prerender = false;
Astro.cache.set({ maxAge: 120, swr: 60, tags: ['products'] });
---
```

- `Astro.cache` is available in pages; `context.cache` in endpoints and middleware.
- A cache provider is required. `memoryCache()` is built in; adapter CDN providers are experimental and platform-specific.
- `routeRules` in config set defaults per route pattern; per-route calls merge (scalars last-write-wins, tags accumulate).
- `cache.set(false)` opts a request out when a route rule would otherwise cache it.
- `cache.invalidate({ tags })` and `({ path })` purge entries; path matching is exact.
- Dev mode never caches; verify with a build and preview.
- Never share a cache entry across users or tenants. Include the identity inputs or do not cache.

## Correctness, security and operations

- **Output mode is a capability, not a performance switch.** `server` changes the default, not what is possible.
- **Static is public and permanent-ish.** Do not put secrets or per-user data in a prerendered route.
- **Cache keys carry identity.** A shared entry that varies by user, tenant, locale or session scope must include those inputs or be excluded.
- **Authorization is server-side and at the data boundary.** Middleware and layouts are not enough.
- **Cookies and headers exist only on demand.** A prerendered route that reads them is a bug.
- **Headers are page-level.** Move them out of components.
- **Adapter behavior matters.** Verify streaming, cache provider and runtime APIs on the actual host.
- **Version-dependent:** Astro 7 adds route caching and enables advanced routing (`src/fetch.ts` is reserved); Astro 6 moved to Vite 7 and removed legacy collections. Confirm before naming an API.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Page is stale for a user | Check cache headers and route rules; make it private or uncache, re-test as two users. |
| Page throws on cookies | It is prerendered; add an adapter if needed and set `prerender = false`. |
| Entire site becomes a server function | Re-check `output`; prefer per-route opt-in and prerender static routes in `server` mode. |
| On-demand route is slow | Measure on the target; check data waterfalls, streaming, and whether the work can be cached or moved to a server island. |
| Cache never hits | Confirm a provider is configured, you are in preview/production, and the key/headers match. |
| Cache serves a 204/304 wrongly | Check the provider version and its documented handling; do not hand-roll cache semantics. |
| Header silently missing | It is set inside a component; move it to the page or endpoint. |
| Middleware not running | Confirm it is on-demand, the file path is right, and the adapter supports running it for that response. |
| Rewrite loop | `rewrite()` re-enters middleware; trace the condition and terminate it. |
| Different behavior dev vs host | Reproduce with build and preview, then on the host; check streaming and env at runtime. |

## Verification and completion criteria

```bash
pnpm exec astro build
pnpm exec astro preview
pnpm exec astro check
```

Task evidence:

- the built file for a prerendered route, and a request trace for an on-demand route;
- response status and headers for each changed route;
- a cache hit and a cache miss (with the same and different identity), if caching changed;
- a cookie/session read that works only where it should;
- a two-user and, where relevant, two-tenant check;
- authorization-negative requests.

Complete when:

- each touched route has a recorded mode, reason and evidence;
- the adapter and cache provider are recorded, or their absence is intentional;
- per-user data is neither prerendered nor publicly cached;
- middleware and header placement are deliberate;
- streaming behavior is confirmed on the target;
- checks ran and results are reported, with unknowns listed.

## Related first-party skills

- `astro` — family entry for a broad rendering-plus-UI-plus-content task.
- `astro-frontend` — islands, components and directives.
- `astro-content` / `astro-deployment` — content sources, adapters and platform delivery.
- `frontend`, `frontend-performance` — UI method and measured performance.
- `testing` / `testing-integration` / `testing-end-to-end` — test strategy for request-level behavior.
- `devops`, `devops-deployment` — rollout, health checks and rollback.
- `security` / `authentication-authorization` / `security-web-security` — threat modelling, authorization and browser boundary.
- `vite`, `vite-configuration` — Vite-level configuration that Astro inherits.

## External recommendations

None. `catalog/external-skills.yaml` has no Astro-specific entry at authoring time. Generic recommendations apply only if a team opts in and checks their license; they are never bundled. First-party fallback: this skill plus the official Astro documentation.

## Sources

- Astro documentation, "On-demand rendering": `output` `static`/`server`, `prerender`, adapters, streaming, cookies, `Astro.response`. https://docs.astro.build/en/guides/on-demand-rendering/ (accessed 2026-12-08).
- Astro documentation, "Route caching": Astro 7 cache API, providers, merge behavior, `routeRules`. https://docs.astro.build/en/guides/caching/ (accessed 2026-12-08).
- Astro documentation, "Middleware", "Endpoints" and "Server islands". https://docs.astro.build/en/guides/middleware/, https://docs.astro.build/en/guides/endpoints/, https://docs.astro.build/en/guides/server-islands/ (accessed 2026-12-08).
- Astro documentation, "Upgrade to Astro v7" and "Upgrade to Astro v6". https://docs.astro.build/en/guides/upgrade-to/v7/, https://docs.astro.build/en/guides/upgrade-to/v6/ (accessed 2026-12-08).
- Astro documentation, "Upgrade Astro": Astro 7.4.14, Node `>=22.23.4`, Vite 8. https://docs.astro.build/en/upgrade-astro/ (accessed 2026-12-08).

Exact versions and caveats are in [references/sources.md](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Output and prerender](references/output-and-prerender.md) | Setting `output`, adding a per-route `prerender`, or untangling static vs on-demand behavior |
| [Middleware and caching](references/middleware-and-caching.md) | Writing middleware, rewriting, setting headers, or designing a cache with tags and invalidation |
| [Strategy selection](references/strategy-selection.md) | Comparing static, on-demand, shared cache and server islands for a concrete route |
| [Failure modes](references/failure-modes.md) | A route is stale, dynamic when it should be static, slow, or behaves differently on the host |
| [Sources](references/sources.md) | Checking the exact page, package version or date behind a claim |
