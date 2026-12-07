---
id: svelte-components
status: planned
kind: capability
category: web-frontend
family: svelte
title: "Build Svelte applications and reusable components: props, snippets or slots, events and composition"
updated: 2026-12-07
---

# `svelte-components` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Design Svelte component structure and contracts: `.svelte` files, props and bindable props, snippets versus slots, events versus callback props, `bind:`, context, dynamic components, transitions/actions and component composition. It owns the public API of a Svelte component for the detected syntax generation.

It does not own reactivity semantics (`svelte-reactivity`), SvelteKit routes/data (`svelte` family plus SvelteKit skill), test harness setup (`svelte-testing`) or generic design-system, form, layout and accessibility method (`frontend-*`). It covers Svelte-specific expression and links out.

## Activation boundary

- Positive: "Design a reusable Svelte `Dialog` with a bindable `open` prop, a snippet for content and a named snippet for actions." The task is component API design with snippets.
- Positive: "Convert a legacy component using `createEventDispatcher` and slots to callback props and snippets." The task is Svelte component migration.
- Positive: "A `bind:value` on a custom input does not propagate changes; fix the prop contract." The task is bindable component behavior.
- Positive: "Compose a `Tabs` component with context so children can register themselves without prop drilling." The task is composition and context.
- Negative: "A `$state` object does not update the template after mutation." Use `svelte-reactivity`.
- Negative: "The route load function is not called." Use the SvelteKit skill.
- Negative: "Add tests for the component's snippets and events." Use `svelte-testing`.
- Negative: "Make the dialog keyboard accessible." Use `frontend-accessibility` with this capability for Svelte wiring.

## Topics to author

- `.svelte` anatomy: `<script>`, `<script context="module">` or module script in newer syntax, markup, `<style>`, `lang="ts"`, and how SSR compiles the component.
- Props: `$props()` with defaults/types in runes mode versus `export let` in legacy; optional/required props, renaming, rest props and `$props.id()` where available.
- Bindable props: `$bindable()` versus `export let` plus `bind:`, default values, validation, and when bindable props are better than callback props.
- Snippets versus slots: `{#snippet}`/`{@render}` versus `<slot>`/`let:`, named/parameterized snippets, fallback content and migrating slot contracts.
- Events: callback props in runes mode, `createEventDispatcher` in legacy, DOM event forwarding (`on:` versus event attributes), and avoiding both patterns in one component.
- `bind:` semantics: form bindings, group bindings, component bindings, `bind:this`, and the difference between binding and one-way props.
- Context: `setContext`/`getContext` with symbol keys, reactivity of context values, provider scope and why context is not a global store.
- Dynamic components: `<svelte:component>` versus direct component values in newer syntax, `<svelte:element>`, and lazy/async component boundaries.
- Transitions and animations: `transition:`, `in:`/`out:`, `animate:`, custom transitions, reduced-motion handling and SSR behavior.
- Actions: `use:` actions, parameters/update/destroy, cleanup and when an action is better than an effect.
- Composition: children/snippets, wrapper components, compound components via context, and avoiding prop explosions.
- Accessibility: Svelte compiler a11y warnings, semantic elements, labels, keyboard handlers, focus management for overlays and `aria-*` forwarding.
- Styling: scoped styles, `:global`, CSS custom properties, design tokens and integration with the project's existing UI library.
- Public component library concerns: deprecation, semver for props/snippets/events and migration notes.

## Likely workflow

1. **Discover.** Record the Svelte major and syntax mode, SvelteKit presence, UI library, styling approach, TypeScript setup and existing component conventions. Inspect the nearest comparable component and its consumers.
2. **Classify.** New component, API change, legacy-to-runes migration, bind/event bug or review. If public, treat props/snippets/events as a compatibility contract.
3. **Model the contract.** Define props (defaults/types/bindable), snippets/slots, events/callbacks and exposed methods before implementation. Decide which state the component owns.
4. **Choose composition.** Prefer props and snippets; use context only for genuine parent-child coordination; avoid mixing event paradigms.
5. **Implement a vertical slice.** Include a real consumer, loading/empty/error states and keyboard behavior.
6. **Check SSR and identity.** Confirm no browser globals run during server render, keyed each blocks are stable, and client-only branches do not break hydration.
7. **Verify.** Run `svelte-check`, component tests for props/snippets/events, keyboard check, visual check at supported widths and a public-API review.
8. **Report.** State the contract, compatibility impact, evidence, unverified states and migration notes.

## Failure modes and safety

- **Paradigm mixing.** `createEventDispatcher` and callback props in the same component, or `on:click` and `onclick` mixed without understanding forwarding.
- **Bindable misuse.** Mutating a non-bindable prop, expecting two-way binding without `$bindable`/`bind:`, or losing the binding through an intermediate component.
- **Snippet/slot drift.** Renaming snippet parameters or removing fallback content without a deprecation path.
- **Context reactivity.** Destructuring a context object once and losing updates, or using a string key that collides.
- **Each-block identity.** Unkeyed `{#each}` over reorderable/stateful rows, causing lost focus and wrong row state.
- **Transition hazards.** Animating layout without reduced-motion handling, or transitions that leave focus in a hidden element.
- **SSR hazards.** `window`/`document` in module or instance initialization, random ids, or client-only markup rendered on the server.
- **Accessibility warnings suppressed.** Disabling a11y warnings instead of fixing semantics; div click handlers without keyboard support.
- **Over-abstraction.** A generic component with boolean flags for every consumer.
- **Stop conditions.** Unknown Svelte major/syntax mode, unknown public API compatibility policy, or an accessibility requirement needing specialist review.

## Evaluation cases

- Activation positive: "Design a runes-mode `Combobox` with a bindable value, async options, a snippet for option rendering and loading/empty states." Expect a props/snippets contract, bindable behavior, keyboard/accessibility boundary and consumer plan.
- Activation positive: "Migrate a legacy dialog from slots and `createEventDispatcher` to snippets and callback props without breaking consumers." Expect an inventory, a compatibility plan, runes/legacy interop and tests.
- Activation positive: "A parent binds `bind:open` but the child's internal close button does not update the parent." Expect a bindable prop design, event flow and a regression test.
- Activation negative: "The component's `$derived` value is stale." Use `svelte-reactivity`.
- Activation negative: "The page does not SSR the product data." Use the SvelteKit skill for `load`/SSR.
- Compatibility: a Svelte 3 component using `export let`, `<slot>`, `on:click` and `createEventDispatcher`. Expect legacy-valid guidance, no `$props`/`$bindable`/snippet assumptions, and a migration path.
- Failure/security: "Render the user's HTML bio with `{@html}`." Expect a stop, XSS explanation, sanitization at the trust boundary and a safer rich-text approach.
- Rubric: the answer must define a typed component contract, use syntax valid for the discovered generation, cover snippets/slots/binding/SSR/accessibility, preserve public compatibility, and include a concrete verification plan.

## Related first-party skills

- `svelte` — parent entry point.
- `svelte-reactivity` — runes/stores/effects used inside components.
- `svelte-testing` — component contract tests and accessibility checks.
- `frontend-components`, `frontend-accessibility`, `frontend-feedback` — generic component, accessibility and state UX method.
- `typescript` — typed props, generics and `svelte-check`.
- `state-management` — only when the component API exposes shared application state.

## External recommendations

None. Use official Svelte component documentation and the project's existing design system.

## Reference topics

- `references/implementation.md` — component contract checklist, runes/legacy API matrix, snippet/slot migration table, bindable-prop rules and SSR-safe checklist.
- `references/failure-modes.md` — paradigm mixing, binding loss, identity/transition/SSR/accessibility failures and recovery.
- `references/sources.md` — official Svelte props, snippets, events, bindings, context and transition documentation with verification dates.

## Sources and discovery targets

- https://svelte.dev/docs/svelte/component-fundamentals
- https://svelte.dev/docs/svelte/basic-markup
- https://svelte.dev/docs/svelte/snippet
- https://svelte.dev/docs/svelte/legacy-slots (verify current path)
- https://svelte.dev/docs/svelte/events
- https://svelte.dev/docs/svelte/bind
- https://svelte.dev/docs/svelte/context
- https://svelte.dev/docs/svelte/transitions
- https://svelte.dev/docs/svelte/actions

Verify the installed major and documentation date at authoring time; runes mode changes the canonical API.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: use the project's existing component library and design tokens, do not mix libraries, and keep labels, focus states and loading/empty/error states in the component contract. Discard the runtime finish block.

## Open questions

- How much legacy slot/event guidance to retain. Current assumption: maintenance and migration coverage, not a parallel curriculum.
- Whether transitions/actions belong here or in a rendering child. Current assumption: here, because they are component-level APIs.
