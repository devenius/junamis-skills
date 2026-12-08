---
name: tanstack-start
description: "Use for broad or mixed TanStack Start work that spans more than one concern: planning a feature across routing, rendering and server functions; choosing between SSR, SPA, selective SSR and data-only rendering; reviewing a Start app end to end; or deciding which Start capability applies. Acts as the family entry point, discovers the installed Start, Router, Vite and React versions first, then selects the smallest useful set of children instead of loading all three."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: tanstack-start
  category: full-stack
  kind: framework
---

# TanStack Start

## Purpose and activation

Plan and review TanStack Start work at the level where routing, rendering and server boundaries meet. TanStack Start is a full-stack React (and Solid) framework built on TanStack Router and a bundler, adding full-document SSR, streaming, server functions, server routes, middleware and end-to-end type safety.

The outcome is a scoped Start design or change with a named rendering mode, an explicit route/loader/server ownership map, the minimum set of Start capabilities, one vertical slice including loading, empty, error, unauthorized and success paths, and verification against the project's real toolchain.

Activate when:

- a request names TanStack Start but not a specific concern ("build the settings area", "our Start app is hard to change");
- several concerns interact (routes, loaders, server functions, SSR/hydration, deployment);
- you must choose between SPA mode, default SSR, selective SSR or data-only rendering;
- you are reviewing an existing Start feature before release;
- the same symptom could belong to routing, rendering or server code.

Deactivate once the task resolves to one capability; load that child directly. Do not carry the family for a narrow loader bug.

## When not to use

- File routes, route tree, layouts, params/search validation, loaders or navigation are the subject: use `tanstack-start-routing`.
- SSR, streaming, hydration, client-only boundaries or route-level rendering decisions are the subject: use `tanstack-start-rendering`.
- Server functions, middleware, request context, cookies/sessions or API route boundaries are the subject: use `tanstack-start-server`.
- Generic React mechanics (hooks, components, state, rendering) belong to `react` and its children; Start owns the framework adaptations, not React itself.
- Vite plugin, bundler or dev-server configuration belongs to `vite`.
- Generic layout, navigation, forms, feedback or accessibility method belongs to `frontend` and `frontend-*`.
- Deployment pipeline, infrastructure and hosting verification belong to `devops*`.
- TanStack Router used without Start is out of scope; use Router documentation directly.

## Project discovery

Establish these before giving version-specific advice. Record evidence, not a memory of "current Start".

| Area | Evidence to collect |
|---|---|
| Start version | `node -p "require('@tanstack/react-start/package.json').version"`; confirm the resolved version with `pnpm why @tanstack/react-start` (or the package-manager equivalent) and the lockfile. Note prerelease, canary or duplicated copies. |
| Router version | `node -p "require('@tanstack/react-router/package.json').version"`; Start depends on Router, so a mismatch between declared and resolved copies changes APIs. |
| Server core | Resolved `@tanstack/start-server-core` version; check it is at or above the patched floor for known advisories (see `references/sources.md`). |
| React and runtime | React and React DOM majors, Node version, package manager. Start declares a Node engine floor and a Vite peer range; the installed versions are authoritative. |
| Bundler | `vite.config.*` with the `tanstackStart()` plugin, or an Rsbuild config. Record the Vite or Rsbuild major; Start's Vite integration is version-coupled. |
| Rendering mode | Default SSR, SPA mode (`spa.enabled`), per-route `ssr` options or `defaultSsr` in `src/start.ts`. Look for `ssr: false` and `'data-only'`. |
| App structure | `src/routes`, generated `routeTree.gen.ts`, `src/start.ts`, `src/server.ts`, `src/client.ts`, `src/router.tsx` and the root route. |
| Server surface | `createServerFn` usage, `server.handlers`, middleware, `src/start.ts` global middleware, CSRF configuration. |
| Data layer | Router loader cache, TanStack Query, external stores, form library and the existing source of truth for filters, pagination and session data. |
| Deployment | Host adapter or runtime target (Node, Workers-style edge, static CDN), build output and the redirect/rewrite rules. |
| Conventions | Feature layout, naming, import boundaries, generated types, lint rules and the two or three nearest existing routes. |
| Acceptance | The observable outcome and the evidence that proves it: a recorded navigation, a passing test, a production build, a hydration smoke check. |

If the Start major, bundler or rendering mode cannot be established, stop before recommending APIs. Report the missing evidence instead of guessing.

## Workflow

1. **State the outcome.** One or two sentences: what must be true for the user, and how it will be observed.
2. **Discover the stack.** Complete the table above. Capture a baseline check result on the unmodified tree.
3. **Classify the work.** Greenfield feature, change to an existing feature, review, migration or incident. Name the single outcome that defines done.
4. **Bound the concern.** Decide whether this is routing, rendering, server or a genuine cross-cutting design. Name what each adjacent skill owns.
5. **Select minimally.** Use the child table below. For each child, record why it is needed; for each adjacent child, record why it is not. A narrow task loads one child and at most one cross-domain skill.
6. **Map ownership.** For each piece of data, name the owner and lifetime: route loader cache, server function result, TanStack Query entry, URL/search params, form state or component state. Mark the server/client and render boundaries the change touches.
7. **Plan one vertical slice.** Include loading, empty, error, unauthorized and success paths; include the navigation or mutation that proves the design.
8. **Decide under project constraints.** Prefer the existing convention. When recommending a newer API, state the minimum version, migration cost, interop with the current tree and fallback.
9. **Implement or review, then verify.** Keep the change scoped. Run project-native type, lint, test and build commands plus one task-specific scenario. Report evidence, unverified assumptions and residual risk.

### Child selection

All three children are independently selectable. Never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `tanstack-start-routing` | File route structure, route tree, layouts, path/search params, loaders, navigation or route type safety shape the task. | The issue is server data or a rendering boundary rather than the route contract. | `tanstack-start-server`, `tanstack-start-rendering` |
| `tanstack-start-rendering` | SSR/SPA/selective SSR choice, streaming, hydration, client-only boundaries or deployment rendering compatibility is central. | The app is a plain client SPA with no hydration or server-render concern. | `tanstack-start-routing` |
| `tanstack-start-server` | Server functions, validation, authorization, serialization, middleware, request context, cookies/sessions or server routes are central. | The task is purely route structure or purely rendering strategy. | `tanstack-start-routing`, `tanstack-start-rendering` |

### Cross-domain composition

Add a cross-domain skill only for a concern the task actually has:

- `react` / `react-*` for hooks, component API, state ownership or React rendering mechanics. Start owns framework adaptations, not React.
- `vite` for plugin order, aliases, env handling, dev server or build configuration.
- `frontend` / `frontend-*` for layout, navigation, forms, feedback or accessibility method.
- `typescript` for non-trivial route, loader, server function or context typing.
- `state-management` when the question is vendor-neutral store or server-state choice; Start owns the integration.
- `testing` for strategy, fixtures, mocking policy or CI; Start owns the framework-specific harness.
- `security` when authorization, untrusted input, secrets or a new dependency crosses the design.
- `devops*` when deployment, runtime or infrastructure is the real subject.

A narrow task loads one child and at most one adjacent skill. Loading the whole React, frontend and testing catalogs produces contradictory advice and hides the decision.

## Correctness, security and operations

- **Discover before advising.** Start 1.x is a moving 1.x line: package versions are independently released and Router, Start, server core and the Vite plugin can drift. Confirm resolved versions before naming an API or option.
- **The client is not a trust boundary.** Server functions and server routes are reachable independently of the route that renders them. Enforce authorization in the handler or middleware that touches private data; `beforeLoad` guards are route UX, not data authorization.
- **Respect the rendering mode.** Do not give default-SSR advice to an SPA-mode app, and do not assume selective SSR, streaming or RSC exists because current documentation describes it. React Server Components are experimental in Start 1.x.
- **Serialization crosses the network.** Server function inputs and outputs must be serializable; the default strict mode enforces this at the type level. Return a DTO that omits internal fields instead of a database row.
- **Same-origin by default.** Server functions are same-origin RPC endpoints. Keep CSRF protection configured, and use server routes for intentionally public or cross-origin APIs.
- **Cache by identity.** `public` cache headers on a response that reads a session, cookie or auth header can replay one user's data to another. Use `private` or `no-store` for authenticated responses.
- **Hydration is a correctness property.** Server and first client render must match. Browser-only values, time, randomness and unstable markup need a deliberate strategy, not a suppression.
- **Measure before optimizing.** The router loader cache, TanStack Query and server function waterfalls solve different problems. Profile before adding caching layers.

Version-dependent advice: `ssr: 'data-only'`, functional `ssr`, `defaultSsr`, SPA shell generation, server route handlers, middleware types, `strict` serialization options and CSRF defaults all depend on the installed 1.x versions. Confirm them against the project and the documentation for that version.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Wrong paradigm (SPA advice for an SSR app, or assuming RSC exists) | Re-run discovery from config and entry points; restate the rendering mode before changing code |
| Version fiction (API from memory, canary presented as stable) | Check the resolved package versions and the matching docs; downgrade the recommendation or state the upgrade prerequisite |
| Family sprawl (all three children plus React and frontend) | Return to the selection table and justify each loaded skill by a concrete concern |
| Authorization in the wrong layer (hidden UI treated as security) | Move the check into the server function or server route; add a negative test |
| Ownership duplication (loader cache and TanStack Query both own the same data) | Name one owner, delete the copy, and document the invalidation path |
| Hydration mismatch (browser-only value on first render) | Make server and client output identical, defer browser-only work, or use the appropriate client-only boundary |
| Deploy-target mismatch (Node-only API on an edge runtime, missing SPA rewrites) | Check the runtime and redirect rules; move the code or fix the deployment configuration |
| Blocked by unknown version, missing reproduction or production-only data | Report `blocked`, state the missing evidence and the smallest decision needed; do not present a conditional guess as verified |

## Verification and completion criteria

Run the project's own commands, not substitutes. Record exact commands and distinguish **passed**, **failed** and **not run**.

Typical evidence, adjusted to the discovered toolchain:

```bash
pnpm exec tsc --noEmit        # or the project's type-check command
pnpm exec eslint .           # or the project's lint command
pnpm test                    # or the project's test runner
pnpm build                   # production Start build
```

Add the task-specific check: a route-level test for the navigation, a server function test for the authorization branch, an SSR or hydration smoke check, or a deployment-preview check when rendering mode changes.

Complete when:

- the Start, Router, server core, Vite and React versions and the rendering mode are recorded with evidence;
- the route/loader/server ownership map and touched boundaries are explicit;
- selected children and deliberately rejected children are justified;
- loading, empty, error, unauthorized and success paths are covered where they exist;
- authorization, serialization and caching implications are addressed, not deferred silently;
- the relevant checks ran and their results are reported;
- unverified assumptions and residual risk are listed with a next check.

## Related first-party skills

Load on demand; none is mandatory.

- `tanstack-start-routing`, `tanstack-start-server`, `tanstack-start-rendering` — the three children. Select with the table above.
- `react` and `react-*` — React mechanics and rendering. Start owns the framework adaptation.
- `vite` — bundler and dev-server configuration.
- `frontend` and `frontend-*` — shared UI, navigation, forms and accessibility method.
- `typescript` — route, loader and server typing mechanics.
- `state-management` — vendor-neutral store and server-state selection.
- `testing` — test strategy, fixtures and CI.
- `security` — authorization, untrusted content, secrets and dependency risk.
- `backend` and `devops*` when API design or deployment is the dominant concern.

## External recommendations

None. No verified external skill in `catalog/external-skills.yaml` applies specifically to TanStack Start. Use official TanStack documentation and first-party guidance.

## Sources

Primary sources were opened on 2026-12-08; versions and caveats are recorded in `references/sources.md`.

- TanStack Start documentation, "Overview": full-stack model, Router and Vite/Rsbuild dependencies, SSR, streaming, server functions, server routes, middleware, RSC experimental.
- TanStack Start documentation, "Server Functions", "Middleware", "Server Routes", "Selective SSR" and "SPA mode".
- TanStack Router documentation, "File-Based Routing", "Search Params" and "Data Loading".
- npm registry metadata for `@tanstack/react-start` and `@tanstack/react-router`.
- TanStack blog, "TanStack Start 1.0 is Stable" and the CVE-2026-102989 security update.

The project's installed versions and lockfile are authoritative for what applies.

## Reference map

| File | Load when |
|---|---|
| [Family selection](references/family-selection.md) | Choosing between the three children and deciding which cross-domain skills to compose |
| [Implementation guide](references/implementation.md) | Running stack discovery, mapping ownership, planning a vertical slice or checking the version register |
| [Failure modes](references/failure-modes.md) | A rendering, routing, server-boundary or deployment failure needs a cause and recovery path |
| [Sources](references/sources.md) | Verifying which Start page, release note or version supports a claim, or recording dated evidence |
