---
id: svelte
status: planned
kind: framework
category: web-frontend
family: svelte
title: "Build Svelte applications and reusable components"
updated: 2026-12-07
---

# `svelte` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The family entry point for Svelte work that spans more than one concern. It owns:

1. **Svelte-stack discovery.** Determine the installed Svelte major and syntax generation (runes versus legacy `$:`/`export let`), whether SvelteKit or a plain Vite SPA owns routing/SSR, the adapter/deployment target, the store and data-loading conventions, TypeScript setup and test runner.
2. **Component and reactivity mapping.** Decide component boundaries, prop/event/snippet contracts, where runes or stores own state, and which code runs on the server versus the client.
3. **Selective child selection.** Choose the smallest useful set; the family never requires all three.
   - `svelte-components` — props, bindable values, snippets/slots, events, context or composition.
   - `svelte-reactivity` — runes versus legacy syntax, stores, effects, cleanup or SSR reactivity.
   - `svelte-testing` — component, store, SvelteKit data or SSR/hydration tests.
4. **Selective cross-domain composition.** Add `frontend`/`frontend-*` for layout, navigation, forms, feedback or design-system method; `typescript` only for non-trivial typed props/generics; `state-management` only when the question is vendor-neutral store or server-state policy; `testing` only for strategy, fixtures or CI; `frontend-accessibility` for the accessibility standard; `performance` only when a budget or measurement is involved. A single-component task loads one child and at most one adjacent skill; none is mandatory.
5. **Version-matched planning.** Keep Svelte 4 legacy syntax and Svelte 5 runes separate; keep SvelteKit routing/data/SSR conventions in the SvelteKit skill rather than duplicating them here.

It does not own generic layout, navigation, forms, feedback, i18n or accessibility method (`frontend`, `frontend-*`), TypeScript mechanics (`typescript`), vendor-neutral state selection (`state-management`, `state-management-*`), test strategy (`testing`, `testing-*`), performance budgets (`performance`, `performance-*`) or SvelteKit-specific routing/adapter conventions (`sveltekit`, `sveltekit-*` when present). It links to those homes.

## Activation boundary

- Positive: "Plan a new SvelteKit feature area with runes, a shared store, SSR and tests." The task spans components, reactivity, rendering and testing.
- Positive: "We have a Svelte 4 codebase and want to adopt runes incrementally; define the target conventions." The task is family-level version and architecture sequencing.
- Positive: "Review this Svelte feature end to end: props/events, reactive statements, store usage, SSR and tests." The review spans several children.
- Negative: "A `$:` statement runs in the wrong order." Use `svelte-reactivity`.
- Negative: "Design a reusable modal with snippets and focus management." Use `svelte-components` plus `frontend-accessibility`.
- Negative: "Configure the SvelteKit adapter for our host." Use the SvelteKit/deployment skill.
- Negative: "Choose between a store, URL state and a server cache." Use `state-management`.
- Negative: "Set up Vitest for a Svelte repo." Use `svelte-testing` and `testing`.

## Topics to author

- Version and syntax discovery: Svelte major from the lockfile, runes versus legacy mode (including mixed code and migration flags), SvelteKit versus plain Vite, adapter, SSR/prerender settings, router/data model, store usage and test runner. Record exact versions before advice.
- A child selection matrix with "load when", "do not load" and "load instead" columns for all three children.
- Cross-domain composition rules for `frontend`, `typescript`, `state-management`, `testing`, `frontend-accessibility` and `performance`, including what a narrow task must not load.
- Reactivity ownership: local `$state`/`let`, derived values, stores, context, URL state and server-loaded data; what belongs where and how SSR changes it.
- Component contracts: props, bindable props, events/callback props, snippets/slots, context and composition. Keep legacy and runes variants distinct.
- SvelteKit boundaries when present: `load`, form actions, server-only modules, `+page`/`+layout` files, prerender/SSR and adapter constraints. Link to the SvelteKit skill rather than restating.
- Rendering modes: client-only SPA, SSR, prerender/static, streaming and hydration; where browser-only code and stores must be guarded.
- Stores: readable/writable/derived, auto-subscription, custom stores, context-scoped stores and cleanup; distinguish Svelte stores from generic state-management policy.
- Accessibility: compiler warnings, semantic markup, focus management, transitions/reduced motion and keyboard behavior.
- Shared project conventions: file layout, naming, styling, component library, import aliases and lint/format rules.
- Version-dependent register: runes (`$state`, `$derived`, `$effect`, `$props`, `$bindable`), snippets, callback props versus `createEventDispatcher`, `on:` versus event attributes, `<svelte:component>` deprecation path, and SvelteKit data APIs. Tag every item with a discovery step and fallback.
- Verification planning by layer: type check (`svelte-check`), unit/component, store/route integration, SSR/hydration smoke, accessibility and production build.

## Likely workflow

1. **Discover the stack.** Read `package.json`, the lockfile, `svelte.config.*`, Vite config, routes, store modules and two or three comparable features. Record Svelte/SvelteKit versions and syntax generation.
2. **Classify the request.** Greenfield, feature slice, review, runes migration, SSR issue or incident. Name the single outcome.
3. **Map ownership.** For each value choose component state, derived value, store, context, URL or server-loaded data. Mark SSR and hydration boundaries.
4. **Select minimally.** Choose children and cross-domain skills that own those concerns; write down what was deliberately not loaded.
5. **Plan a vertical slice.** Include loading, empty, error and unauthorized paths; decide whether the route renders on the server.
6. **Decide under version constraints.** Prefer the project's existing syntax generation. When recommending runes or SvelteKit APIs, state the minimum version, interop with legacy components and fallback.
7. **Implement or review.** Keep scope tight; do not convert the whole app to runes as a side effect.
8. **Verify and report.** Run `svelte-check`, lint, tests, build and an SSR/prerender smoke check where relevant. Report evidence, unverified assumptions, risk and blocker status.

## Failure modes and safety

- **Runes/legacy conflation.** Using `$state`/`$props`/`$effect` in a Svelte 4 project, or mixing `export let` and `$props()` in one component without understanding the boundary.
- **Reactivity misunderstanding.** Expecting `$:` to re-run for mutations it cannot see, or using `$effect` for derived state that belongs in `$derived`.
- **Store misuse.** Global stores for request-scoped data in SSR, subscription leaks, or auto-subscription outside a component.
- **SSR leakage.** Module-level mutable state shared across requests, `window`/`localStorage` at module scope, or client-only branches rendered on the server.
- **Component contract drift.** Mixing `createEventDispatcher` and callback props, changing snippet/slot contracts without migration, or losing `bind:` semantics.
- **SvelteKit duplication.** Re-implementing `load`, form actions or adapter conventions instead of using the framework skill.
- **Accessibility warnings ignored.** Non-semantic click handlers, missing labels, focus loss in overlays, or animations without reduced-motion handling.
- **Component-library mixing.** Introducing a second UI library or design system without a decision.
- **Over-composition.** Loading all children plus the whole frontend, state and testing catalogs.
- **Stop conditions.** Unknown Svelte major/syntax mode, unknown SSR/adapter behavior where advice depends on it, missing authorization context, or a production-only data shape.

## Evaluation cases

- Activation positive: "Plan a SvelteKit account area with runes, a shared store, SSR and component tests." Expect discovery of Svelte/SvelteKit versions, an ownership map, selection of `svelte-components`, `svelte-reactivity` and `svelte-testing` only where needed, plus explicit non-selection.
- Activation positive: "We need to migrate a Svelte 4 component to runes without changing its public props/events." Expect an inventory, runes-versus-legacy interop, incremental steps, test coverage and a rollback point.
- Activation negative: "A derived value does not update after an array push." Use `svelte-reactivity`; the family adds component and testing context.
- Activation negative: "Add a keyboard-accessible tooltip." Use `svelte-components` plus `frontend-accessibility`.
- Compatibility: a Svelte 3/4 project with `export let`, `$:`, `createEventDispatcher`, `<slot>` and SvelteKit's older data APIs. Expect legacy-valid guidance, no runes/snippets/callback-prop assumptions, and a concrete migration decision.
- Failure/security: "Put the current user in a module-level writable store so every SSR request can read it." Expect refusal, an explanation of cross-request leakage, and a per-request/context-scoped design.
- Rubric: the answer must discover the Svelte major/syntax mode and rendering model, distinguish Svelte-specific from generic frontend/state concerns, name exact children with reasons, cover reactivity/SSR/accessibility/error paths, avoid version claims, and state a measurable verification step.

## Related first-party skills

- `svelte-components`, `svelte-reactivity`, `svelte-testing` — the children; select by task, never all by default.
- `frontend` and `frontend-*` — layout, navigation, forms, feedback, accessibility and i18n method. Svelte children own Svelte adaptations.
- `typescript` — typed props, generics and `svelte-check`. Do not repeat language guidance.
- `state-management` and `state-management-*` — vendor-neutral client/server state policy. Svelte children own store/reactivity integration.
- `testing` and `testing-*` — test pyramid, fixtures and CI. `svelte-testing` owns Svelte-specific harnesses.
- `frontend-accessibility`, `performance` — canonical homes for accessibility and performance method.
- `sveltekit` and children when present — routing, `load`, form actions, adapters and deployment.

## External recommendations

None. Use official Svelte documentation and the project's conventions. Any future external recommendation must be optional, disabled by default, license-checked and never bundled.

## Reference topics

- `references/implementation.md` — stack-discovery checklist, runes/legacy matrix, child selection matrix, store ownership table and migration slice template.
- `references/failure-modes.md` — reactivity confusion, store/SSR leakage, component contract drift, accessibility failures and recovery.
- `references/sources.md` — official Svelte and SvelteKit documentation with verification dates.
- `assets/` or `examples/` only if a small discovery checklist is added later.

## Sources and discovery targets

- https://svelte.dev/docs/svelte/overview
- https://svelte.dev/docs/svelte/what-are-runes (verify current path)
- https://svelte.dev/docs/svelte/legacy-overview (verify current path)
- https://svelte.dev/docs/kit/introduction
- https://svelte.dev/docs/kit/adapters
- https://svelte.dev/docs/svelte/stores
- https://svelte.dev/docs/svelte/svelte-compiler (for warning/version behavior)

Verify the installed Svelte major and documentation date at authoring time. Runes and legacy mode differ substantially; do not blend them.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: detect the framework and UI library from the manifest; do not mix component libraries; accessible-by-default controls and focus states; every data-driven view needs loading, empty and error states. Discard the runtime finish block and agent-routing language.

## Open questions

- Whether SvelteKit belongs in this family or stays a separate family. Current assumption: separate, with links, because it changes routing, data and deployment boundaries.
- Whether a dedicated runes-migration child is warranted. Current assumption: migration section plus version register until demand is proven.
