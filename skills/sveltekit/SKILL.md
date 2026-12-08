---
name: sveltekit
description: "Use for broad or mixed SvelteKit work that spans more than one concern: planning a full-stack feature across routing, data loading, rendering and deployment; reviewing a SvelteKit slice end to end; or deciding which SvelteKit capability applies. Acts as the family entry point: it discovers @sveltejs/kit, Svelte, Vite and adapter versions, maps the +page/+layout/+server structure and the SSR/prerender model, then selects the smallest useful set of children instead of loading all four."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: sveltekit
  category: full-stack
  kind: framework
---

# SvelteKit

## Purpose and activation

Plan and review SvelteKit work where routing, data loading, rendering, mutations and deployment meet. A rendering choice changes what authorization must re-check, a `load` boundary decides what reaches the browser, and the adapter decides which rendering modes are real. Fixing each concern locally produces an app that works in `dev` and fails or leaks in production.

The outcome is a scoped SvelteKit design or change with a recorded version and adapter, a route and data-flow map, the minimum set of `sveltekit-*` children plus cross-domain skills, one vertical slice covering loading, empty, error, unauthorized and success paths, and verification against the project's real toolchain.

Activate when:

- the request is broad ("build the account area", "review this feature") and no single SvelteKit concern owns it;
- routing, `load`, form actions, rendering modes, hooks and deployment interact;
- you must choose between prerender, SSR, CSR or a static/SPA adapter for a route;
- a feature crosses `+page`, `+layout` and `+server` files, or server and universal `load`;
- the same symptom could belong to data loading, rendering, hydration or the adapter.

Deactivate once the task resolves to one capability; load that child directly. Do not carry the family for a narrow bug.

## When not to use

- One route's `ssr`/`csr`/`prerender`/`trailingSlash` decision or invalidation behavior: use `sveltekit-rendering`.
- Layout and page composition, form enhancement, navigation or hydration in the UI: use `sveltekit-frontend`.
- `+server.js` endpoints, form actions, hooks, `locals` or server-only data: use `sveltekit-backend`.
- Adapters, environment variables, cookies in deployment or hosting constraints: use `sveltekit-deployment`.
- Svelte component contracts, runes, stores or reactivity: use `svelte` and its children.
- Generic layout, forms, feedback, accessibility or i18n method: use `frontend` and `frontend-*`.
- Test strategy, fixtures or CI design: use `testing`; the SvelteKit child only adapts the harness.
- Hosting, DNS, TLS or rollout mechanics: use `devops-*` and `networking-*`.
- A production incident is active: stabilize and roll back first, then return to design.

## Project discovery

Record evidence, not a memory of "current SvelteKit". Every version-dependent claim needs a discovery step and a fallback.

| Area | Evidence to collect |
|---|---|
| Kit version | `@sveltejs/kit` in `package.json` and the lockfile (`pnpm why @sveltejs/kit` or equivalent). Note prereleases, duplicates or a vendored copy. |
| Svelte version | `svelte` in `package.json` and lockfile; confirm the major (Svelte 5 runes vs legacy components) before naming component APIs. |
| Vite | `vite` and `@sveltejs/vite-plugin-svelte` versions; read `vite.config.*` for the `sveltekit()` plugin options. |
| Configuration | In SvelteKit 3, configuration lives in `vite.config.*` passed to `sveltekit()`; `svelte.config.js` is no longer supported. On 2.x it is still `svelte.config.js` (Vite-plugin configuration exists from 2.62). Record which applies. |
| Adapter | The configured adapter (`adapter-auto`, `adapter-node`, `adapter-static`, platform adapters) and its output directory. The adapter constrains which rendering modes work. |
| Routes | `src/routes/` tree: `+page`, `+layout`, `+server`, `+error`, route groups `(group)`, dynamic `[param]`, rest `[...rest]`, optional `[[param]]`, matchers. |
| Rendering | `ssr`/`csr`/`prerender`/`trailingSlash` exports on root and route files; `browser` guards; adapter constraints; whether the app is SPA, static or hybrid. |
| Data flow | `+page.js` vs `+page.server.js` load, `+layout` load, `await parent()`, `depends`/`invalidate`, form actions, `+server.js` endpoints, hooks. |
| Hooks and env | `hooks.server.js`/`hooks.client.js`, `handle`, `locals`, `handleError`; `$env/static/*`, `$env/dynamic/*`, `$app/env`. |
| Toolchain | TypeScript, package manager, Node version (Kit 3 requires Node >= 22.17), `svelte-check`, Vitest/Playwright, lint and the exact CI commands. |
| Acceptance | The observable outcome and the evidence that proves it: an interaction, a test, a build artifact, a rendered-HTML check. |

If the Kit major, adapter or rendering model cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** One or two sentences: what must be true for the user or operator, and how it will be observed.
2. **Discover the stack.** Complete the table above; capture a baseline check on the unmodified tree.
3. **Classify the work.** Greenfield feature, change to an existing route, review, version migration or incident. Name the single outcome that defines done.
4. **Map the request path.** URL → route files → `load` (layout then page) → authorization → render mode → adapter output. Mark only the boundaries the task changes.
5. **Select minimally.** Use the child table. Record why each child is needed and why each adjacent child is not.
6. **Plan one vertical slice.** Include loading, empty, error, unauthorized and success paths; decide where authorization runs.
7. **Decide under version constraints.** Prefer the project's existing convention. For a newer API, state the minimum version, interop with the current tree and the fallback.
8. **Verify and report.** Run project-native checks plus one task-specific scenario. Report evidence, unverified assumptions and residual risk.

## Routing, files and data flow

The route tree maps directories to URLs. A route can contain:

- `+page.svelte` (markup), `+page.js` (universal `load` and page options), `+page.server.js` (server `load` and `actions`);
- `+layout.svelte` plus `+layout.js`/`+layout.server.js`, whose `load` wraps child pages and whose options apply to children unless overridden;
- `+server.js` for HTTP endpoints (`GET`, `POST`, ...), `+error.svelte` for the nearest error boundary;
- `params` via `[slug]`, `[[optional]]`, `[...rest]` and `params` matchers declared in config.

Data flow:

- Universal `load` (`+page.js`) runs on the server during SSR and in the browser during hydration and client navigation; it runs only in the browser when `ssr = false`.
- Server `load` (`+page.server.js`) always runs on the server and can use private env, cookies and databases. It never automatically depends on a fetched URL, to avoid leaking secrets to the client.
- Layout and page loads run concurrently unless a child calls `await parent()`.
- Form actions live in `+page.server.js`; `fail(status, data)` returns validation errors with a 400–599 status.
- `depends('id')` and `invalidate('id')` or `refreshAll()` rerun loads that depend on a URL or custom identifier.

## SSR, CSR and prerender

| Mode | Default | Meaning | Where set |
|---|---|---|---|
| `prerender` | `false` | Render at build time to HTML. `true`, `false` or `'auto'`; also applies to `+server.js`. | `+layout*.js/.server.js`, `+page*.js/.server.js`, `+server.js` |
| `ssr` | `true` | Render the component on the server and send HTML, then hydrate. `false` sends an empty shell. | Same files |
| `csr` | `true` | Ship and run client JavaScript for hydration and navigation. `false` ships none: forms cannot be enhanced and links do full-page navigation. | Same files |

If both `ssr` and `csr` are `false`, nothing renders. Prerender a route only when two users hitting it directly get the same content. Options are inherited from the root layout and overridden by children. Exact defaults and interactions are version-dependent; confirm them against the installed version before relying on them.

## Child selection

All four children are independently selectable. Never require all of them.

| Child | Load when | Do not load when |
|---|---|---|
| `sveltekit-frontend` | Layout/page composition, load data in the UI, `use:enhance`, navigation/state, error boundaries or hydration shape the task. | The issue is server data, render mode or deployment. |
| `sveltekit-backend` | Endpoints, form actions, hooks, `locals`, cookies or server-only data shape the task. | The change is purely presentational or a render-mode flag. |
| `sveltekit-rendering` | `ssr`/`csr`/`prerender`/`trailingSlash`, streaming, invalidation or dependency tracking are central. | The rendering model is fixed and the question is UI or data shape. |
| `sveltekit-deployment` | Adapter choice, environment variables, Node/serverless output or deployment constraints are central. | The target is fixed and unchanged. |

## Cross-domain composition

Add a cross-domain skill only for a concern the task actually has:

- `svelte`/`svelte-*` for component contracts, runes, stores and reactivity; the SvelteKit child owns the Kit integration.
- `frontend`/`frontend-*` for layout, forms, feedback, accessibility and design-system method.
- `testing` for strategy, fixtures and CI; the SvelteKit child adapts the harness.
- `devops-*` for rollout, health checks and infrastructure; `sveltekit-deployment` owns the adapter.
- `typescript` for route, param and payload typing; `backend` for service design; `authentication-authorization` for policy beyond Kit placement.

A narrow slice loads one child and at most one or two adjacent skills.

## Correctness, security and operations

- **Server is the trust boundary.** Hiding UI is not authorization. Check authorization in `load` and every action or endpoint, return DTOs that omit internal fields, and never put request data in module-level mutable state.
- **One owner per value.** Do not copy `load` data into a store and keep both; derive from the owner or use the URL.
- **Render mode is a correctness property.** A route that reads cookies or per-user data must not be prerendered. Confirm `prerender` does not capture personalized output.
- **Hydration must match SSR.** Browser-only values, time, randomness and unstable ids need a deliberate strategy; guard `window`/`document` at import time.
- **Fail closed on forms.** Validate on the server, use `fail` for field errors, and re-check authorization inside each action.
- **Environment separation.** Static env is inlined at build; dynamic env is read at runtime. Never expose private env to the client bundle.
- **Respect adapter limits.** Streaming, cookies and long-running work differ by adapter and platform.

Version-dependent advice: configuration location (`svelte.config.js` vs `vite.config.js`), `#lib` versus `$lib`, `$app/env` versus `$app/environment`, `$app/state` versus the removed `$app/stores`, `refreshAll` versus deprecated `invalidateAll`, and adapter APIs all depend on the installed major. Confirm the version before relying on any of them.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| svelte.config.js ignored on Kit 3 | Move options into `sveltekit()` in `vite.config.*`; keep adapter and compiler options there. |
| Prerendered page shows one user's data | Mark the route `prerender = false`, move per-user reads into server `load`, and add a two-request check. |
| `ssr = false` set globally to fix one browser-only widget | Scope it to the route or guard the browser-only code; keep SSR elsewhere. |
| `load` runs twice or leaks secrets | Split universal and server load; keep private access in `+page.server.js`. |
| Stale UI after mutation | Use `invalidate`/`depends` or `refreshAll`, or return fresh data from the action; verify with a navigation test. |
| Auth check in `+layout.server.js` assumed on every request | Layout loads do not run on every client navigation; guard in `handle` or each protected server load. |
| Adapter mismatch (`adapter-static` with dynamic routes) | Choose an adapter that supports the rendering modes the app needs, or remove the dynamic dependency. |
| Mixed Svelte syntax generations | Check each component; convert whole components, not lines. |
| Over-composition | Return to the child table and justify each loaded skill by a concrete concern. |
| Blocked by unknown version, missing reproduction or absent authorization context | Report `blocked`, state the missing evidence and the smallest decision needed; do not present a guess as verified. |

## Verification and completion criteria

Run the project's own commands, not substitutes. Record exact commands and distinguish **passed**, **failed** and **not run**.

```bash
pnpm exec svelte-check --tsconfig ./tsconfig.json   # types, templates and a11y
pnpm exec vite build                                # adapter output
pnpm test                                           # unit/component runner
pnpm exec playwright test                           # if the project has E2E
```

Add one task-specific check: a rendered-HTML assertion for a prerendered route, a two-request isolation check for per-user data, a navigation test for invalidation, or a build-artifact inspection for the adapter.

Complete when:

- Kit, Svelte, Vite and adapter versions and the config location are recorded with evidence;
- the route and data-flow map and the touched rendering boundaries are explicit;
- selected and rejected children are justified;
- loading, empty, error, unauthorized and success paths are covered where they exist;
- authorization and secret handling are addressed at the server boundary;
- the relevant checks ran and their results are reported;
- unverified assumptions and residual risk are listed with a next check.

## Related first-party skills

Load on demand; none is mandatory.

- `sveltekit-frontend`, `sveltekit-backend`, `sveltekit-rendering`, `sveltekit-deployment` — the four children. Select with the table above.
- `svelte` and `svelte-*` — component, reactivity and testing details behind a SvelteKit route.
- `frontend` and `frontend-*` — shared UI, forms, feedback and accessibility method.
- `testing` and `testing-*` — test strategy, fixtures and CI.
- `devops-*` and `networking-*` — hosting, DNS, TLS and rollout.
- `typescript` — route, param and payload typing.
- `authentication-authorization` and `security` — policy and threat modeling beyond Kit placement.
- `software-engineering` — scoped-change, review and reporting discipline.

## External recommendations

None. `catalog/external-skills.yaml` lists no SvelteKit-specific external skill; do not invent one. Use the official SvelteKit documentation and the project's conventions. Any future recommendation must be optional, disabled by default, license-checked and never bundled.

## Sources

- SvelteKit documentation, including page options, loading data, form actions, routing and adapters. https://svelte.dev/docs/kit/introduction (accessed 2026-12-08).
- SvelteKit 3 migration guide (configuration move, `#lib`, `$app/env`, `refreshAll`). https://svelte.dev/docs/kit/migrating-to-sveltekit-3 (accessed 2026-12-08).
- `@sveltejs/kit` 3.5.1 and `svelte` 5.60.2 on the npm registry. https://registry.npmjs.org/@sveltejs%2Fkit (accessed 2026-12-08).

Exact versions, dates and caveats are in [references/sources.md](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Project discovery](references/project-discovery.md) | Establishing versions, config location, adapter and route inventory before advising |
| [Architecture and data flow](references/architecture-and-data-flow.md) | Mapping routes, load boundaries, actions and rendering modes for a feature |
| [Selection and composition](references/selection-and-composition.md) | Choosing children and cross-domain skills, or reviewing an over-composed plan |
| [Failure modes](references/failure-modes.md) | A SvelteKit failure needs a cause, a diagnostic and a recovery path |
| [Sources](references/sources.md) | Confirming which page or release supports a claim, or recording dated evidence |
