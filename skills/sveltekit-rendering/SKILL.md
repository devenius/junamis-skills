---
name: sveltekit-rendering
description: "Use when choosing or debugging how a SvelteKit route renders: per-route ssr, csr, prerender and trailingSlash options, static versus dynamic output, streaming promises from load, +error boundaries and +layout.server data, or invalidation and dependency tracking after a mutation. It builds the effective option matrix from the root layout down, ties each decision to adapter and data constraints, and asks for evidence before changing a rendering mode."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: sveltekit
  category: full-stack
  kind: capability
---

# SvelteKit rendering

## Purpose and activation

Own the rendering model of a SvelteKit app: what is prerendered at build time, what is server-rendered per request, what is hydrated or client-only, how trailing slashes map to URLs and files, when errors use a boundary, and when `load` reruns after navigation or mutation.

The outcome is a per-route rendering matrix with a stated reason and evidence for each mode, adapter-compatible output, and invalidation that is deliberate rather than accidental.

Activate when:

- a route must be static, dynamic, client-only or hybrid and the choice is unresolved;
- `ssr`, `csr`, `prerender`, `trailingSlash` or adapter `config` is set or suspected;
- build output, redirects, 404s or trailing-slash behavior differ from expectation;
- streamed promises from `load` or `+layout.server` data affect what renders when;
- a `+error` boundary is not catching what it should, or catches too much;
- data is stale after a mutation, or `load` reruns too often;
- you need to justify a rendering mode with evidence rather than preference.

## When not to use

- Layout/page composition, forms, navigation UI or hydration mismatch diagnosis: use `sveltekit-frontend`.
- Server `load`, endpoints, hooks or action logic: use `sveltekit-backend`.
- Adapter choice, environment variables or platform limits: use `sveltekit-deployment`.
- Broad feature spanning all layers: start at `sveltekit`.
- Svelte reactivity or effects: use `svelte-reactivity`.
- CDN, cache headers or edge configuration: use `devops-*` and the platform skill.

## Project discovery

Establish the effective options before changing anything.

| Area | Evidence to collect |
|---|---|
| Versions | `@sveltejs/kit`, `svelte`, `vite`, adapter versions from `package.json` and lockfile. |
| Option exports | Grep `export const (ssr|csr|prerender|trailingSlash|config)` in `src/routes/**` and record the file and value. |
| Inheritance | Root `+layout.js`/`+layout.server.js` values, then per-group and per-page overrides. Build a matrix. |
| Adapter | Configured adapter and its output; whether it supports dynamic SSR, streaming and server routes. |
| Data sources | Which `load` reads cookies, auth, database or per-user values; which is static. |
| Dynamic params | `[slug]`, `[[optional]]`, `[...rest]` and whether `entries` can enumerate them for prerender. |
| Build output | `vite build` output: prerendered HTML files, server manifest, redirects. |
| Runtime evidence | Response headers, `curl` of the raw HTML, view-source, network waterfall, redirect chain. |
| Acceptance | The observable behavior that proves the mode is right (HTML present, no per-user leak, correct redirect). |

If Kit major or adapter is unknown, stop before recommending a mode.

## Workflow

1. **State the outcome.** e.g. "marketing pages are static HTML; the dashboard is per-request SSR; /admin is client-only".
2. **Build the matrix.** For every route: `ssr`, `csr`, `prerender`, `trailingSlash`, `config`, and where each is set.
3. **Classify each route.** Static content, per-request content, authenticated content, or client-only widget.
4. **Check constraints.** Adapter capabilities, cookies, dynamic params, build-time data availability, streaming support.
5. **Choose the mode per route** with a reason and a fallback (table below).
6. **Change the smallest option.** Prefer a route-level export over a global change.
7. **Verify with evidence.** Raw HTML, redirect chain, build artifacts, two-request isolation check, invalidation behavior.
8. **Report** the matrix, evidence, unverified assumptions and risk.

## The four options

| Option | Values | Default | Effect |
|---|---|---|---|
| `prerender` | `true`, `false`, `'auto'` | `false` | Generate HTML at build time. Also applies to `+server.js`. `'auto'` includes it in the manifest too. |
| `ssr` | `true`, `false` | `true` | Render component to HTML on the server. `false` sends an empty shell. |
| `csr` | `true`, `false` | `true` | Ship and run client JS. `false` ships no JS: no enhancement, native links, no HMR. |
| `trailingSlash` | `'never'`, `'always'`, `'ignore'` | `'never'` | Whether URLs keep a trailing slash; affects prerendered file layout. |

Rules and interactions:

- Options are exported from `+page.js`, `+page.server.js`, `+layout.js`, `+layout.server.js`, `+server.js`, and inherit from the root layout with child overrides.
- If both `ssr` and `csr` are `false`, nothing renders.
- `csr = false` means no JavaScript ships at all; forms cannot be progressively enhanced and links do full-page navigation.
- `ssr = false` is a client-rendered shell; it does not automatically mean SPA for the whole app unless set in the root layout.
- Prerender is safe only when two users hitting the route directly get the same content.
- `trailingSlash: 'always'` makes `/about` prerender to `about/index.html`; otherwise `about.html`. `'ignore'` is discouraged because relative paths differ and `/x` and `/x/` become separate URLs.
- `config` is adapter-specific; read the adapter's exported `Config` type.
- Defaults are version-dependent. Confirm them in the installed version's Page options documentation.

## Rendering-mode decisions

| Situation | Likely mode | Evidence to require |
|---|---|---|
| Marketing, docs, blog index with identical content | `prerender = true` | Same HTML for two requests; no cookies or per-user reads |
| Product page varying by params but cacheable | prerender known params, `prerender = 'auto'` or dynamic SSR for the rest | `entries` or crawlable links; adapter manifest |
| Dashboard, account, admin | `ssr = true`, `prerender = false` | Authorization in server load; no per-user data in build output |
| Authenticated admin with rich client widgets | SSR shell plus CSR, or `ssr = false` for a confined route | Adapter supports it; SEO not required |
| Purely static page with no JS need | `csr = false` | Works with JS disabled; no enhanced forms |
| SPA behind a static host | root `ssr = false` with `adapter-static` fallback | Fallback page configured; deep links work |
| Route that must never be indexed | not a rendering decision | `robots`, auth, headers |

Do not choose a mode by slogan ("SPA is faster"). Record the constraint that decides it.

## Streaming and data

- `load` may return promises; SvelteKit streams the resolved data where the adapter and setup support it. The page renders the shell first and fills streamed values as they resolve.
- `+layout.server.js` data is available to child pages; a slow layout load blocks what depends on it unless the child does not `await parent()`.
- A streamed promise must be handled in the template (`{#await}` or `$derived` with async support depending on the Svelte version).
- Errors thrown after streaming starts cannot change the already-sent status code; design for that.
- Serialization limits apply to streamed and non-streamed data alike.

## Errors and boundaries

- `error(status, message)` in `load` or actions routes to the nearest `+error.svelte`.
- An error in a `+layout` is caught by the parent's boundary, not its own.
- `+error.svelte` receives `page.status` and `page.error`; it can also use layout data from above the failure.
- `handleError` logs unexpected errors and returns a safe message; in Kit 3 it receives all errors and can influence the status code.
- Rendering errors during SSR can produce a different result from a client-only navigation; test both.

## Invalidation and dependency tracking

`load` reruns when:

- a `params` property it read changed;
- a `url` property it read changed (path, search, or specific `searchParams`);
- it called `await parent()` and the parent reran;
- it declared `depends('id')` or fetched a URL that was invalidated;
- `refreshAll()` was called.

Details:

- Server `load` never automatically depends on a fetched URL, to avoid leaking secrets to the client.
- Dependency tracking ends when the load function returns; reads inside nested promises are not tracked.
- `depends` identifiers must be URIs, e.g. `app:user` or a URL.
- `invalidate(url)` reruns loads depending on that URL or identifier; `refreshAll()` reruns everything (and does not reset `page.state`, unlike deprecated `invalidateAll`).
- After a mutation, either return fresh data from the action or invalidate the exact dependency. Blanket `refreshAll` hides the real dependency and costs latency.
- Rerunning `load` updates `data` in place; it does not recreate the component, so internal state persists.

## Correctness, security and operations

- **Never prerender per-user or authenticated content.** A prerendered page is served identically to everyone; a leaked session or record is a security incident.
- **Authorization is server-side.** Render mode does not authorize. `ssr = false` is not a security boundary.
- **Cookies require dynamic rendering.** A route that reads or sets cookies cannot be prerendered.
- **Trailing slashes are canonical URLs.** Pick one policy for SEO and redirects, and align the host and adapter.
- **Streaming and errors:** once headers are sent, status cannot change; handle late failures in the UI.
- **Build-time data is frozen.** Anything fetched during prerender is captured at build; re-check it is not time- or user-sensitive.
- **Adapter limits are real.** Static adapters cannot serve dynamic routes; some platforms limit streaming or long-running SSR.

Version-dependent advice: option defaults and inheritance, `prerender = 'auto'`, `$app/env` vs `$app/environment`, `refreshAll` vs `invalidateAll`, and adapter `config` shapes all depend on the installed Kit and adapter major.

## Failure modes and recovery

| Failure | Likely cause | Recovery |
|---|---|---|
| One user's data visible to another | Prerendered per-user route or shared cache | Set `prerender = false`, move reads to server load, add a two-request isolation test |
| Blank page, HTML shell only | `ssr = false` or a browser-only crash | Scope the option, guard browser code, check the server log |
| No interactivity | `csr = false` | Re-enable CSR unless the page is intentionally static |
| Redirect loop on trailing slash | Host rewrites against `trailingSlash` | Align host, adapter and option; choose one canonical form |
| Prerender build fails on dynamic param | Route has `[slug]` with no `entries` | Provide `entries` or make it dynamic |
| 404 on deep link with static adapter | No SPA fallback | Configure the fallback page or use SSR |
| Stale page after action | No invalidation | `invalidate` the dependency or return data |
| `load` reruns constantly | Broad `url` read or unnecessary `parent()` | Narrow reads; use `untrack` deliberately |
| Error page does not show | Boundary in the failing layout | Move `+error.svelte` up or fix the layout |
| Streamed section never appears | Unhandled promise or adapter without streaming | Handle it in the template; check adapter support |
| Blocked by unknown version/adapter | Missing evidence | Report `blocked` with what is needed |

## Verification and completion criteria

```bash
pnpm exec vite build                 # inspect prerendered output and manifest
curl -s http://localhost:3000/route  # raw HTML present or shell?
curl -sI http://localhost:3000/route # status, redirects, content-type
pnpm test                           # unit/component
pnpm exec playwright test           # navigation, no-JS, hydration
```

Task-specific evidence:

- two requests with different sessions return different data only where intended;
- a route marked prerender has an HTML artifact and does not read cookies;
- a redirect chain ends at the canonical URL;
- an invalidation test mutates data, calls `invalidate`, and observes updated UI;
- a no-JS request returns usable HTML.

Complete when:

- the option matrix is recorded with file and value;
- each mode has a stated reason, a constraint and a fallback;
- adapter compatibility is checked;
- per-user isolation and invalidation are verified or explicitly unverified;
- checks ran and results are reported;
- residual risk is listed.

## Related first-party skills

- `sveltekit` and `sveltekit-frontend`, `sveltekit-backend`, `sveltekit-deployment` for the family and adjacent concerns.
- `svelte` and `svelte-*` for runes, async, stores and component behavior in streamed sections.
- `frontend-performance` for measured loading behavior; `testing` for the test strategy.
- `devops-deployment` for caching, CDN and rollout once the rendering model is fixed.

## External recommendations

None. `catalog/external-skills.yaml` has no SvelteKit-specific entry; do not invent one. Use official documentation and project conventions.

## Sources

- SvelteKit Page options (prerender, ssr, csr, trailingSlash, config). https://svelte.dev/docs/kit/page-options (accessed 2026-12-08).
- SvelteKit Loading data (dependency tracking, invalidate, refreshAll, streaming). https://svelte.dev/docs/kit/load (accessed 2026-12-08).
- SvelteKit Migrating to v3. https://svelte.dev/docs/kit/migrating-to-sveltekit-3 (accessed 2026-12-08).

Versions and caveats are in [references/sources.md](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Route options](references/route-options.md) | Building the option matrix, deciding ssr/csr/trailingSlash, checking inheritance |
| [Prerender and static output](references/prerender-and-static.md) | Deciding what can be static, debugging prerender builds, adapter-static |
| [Streaming and errors](references/streaming-and-errors.md) | Promises from load, late errors, +error boundaries, layout data |
| [Invalidation and dependencies](references/invalidation-and-dependencies.md) | Stale data, over-rerunning loads, depends/invalidate/refreshAll |
| [Sources](references/sources.md) | Confirming a version, default or API with dated evidence |
