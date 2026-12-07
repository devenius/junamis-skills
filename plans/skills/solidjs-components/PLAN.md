---
id: solidjs-components
status: planned
kind: capability
category: web-frontend
family: solidjs
title: "Build Solid applications with fine-grained reactivity: control flow, context, resources and error boundaries"
updated: 2026-12-07
---

# `solidjs-components` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own Solid component construction and composition: JSX compiled once, prop getters, `children`, control-flow components (`Show`, `For`, `Index`, `Switch`/`Match`, `Dynamic`, `Portal`), context, `Suspense`, `ErrorBoundary`, resource rendering and SSR/hydration boundaries. It owns how a Solid component is shaped and how the reactive graph meets the DOM.

It does not own signal/memo/effect/store/resource mechanics (`solidjs-reactivity`), SolidStart routing/data (`solidjs` family plus SolidStart skill), test harness setup (`testing`) or generic design-system, form, layout and accessibility method (`frontend-*`). It covers Solid-specific expression and links out.

## Activation boundary

- Positive: "Design a Solid `DataTable` with lazy rows, `<For>`/`<Index>`, an empty state and a custom cell render prop." The task is Solid component and control-flow design.
- Positive: "A component destructures props and stops updating; fix the prop contract without losing reactivity." The task is Solid prop access.
- Positive: "Add a context provider for a compound Tabs component and an ErrorBoundary around a widget." The task is composition and boundaries.
- Positive: "A resource-backed panel suspends the whole page; place Suspense and error boundaries correctly." The task is async component boundaries.
- Negative: "A memo does not recompute." Use `solidjs-reactivity`.
- Negative: "The SolidStart route does not load data." Use the SolidStart skill.
- Negative: "Write tests for the component." Use `testing` and project tooling.
- Negative: "Make the dialog keyboard accessible." Use `frontend-accessibility` with this capability for Solid wiring.

## Topics to author

- Component model: a Solid component runs once; JSX compiles to DOM instructions; props are getters. Explain why re-execution assumptions from React do not apply.
- Props: typed props, defaults via `mergeProps`, `splitProps`, rest props, getter access, avoiding destructuring, and `children` resolution.
- Control flow: `<Show>` with fallback, `<For>` keyed by item identity, `<Index>` keyed by index, `<Switch>`/`<Match>`, `<Dynamic>`, `<Portal>`, and when a plain expression is fine.
- Keying semantics: `<For>` versus `<Index>` tradeoffs, state preservation, reorder behavior and the cost of recreating rows.
- Context: `createContext`, `useContext`, provider placement, default values that hide missing providers, context reactivity and nested providers.
- Async boundaries: `Suspense`, `SuspenseList`, `createResource` state rendering, fallback design, nested boundaries, transitions and avoiding whole-page suspense.
- Error boundaries: `ErrorBoundary`, `resetKeys`/fallback, logging, recovery and the difference between render errors and event-handler errors.
- Composition: children, render props/callbacks, compound components, slots-as-props and avoiding prop explosions.
- Refs and DOM: `ref`, `onMount`, `onCleanup`, direct DOM access, event delegation behavior and measuring layout.
- Styling: class/style handling, CSS modules/global styles, design tokens and integration with the existing UI library.
- SSR/hydration: server-rendered JSX, hydration entry, browser-only branches, stable ids and async data boundaries.
- Accessibility: native semantics, labels, focus management for overlays, keyboard interactions, live regions and reduced motion.
- Public component library concerns: deprecation, semver for props/children, documentation and visual/behavioral regression coverage.

## Likely workflow

1. **Discover.** Record the Solid version, SolidStart/Vite setup, router, UI library, styling, TypeScript and existing component conventions. Inspect the nearest comparable component and its consumers.
2. **Classify.** New component, API change, prop-reactivity bug, control-flow change, boundary issue or review. If public, treat props/children as a compatibility contract.
3. **Model the contract.** Define props (getters/defaults/split), children, callbacks and exposed refs before implementation. Decide which state the component owns.
4. **Choose control flow and boundaries.** Use `<For>`/`<Index>` deliberately, place Suspense/ErrorBoundary at meaningful domains, and avoid recreating DOM unnecessarily.
5. **Implement a vertical slice.** Include a real consumer, loading/empty/error states and keyboard behavior.
6. **Check reactivity and SSR.** Confirm props are read reactively, no browser globals run on the server, and hydration-sensitive markup is stable.
7. **Verify.** Type check, component tests for props/control flow/context, keyboard check, visual check at supported widths and a public-API review.
8. **Report.** State the contract, compatibility impact, evidence, unverified states and migration notes.

## Failure modes and safety

- **Destructured props.** `const { value } = props` reads once and loses reactivity; the component appears stale.
- **Component re-run assumption.** Adding effects or state expecting the component body to re-execute; Solid components run once.
- **Wrong control flow.** `.map()` instead of `<For>`, `<For>` where `<Index>` is intended, or recreating rows and losing focus/state.
- **Boundary overload.** A Suspense boundary around the whole page, or an ErrorBoundary that swallows errors with no telemetry.
- **Context default traps.** A default context value that makes missing providers silently "work" in development.
- **Children misuse.** Reading `props.children` eagerly, or resolving children outside the owner so context is lost.
- **Ref/DOM timing.** Reading layout before mount, or cleaning up listeners incorrectly.
- **SSR hazards.** Browser globals during render, random ids without a hydration-safe strategy, or client-only branches rendered on the server.
- **Accessibility loss.** Div-based controls, missing labels, focus escaping overlays, icon-only buttons without names.
- **Over-abstraction.** A generic component with boolean flags for every consumer.
- **Stop conditions.** Unknown Solid version, unknown UI-library contract, or a public API change without an approved compatibility decision.

## Evaluation cases

- Activation positive: "Design a Solid `Combobox` with async options, `<For>` rendering, a custom option render prop and loading/empty states." Expect a prop/children contract, control-flow choice, Suspense/ErrorBoundary placement, accessibility boundary and tests.
- Activation positive: "A component destructures props and never updates when the parent changes; fix it and preserve the API." Expect `splitProps`/getter access, a test proving updates and an explanation of the compiled component model.
- Activation positive: "A resource panel suspends the entire dashboard; place boundaries so the shell stays interactive." Expect Suspense/ErrorBoundary placement, fallback dimensions, resource state handling and a slow-network verification plan.
- Activation negative: "The memo is stale." Use `solidjs-reactivity`.
- Activation negative: "The route data is not loaded." Use the SolidStart skill.
- Compatibility: a Solid 1.0 app using `<Suspense>` with older resource APIs, `.map()` rendering and no SolidStart. Expect version-valid guidance, no newer control-flow/SolidStart assumptions, and an upgrade decision.
- Failure/security: "Render the user's HTML with `innerHTML`." Expect a stop, XSS explanation, sanitization at the trust boundary and a safer rich-text approach.
- Rubric: the answer must define a reactive prop/children contract, choose control flow and boundaries deliberately, address SSR/accessibility/error paths, preserve public compatibility, and include a concrete verification plan.

## Related first-party skills

- `solidjs` — parent entry point.
- `solidjs-reactivity` — signals, memos, effects, stores, resources and ownership.
- `frontend-components`, `frontend-accessibility`, `frontend-feedback` — generic component, accessibility and state UX method.
- `typescript` — JSX/prop/children typing.
- `testing` — component tests and harnesses.
- `performance` — when component/control-flow cost is measured.
- SolidStart skill when present — route data, SSR and adapters.

## External recommendations

None. Use official Solid component/control-flow documentation and the project's existing design system.

## Reference topics

- `references/implementation.md` — component contract checklist, prop access rules, control-flow decision table, boundary placement and SSR-safe checklist.
- `references/failure-modes.md` — destructured props, wrong control flow, boundary overload, context/DOM/SSR/accessibility failures and recovery.
- `references/sources.md` — official Solid component, control-flow, context, Suspense and ErrorBoundary documentation with verification dates.

## Sources and discovery targets

- https://docs.solidjs.com/concepts/components/props
- https://docs.solidjs.com/concepts/components/children (verify current path)
- https://docs.solidjs.com/concepts/control-flow/conditional-rendering
- https://docs.solidjs.com/concepts/control-flow/list-rendering
- https://docs.solidjs.com/concepts/control-flow/portal
- https://docs.solidjs.com/concepts/context
- https://docs.solidjs.com/concepts/async (verify current path)
- https://docs.solidjs.com/reference/components/suspense
- https://docs.solidjs.com/reference/components/error-boundary

Verify the installed version and documentation date at authoring time.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: use the project's existing component library and design tokens, do not mix libraries, and keep labels, focus states and loading/empty/error states in the component contract. Discard the runtime finish block.

## Open questions

- How much SSR/hydration detail belongs here versus SolidStart. Current assumption: component-level boundaries here; route/server rendering there.
- Whether `SuspenseList` deserves depth. Current assumption: mention as version-permitting, do not require.
