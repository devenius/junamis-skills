---
id: vue-components
status: planned
kind: capability
category: web-frontend
family: vue
title: "Build Vue applications using version-matched conventions: SFCs, props, emits, slots and composables"
updated: 2026-12-07
---

# `vue-components` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Design Vue component structure and contracts: single-file components, `<script setup>`, props and emits, `v-model`, slots, fallthrough attributes, `provide`/`inject`, dynamic/async components and composable extraction. This capability owns the shape of a Vue component and its reusable public API.

It does not own reactivity semantics such as `ref`/`computed`/watcher timing (`vue-reactivity`), router or Pinia integration (`vue-routing-state`), test harness setup (`vue-testing`), or generic design-system, form, layout and accessibility method (`frontend-*`). It covers Vue-specific expression and links out for shared UI rules.

## Activation boundary

- Positive: "Design a reusable Vue `DataTable` with typed props, named/scoped slots and an async empty state." The task is SFC API and composition.
- Positive: "Our `v-model` only works for one field; make the component support multiple named models and validation." The task is component contract design.
- Positive: "Extract duplicated provide/inject logic into a composable without breaking reactivity." The task is component/composable boundaries.
- Positive: "Convert a messy Options API component to `<script setup>` while preserving slots and emits." The task is component refactoring.
- Negative: "A computed property does not update after destructuring." Use `vue-reactivity`.
- Negative: "The route guard redirects before the store hydrates." Use `vue-routing-state`.
- Negative: "Write tests for this component's slots and emitted events." Use `vue-testing`.
- Negative: "Make the select keyboard accessible." Use `frontend-accessibility` with this capability for Vue wiring.

## Topics to author

- SFC anatomy: `<script setup>`, `<script>`, `<template>`, `<style scoped>`/modules/`v-bind()`, `lang="ts"`, and when Options API remains the right choice.
- Props: runtime declaration versus type-based declaration, `withDefaults`, `defineProps` generics, boolean casting, validator functions, required/default semantics and avoiding prop mutation.
- Emits: `defineEmits` typing, event naming conventions, validation, `v-model` as `modelValue`/`update:modelValue` versus named models, and version-gated `defineModel`.
- Slots: default/named/scoped slots, slot props and fallbacks, dynamic slot names, and when slots should replace structural props. Include accessibility of slot-provided content.
- Fallthrough attributes: `class`/`style` merging, `inheritAttrs`, `$attrs`, multi-root components and why attribute forwarding can silently break.
- Component composition: `provide`/`inject` for deep dependency injection, symbols as keys, defaults, readonly injection, and why provide/inject is not a global store.
- Dynamic and async components: `<component :is>`, `<Suspense>` (version/framework gated), `defineAsyncComponent`, loading/error/timeout states and code-splitting boundaries.
- Lifecycle: setup timing, `onMounted`/`onUnmounted`, template refs, and the difference between setup and mounted for DOM and SSR.
- Refs to components: `defineExpose`, template refs and imperative methods; when an event or prop is better.
- Composables: naming, input refs versus plain values, return shape, lifecycle cleanup inside a composable, and testing through a host component.
- Styling and design-system integration: scoped styles, CSS variables, variants and class merging; follow the existing library instead of introducing another.
- Accessibility wiring: labels, ids, `aria-*` forwarding, focus on mount/unmount, keyboard events, and correct use of native elements.
- Public component library concerns: deprecation, semver for props/events/slots, documentation and visual regression coverage.

## Likely workflow

1. **Discover.** Record the Vue major, API style, UI library, styling approach, TypeScript setup and existing component conventions. Inspect the nearest comparable component and its consumers.
2. **Classify.** New component, API change, Options-to-Composition refactor, slot/emit bug or review. If public, treat props/events/slots as a compatibility contract.
3. **Model the contract.** Write the props, emits, slots and exposed methods before implementation. Decide controlled versus uncontrolled behavior and default states.
4. **Choose composition.** Prefer props/slots; use provide/inject only for genuinely deep, stable dependencies; extract a composable when logic is reusable and not tied to one template.
5. **Implement a vertical slice.** Include a real consumer, loading/empty/error states and keyboard behavior.
6. **Check SSR and identity.** Ensure no browser globals in setup, stable keys for lists, and no client-only branch that breaks hydration.
7. **Verify.** Type check (`vue-tsc` where configured), component tests for props/emits/slots, keyboard check, visual check at supported widths, and a public-API review.
8. **Report.** State the contract, compatibility impact, evidence, unverified states and migration notes.

## Failure modes and safety

- **Prop mutation.** Mutating props directly or copying them into local state and ignoring updates; the parent and child disagree.
- **Emit/model ambiguity.** Declaring `modelValue` but emitting a different event, supporting both `value` and `modelValue` accidentally, or losing modifiers.
- **Slot contract drift.** Renaming slot props or changing fallback behavior without a deprecation path.
- **Attribute surprises.** Multi-root components dropping `class`/`aria-*`, or `inheritAttrs: false` without explicit forwarding.
- **Provide/inject misuse.** Using it as a global store, injecting with a string key that collides, or losing reactivity by destructuring the injected object.
- **Ref exposure leaks.** Exposing internal state through `defineExpose` and creating an implicit public API.
- **Async component gaps.** No loading/error/timeout state, or splitting a critical component and worsening first paint.
- **SSR hazards.** Accessing `window`/`document` in setup, generating random ids without a hydration-safe strategy, or rendering client-only markup on the server.
- **Accessibility loss.** Wrapping a native input and dropping its label or keyboard behavior; focus escaping a dialog.
- **Over-abstraction.** Building a generic component for one consumer and adding boolean flags until it is unmaintainable.
- **Stop conditions.** Unknown Vue major where `defineModel`/emits semantics differ, unknown public API compatibility policy, or an accessibility requirement that needs a specialist review.

## Evaluation cases

- Activation positive: "Design a typed `Combobox` SFC with async options, `v-model`, a scoped slot for option rendering and an empty state." Expect a props/emits/slots contract, loading/error behavior, keyboard/accessibility boundary and a consumer example plan.
- Activation positive: "Refactor an Options API form component to `<script setup>` without breaking `v-model`, slots or tests." Expect an inventory of the public contract, version-valid APIs, incremental steps and test coverage.
- Activation negative: "`reactive()` loses reactivity when passed to a child." Use `vue-reactivity`; the component API may be fine.
- Activation negative: "The route does not load the detail page on refresh." Use `vue-routing-state` or the SSR/hosting skill.
- Compatibility: a Vue 2.6 project with `$listeners`, `$scopedSlots` and filters. Expect Vue 2-valid patterns, no `<script setup>`/`defineModel`/multiple-root assumptions, and a note on migration cost.
- Failure/security: "Render the user's HTML signature with `v-html`." Expect a stop, XSS explanation, sanitization at the trust boundary and a safer rich-text approach; do not approve raw user HTML.
- Rubric: the answer must define a typed component contract, cover slots/attrs/SSR and accessibility, use only APIs valid for the discovered Vue version, preserve public compatibility, and include a concrete verification plan.

## Related first-party skills

- `vue` — parent entry point.
- `vue-reactivity` — refs, computed, watchers and composable lifecycle used inside components.
- `vue-routing-state` — route-driven components and store integration.
- `vue-testing` — component contract tests, slots/emits and accessibility checks.
- `frontend-components`, `frontend-forms`, `frontend-accessibility`, `frontend-feedback` — generic component, form, accessibility and state UX method.
- `typescript` — SFC generics, prop/emit typing and template type checking.
- `state-management` — only when the component API exposes shared application state.

## External recommendations

None. Use official Vue SFC and component documentation plus the project's existing design system.

## Reference topics

- `references/implementation.md` — component contract checklist, props/emits/slots decision table, provide/inject rules, SSR-safe component checklist and migration template.
- `references/failure-modes.md` — prop mutation, model/emit drift, attrs loss, injection misuse, SSR and accessibility failures.
- `references/sources.md` — official Vue component, props, emits, slots, provide/inject and async-component documentation with verification dates.

## Sources and discovery targets

- https://vuejs.org/guide/essentials/component-basics.html
- https://vuejs.org/guide/components/props.html
- https://vuejs.org/guide/components/events.html
- https://vuejs.org/guide/components/v-model.html
- https://vuejs.org/guide/components/slots.html
- https://vuejs.org/guide/components/attrs.html
- https://vuejs.org/guide/components/provide-inject.html
- https://vuejs.org/guide/components/async.html

Verify the installed Vue major and documentation date at authoring time; do not assume `defineModel` or Suspense is available.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: use the project's existing component library and design tokens, do not mix libraries, and keep accessible labels, focus states and loading/empty/error states in the component contract. Discard the runtime finish block.

## Open questions

- How much Options API guidance to retain. Current assumption: enough for maintenance and migration, not a parallel full curriculum.
- Whether renderless/headless component patterns deserve dedicated depth. Current assumption: mention as a composition option, link to `frontend-components` for method.
