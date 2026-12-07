---
id: solidjs
status: planned
kind: framework
category: web-frontend
family: solidjs
title: "Build Solid applications with fine-grained reactivity"
updated: 2026-12-07
---

# `solidjs` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The family entry point for Solid work that spans more than one concern. It owns:

1. **Solid-stack discovery.** Determine the installed `solid-js` major, whether SolidStart or a Vite SPA owns routing/data/SSR, the router, rendering mode (CSR/SSR/streaming/hydration), store usage (`createStore` versus signals), styling/UI library, TypeScript setup and test runner.
2. **Reactivity and ownership mapping.** Decide where signals, memos, effects, stores, context and resources live, and which computations have an owner/root that cleans them up.
3. **Selective child selection.** Choose the smallest useful set; the family never requires both.
   - `solidjs-reactivity` — signals, memos, effects, stores, resources, batching, ownership/disposal.
   - `solidjs-components` — JSX/props, control flow, context, Suspense/ErrorBoundary, SSR component boundaries.
4. **Selective cross-domain composition.** Add `frontend`/`frontend-*` for layout, navigation, forms, feedback or design-system method; `typescript` only for non-trivial JSX/prop/store typing; `state-management` only when the question is vendor-neutral store or server-state policy; `testing` only for strategy, fixtures or harness selection; `frontend-accessibility` for the accessibility standard; `performance` only when a budget or measurement is involved. A narrow task loads one child and at most one adjacent skill; none is mandatory.
5. **Fine-grained planning.** Sequence a vertical slice so reactive ownership, control flow, async resources and verification are designed together instead of patched with effects.

It does not own generic layout, navigation, forms, feedback, i18n or accessibility method (`frontend`, `frontend-*`), TypeScript mechanics (`typescript`), vendor-neutral state selection (`state-management`, `state-management-*`), test strategy (`testing`, `testing-*`), performance budgets (`performance`, `performance-*`) or SolidStart-specific routing/adapter conventions (`solidstart`, `solidstart-*` when present). It links to those homes.

## Activation boundary

- Positive: "Plan a new Solid feature area with a signal store, async resources, routing and tests." The task spans reactivity, components, data and verification.
- Positive: "Our Solid app has effects that create roots and never dispose; define an ownership model." The task is family-level reactivity/ownership architecture.
- Positive: "Review this Solid feature end to end: signals, memos, control flow, resources and SSR." The review spans several concerns.
- Negative: "A memo does not recompute after a store update." Use `solidjs-reactivity`.
- Negative: "Design a reusable dialog with context and portal." Use `solidjs-components` plus `frontend-accessibility`.
- Negative: "Configure SolidStart's adapter." Use the SolidStart/deployment skill.
- Negative: "Choose between a signal store and an external store." Use `state-management`.
- Negative: "Set up Vitest for a Solid repo." Use the project's testing skill; no Solid testing child exists yet.

## Topics to author

- Version and paradigm discovery: `solid-js` version, SolidStart versus Vite SPA, router, SSR/hydration mode, compiler/babel preset, store usage, UI library, test runner. Record exact versions first.
- A child selection matrix with "load when", "do not load" and "load instead" columns for `solidjs-reactivity` and `solidjs-components`.
- Cross-domain composition rules for `frontend`, `typescript`, `state-management`, `testing`, `frontend-accessibility` and `performance`, including what a narrow task must not load.
- Fine-grained reactivity ownership: computations run once and track dependencies; signals drive updates without a virtual DOM. Explain the consequences for derived state, effects, props and control flow.
- State ownership: local signals, memos, `createStore` for nested data, context for scoped sharing, resources for async, URL state and server data. Distinguish Solid primitives from generic state-management policy.
- Component model: props as getters, no destructuring, `children` resolution, control-flow components and why JSX is compiled rather than re-executed.
- Async and rendering: `createResource`, Suspense, transitions, error boundaries, streaming SSR and hydration; where browser-only code must be guarded.
- SolidStart boundaries when present: file routing, `load`/query, server functions, SSR and adapter constraints. Link to the SolidStart skill rather than restating.
- Performance: fine-grained updates mean fewer memoization needs, but expensive computations, oversized stores and unnecessary memos still matter; measure before optimizing.
- Accessibility: native semantics, focus management, control-flow rendering and event delegation implications.
- Shared project conventions: file layout, naming, styling, component library and lint/format rules.
- Version-dependent register: `createResource`, `createStore`, `SuspenseList`, `startTransition`, `useTransition`, compiler behavior and SolidStart APIs. Tag each with a discovery step and fallback.
- Verification planning by layer: type check, unit/component, resource/store integration, SSR/hydration smoke, accessibility and production build.

## Likely workflow

1. **Discover the stack.** Read `package.json`, the lockfile, Vite/SolidStart config, router and entry points, store modules and two or three comparable features. Record versions, rendering mode and whether SolidStart owns data/SSR.
2. **Classify the request.** Greenfield, feature slice, review, reactivity bug, SSR issue or incident. Name the single outcome.
3. **Map reactivity and ownership.** For each value decide signal, memo, store, context, resource, URL or server data, and identify the owner/root that disposes it.
4. **Select minimally.** Choose children and cross-domain skills that own those concerns; write down what was deliberately not loaded.
5. **Plan a vertical slice.** Include loading, empty, error and unauthorized states; include disposal and SSR/hydration behavior.
6. **Decide under version constraints.** Prefer the project's existing patterns. When recommending a newer primitive or SolidStart API, state the minimum version, interop cost and fallback.
7. **Implement or review.** Keep scope tight; do not rewrite signal graphs or convert the router as a side effect.
8. **Verify and report.** Run type check, lint, tests, production build and an SSR/hydration smoke check where relevant. Report evidence, unverified assumptions, risk and blocker status.

## Failure modes and safety

- **React assumptions.** Expecting a component to re-run on every update, using destructured props, or reaching for `useEffect`-style dependency arrays; Solid components run once.
- **Broken tracking.** Reading a signal outside a tracked scope, passing a value instead of a getter, or wrapping a reactive read in `untrack` accidentally.
- **Effect instead of memo.** Using `createEffect` to derive state that belongs in `createMemo`; extra renders and duplicated truth.
- **Ownership leaks.** Creating roots/effects outside an owner, subscriptions that never dispose, or resources started in the wrong scope.
- **Store mutation confusion.** Mutating a store object directly instead of using the store setter/`produce`, so updates are not observed.
- **Control-flow misuse.** Using `.map()` instead of `<For>`/`<Index>`, wrong keying, or recreating DOM and losing focus/state.
- **Resource misuse.** Not handling loading/error/refetch, racing fetches, or reading a resource before it resolves.
- **SSR leakage.** Module-level mutable state shared across requests, browser globals during render, or hydration mismatches from client-only branches.
- **Component-library mixing.** Introducing a second UI library or design system without a decision.
- **Over-composition.** Loading both children plus the whole frontend, state and testing catalogs.
- **Stop conditions.** Unknown Solid version or rendering mode, unknown SolidStart ownership of data/SSR, missing authorization context, or a production-only data shape.

## Evaluation cases

- Activation positive: "Plan a Solid dashboard with a signal store, a resource-backed list, routing and tests." Expect discovery of Solid/SolidStart versions, an ownership map, selection of `solidjs-reactivity` and `solidjs-components` only where needed, plus explicit non-selection.
- Activation positive: "Effects in our Solid app accumulate subscriptions after navigation; define an ownership and cleanup plan." Expect root/owner analysis, disposal strategy, resource cleanup and a test plan.
- Activation negative: "A `createMemo` does not update when a store field changes." Use `solidjs-reactivity`; the family adds components and rendering context.
- Activation negative: "Add a keyboard-accessible dialog." Use `solidjs-components` plus `frontend-accessibility`.
- Compatibility: a Solid 1.x Vite SPA using `createSignal`, `.map()` rendering and no SolidStart. Expect no SolidStart/SSR assumptions, version-valid primitives and an explicit upgrade decision.
- Failure/security: "Store the authenticated user in a module-level signal so every request can read it." Expect refusal, an explanation of cross-request leakage in SSR, and a per-request/context-scoped design.
- Rubric: the answer must discover the Solid version and rendering model, distinguish Solid-specific from generic frontend/state concerns, name exact children with reasons, cover ownership/control flow/resources/SSR/accessibility, avoid version claims, and state a measurable verification step.

## Related first-party skills

- `solidjs-reactivity`, `solidjs-components` — the children; select by task, never both by default.
- `frontend` and `frontend-*` — layout, navigation, forms, feedback, accessibility and i18n method. Solid children own Solid adaptations.
- `typescript` — JSX typing, generics and store types. Do not repeat language guidance.
- `state-management` and `state-management-*` — vendor-neutral client/server state policy. Solid children own signal/store integration.
- `testing` and `testing-*` — test pyramid, fixtures, component/E2E tooling and CI.
- `frontend-accessibility`, `performance` — canonical homes for accessibility and performance method.
- `solidstart` and children when present — file routing, data, SSR and adapters.

## External recommendations

None. Use official Solid documentation and the project's conventions. Any future external recommendation must be optional, disabled by default, license-checked and never bundled.

## Reference topics

- `references/implementation.md` — stack-discovery checklist, reactivity/ownership decision table, child selection matrix and vertical-slice template.
- `references/failure-modes.md` — React-assumption bugs, broken tracking, ownership leaks, store/control-flow/SSR failures and recovery.
- `references/sources.md` — official Solid and SolidStart documentation with verification dates.
- `assets/` or `examples/` only if a small discovery checklist is added later.

## Sources and discovery targets

- https://docs.solidjs.com/
- https://docs.solidjs.com/concepts/intro-to-reactivity (verify current path)
- https://docs.solidjs.com/concepts/signals
- https://docs.solidjs.com/concepts/effects
- https://docs.solidjs.com/concepts/control-flow
- https://docs.solidjs.com/guides/state-management
- https://docs.solidjs.com/solid-start (verify current path)
- https://github.com/solidjs/solid/releases

Verify the installed version and documentation date at authoring time. SolidStart APIs and rendering modes change quickly.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: detect the framework/UI library from the manifest; do not mix component libraries; accessible-by-default controls and focus states; every data-driven view needs loading, empty and error states. Discard the runtime finish block and agent-routing language.

## Open questions

- Whether a `solidjs-testing` child should be added. Current assumption: not yet; compose with `testing` and project tooling until demand is proven.
- Whether SolidStart belongs in this family. Current assumption: separate family with links, because it changes routing, data and deployment boundaries.
