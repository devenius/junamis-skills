---
name: frontend-architecture
description: "Use when deciding or reviewing frontend structure: component and feature boundaries, folder layout, public module contracts, rendering mode, server/client placement, or dependency direction. Applies to new applications and incremental refactors of an existing React, Vue, Angular, Svelte, Solid or framework-agnostic codebase."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: frontend
  category: web-frontend
  kind: capability
---

# Frontend architecture

## Purpose and activation

Decide where code belongs and which way dependencies point so that a frontend can change without every feature knowing every other feature. The deliverable is a small set of enforceable boundaries: module map, public surfaces, rendering ownership and dependency rules, plus a migration slice that can be verified.

Activate when:

- a feature folder, layer structure or route-colocated structure is being chosen;
- imports cross feature boundaries, a shared folder has become a dumping ground, or circular dependencies exist;
- a framework migration or rendering change (client to server, pages to app router, SPA to SSR) alters where data and secrets live;
- several teams need ownership boundaries in one frontend or monorepo;
- a review asks whether the current structure will scale without naming a specific UI defect.

## When not to use

- A single component API or variant question: use `frontend-components`.
- Grid, flex, breakpoint or overflow work: use `frontend-layout`.
- State ownership or data-fetching mechanics inside an agreed boundary: use `frontend-state` or `frontend-data-fetching`.
- Framework-specific routing, rendering APIs or build configuration: load the matching framework skill (`react` is ready; `vue`, `angular`, `svelte` and `solidjs` are planned) after fixing the architecture intent.
- Backend service boundaries, API contracts or database ownership: use `software-architecture`, `api-design` or the database family.
- A visual redesign with no structural change: use `ui-ux-design` (planned).

## Project discovery

| Area | Evidence to collect |
|---|---|
| Framework and version | Framework, major version, language, compiler and meta-framework. Read the manifest and lockfile. |
| Rendering model | Per route: client, server, static, streaming, islands or hybrid. Where hydration starts and ends. |
| Route tree | Route definitions, layouts, loading/error boundaries, guards, redirects and deep-link rules. |
| Current structure | Top-level folders, feature/route folders, shared modules, path aliases, package boundaries. |
| Dependency graph | Actual imports, cycles, cross-feature edges, barrel files, dynamic imports and bundle entry points. |
| State and data | Which module owns server data, cache, URL state, shared state and derived values. |
| Server-only code | Configuration, secrets, database clients, privileged SDKs and their import paths. |
| Build and checks | Type-check, lint, import-boundary rules, tests, bundle analysis and CI gates. |
| Ownership | Team or maintainer per area, review rules, expected change frequency. |
| Acceptance | The structural property to achieve: zero cycles, no cross-feature internals, smaller entry bundle, safe server boundary. |

Do not infer the architecture from folder names alone. Trace real imports and route entry points.

## Workflow

1. **State the structural outcome.** Examples: "checkout can change without importing billing internals"; "no server-only module reaches the client bundle"; "the route tree owns composition and features expose one public entry".
2. **Map the current graph.** List routes, features, shared modules and their imports. Use the project's graph tool or a one-off scan; do not rely on memory.
3. **Choose the slicing axis.** Organize by feature or route when change is localized and ownership is clear. Organize by technical layer only when the app is genuinely small or the framework enforces it. Record the reason.
4. **Define module contracts.** Each feature exposes a small public surface (components, hooks/composables/services, types) and keeps internals private. Prefer explicit exports over broad barrels that re-export everything.
5. **Set dependency direction.** Application/route layer may import features; features may import shared and UI primitives; shared and primitives must not import features. Cross-feature collaboration goes through the app layer, a shared contract, or an explicit event/command interface.
6. **Assign rendering and data ownership.** Decide per route whether data is fetched on the server, at build time or in the client, and which module owns each request. Keep secrets and privileged clients behind the server boundary.
7. **Place shared code deliberately.** Promote code only when at least two real consumers need the same contract. Shared code must be domain-neutral; a shared module that knows a feature name is a leak.
8. **Enforce mechanically.** Add import restrictions, cycle detection, alias rules and a CI check. A boundary that exists only in a document will decay.
9. **Migrate in slices.** Use an expand/move/contract sequence: create the new entry, move one consumer, verify, then remove the old path. Never combine a whole-tree move with behavior changes.
10. **Verify and report.** Show the graph before and after, the build and type-check result, the bundle delta if relevant, and the remaining exceptions.

### Decision points

- **Feature folders or technical layers?** Features scale with teams and change; layers scale with framework conventions and very small apps. Hybrid is acceptable if the dependency rule is explicit.
- **Route folder or central feature?** Colocate when the route is the feature. Centralize when several routes share the same domain capability.
- **Workspace package or source folder?** A package buys independent versioning and enforcement at the cost of build complexity. Use a folder until a real independent consumer exists.
- **Server or client?** Put data access, authorization and secrets on the server. Put event handlers, browser APIs and local interaction on the client. Confirm the installed framework's exact directive or boundary mechanism.
- **Duplicate or share?** Duplicate two small, diverging pieces before inventing a generic abstraction. Share when the contract and change cadence are genuinely the same.
- **Big-bang or strangler?** Prefer a route-by-route or feature-by-feature migration with both paths working during the transition.

## Architecture rules

- Dependencies point toward stable, lower-level modules. A cycle is a defect even when the bundler tolerates it.
- A feature's internals are private. Other features import its public entry, never a deep path.
- Shared/UI primitives contain no product rules, data fetching or feature-specific copy.
- Route entries compose; they do not accumulate business logic.
- Server-only modules are marked and enforced by the build, not by naming convention alone.
- Props and serialized payloads crossing a server/client boundary must be serializable and minimal.
- Environment variables reach the client only through the framework's explicit public mechanism; everything else stays server-side.
- Every exception to the dependency rule is listed with an owner and a removal condition.

## Correctness, security and operations

**Correctness**

- Hydration requires the server and client to produce the same initial markup. Time, randomness, locale, viewport and browser-only state must not change the first render.
- Streaming and suspense boundaries change error and loading behavior; test them as real states, not only as build output.
- Dynamic imports must preserve route-level error handling and loading feedback.

**Security**

- A client boundary is a trust boundary. Never pass secrets, private tokens or privileged configuration into client props, serialized state or public environment variables.
- Authorization belongs on the server even when the route is hidden or the component is not rendered.
- Validate and encode data at the boundary; architecture does not replace output escaping or a sanitizer.
- Treat generated clients and third-party scripts as supply-chain surfaces with review and integrity controls.

**Performance**

- The initial bundle should contain the route's critical interaction, not every feature reachable from the app shell.
- Measure the production build before and after a structural change. A cleaner graph that increases the entry bundle is a regression.
- Watch barrel files: they can defeat tree-shaking and create unintended dependency edges.
- Lazy-load by route or heavy interaction, not by arbitrary component size.

**Maintainability**

- Name modules by the capability they own, not by the framework artifact they contain.
- Keep one reason to change per module. A file that imports routing, data, formatting and UI concerns is a boundary failure.
- Colocate tests and stories with the unit they describe unless the project already centralizes them.
- Document the rule where contributors will see it, and enforce it where they cannot ignore it.

Version-dependent advice: server/client directives, route conventions, module resolution and hydration behavior differ by framework and major version. Verify against the installed version before applying an example.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Circular dependency | Identify the smallest edge that closes the cycle; move the shared contract down or invert the dependency. Do not silence the checker. |
| God `shared/` folder | Move feature-specific code back; keep shared domain-neutral. Require two real consumers before promotion. |
| Server code in the client bundle | Remove the import, mark the module server-only, rotate any exposed secret, and add a build-time guard. |
| Hydration mismatch | Diff server and client markup for time, random IDs, locale, viewport and stored state; make the first render deterministic. |
| Broad barrel exports | Replace with explicit public entries; re-check cycle and bundle results. |
| Big-bang restructure | Stop, restore a working slice, and migrate one consumer at a time with behavior unchanged. |
| Architecture astronautics | Return to the acceptance property; remove abstractions that no current consumer needs. |
| Boundary documented but unenforced | Add the lint/import/CI rule in the same change, or record the boundary as aspirational rather than done. |

If a graph tool or build is unavailable, report the structural change as unverified and give the exact command needed.

## Verification and completion criteria

Complete when:

- the module map and allowed dependency direction are written and match the code;
- cycle and cross-boundary checks pass with the project's tools (for example `npx madge --circular src`, `npx depcruise src`, or the configured ESLint boundary rules);
- type-check, lint, build and relevant tests pass, or failures are shown to predate the change;
- the production entry bundle is measured when bundle size is part of the acceptance criteria;
- server-only code is absent from client output, confirmed by the build or a bundle inspection;
- every remaining exception has an owner and a removal condition.

Evidence must name the command and the observed result. A diagram without an enforcement check is a proposal, not a completed architecture change.

## Related first-party skills

Load only what the task needs.

- `frontend`: family context and cross-cutting UI rules.
- `frontend-components`, `frontend-layout`, `frontend-accessibility`: when the boundary change also changes a component contract, layout or interaction.
- `frontend-state` and `frontend-data-fetching`: when ownership of state or data is the actual question. `frontend-navigation` (planned): when routes are the actual question.
- `react`: framework-specific routing, rendering and module conventions. `vue`, `angular`, `svelte` and `solidjs` (planned): the same concerns for those frameworks.
- `performance`: measurement method and budgets for bundle or rendering changes.
- `security`: threat modeling, authorization and secret handling beyond the client boundary.
- `testing` (planned): test-level selection for the migrated slice.
- `software-architecture`: service and system boundaries above the frontend.
- `software-engineering`: risk classification, baseline and scoped-change discipline.

## External recommendations

None. Architecture decisions depend on the project's own stack, ownership and change history; an external style guide would add opinion without repository context.

## Sources

- MDN, *JavaScript frameworks and libraries*, last modified 2026-08-13. Accessed 2026-12-07.
- web.dev, *Rendering on the web*, last updated 2026-01-05. Accessed 2026-12-07.
- Martin Fowler, *PresentationDomainDataLayering*, 26 August 2015. Accessed 2026-12-07.
- WHATWG, *HTML Living Standard*, accessed 2026-12-07.
- W3C, *WCAG 2.2*, W3C Recommendation 12 December 2024; WAI, *Quick Reference*, updated 22 September 2025. Accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Boundaries and dependencies](references/boundaries-and-dependencies.md) | Choosing a slicing model, writing module contracts, or adding enforcement |
| [Rendering and hydration](references/rendering-and-hydration.md) | Deciding server/client/static rendering or diagnosing a hydration mismatch |
| [Failure modes](references/failure-modes.md) | A cycle, leak, god module or failed migration needs diagnosis and recovery |
| [Sources](references/sources.md) | Checking the exact source and date behind a claim |
