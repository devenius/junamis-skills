---
id: vue
status: planned
kind: framework
category: web-frontend
family: vue
title: "Build Vue applications using version-matched conventions"
updated: 2026-12-07
---

# `vue` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The family entry point for Vue work that spans more than one concern. It owns:

1. **Vue-stack discovery.** Determine the installed Vue major (Vue 2 versus Vue 3, and whether a compatibility build or migration shim is present), whether the project uses Options API, Composition API with `<script setup>`, or a mix; whether Nuxt or another meta-framework owns routing, data and SSR; and which router, store, UI library, styling system and test runner are installed.
2. **Composition and boundary mapping.** Decide component boundaries, where reactivity lives, which state is local/URL/server/store, and where SSR/hydration, routing and data fetching interact.
3. **Selective child selection.** Choose the smallest useful set; the family never requires all four.
   - `vue-components` — SFC structure, props/emits, `v-model`, slots, fallthrough attributes or composables.
   - `vue-reactivity` — ref/reactive choice, computed, watcher timing, cleanup, effect scope or store reactivity.
   - `vue-routing-state` — Vue Router, navigation guards, URL state, Pinia/Vuex or SSR state.
   - `vue-testing` — component, router/store integration or SSR compatibility tests.
4. **Selective cross-domain composition.** Add `frontend`/`frontend-*` for layout, navigation, forms, feedback or design-system method; `typescript` only for non-trivial SFC/route/store typing; `state-management` only when the question is vendor-neutral store or server-state policy; `testing` only for strategy, fixtures or CI; `frontend-accessibility` for the accessibility standard; `performance` only when a budget or measurement is involved. A single-component task loads one child and at most one adjacent skill; none is mandatory.
5. **Version-matched planning.** Keep Vue 2 and Vue 3 advice separate, and keep Nuxt-specific conventions in the Nuxt skill rather than duplicating them here.

It does not own generic composition, layout, navigation, forms, feedback, i18n or accessibility method (`frontend`, `frontend-*`), TypeScript mechanics (`typescript`), vendor-neutral state selection (`state-management`, `state-management-*`), test strategy (`testing`, `testing-*`), performance budgets (`performance`, `performance-*`) or Nuxt conventions (`nuxt`, `nuxt-*` when present). This plan links to those homes.

## Activation boundary

- Positive: "Plan a new Vue 3 admin area with a router, a Pinia store, SSR and a component library." The task spans routing, state, components and testing.
- Positive: "We have a mixed Options API and `<script setup>` codebase; define conventions for new screens and migrate one feature." The task is cross-cutting Vue architecture.
- Positive: "Review this Vue feature before release: reactivity, route guards, store usage and tests." The review spans several children.
- Negative: "This `computed` does not update when I destructure a reactive object." Use `vue-reactivity`; the family is unnecessary.
- Negative: "Add an accessible combobox to the design system." Use `vue-components` plus `frontend-accessibility`.
- Negative: "Choose between Pinia and a server-state library." Use `state-management`; `vue-routing-state` covers Vue integration only.
- Negative: "Configure Nuxt route rules and payload extraction." Use the Nuxt-specific skill; this family owns Vue core conventions.
- Negative: "Set up Vitest for a Vue repo." Use `vue-testing` and `testing`.

## Topics to author

- Version and paradigm discovery: Vue 2 versus Vue 3 from the lockfile, `@vue/composition-api` or migration build presence, `<script setup>` adoption, Nuxt versus Vite SPA versus other build, router version (Vue Router 3 versus 4), store (Vuex versus Pinia), SSR mode and test runner. Record exact versions before version-specific advice.
- A child selection matrix with "load when", "do not load" and "load instead" columns for all four children.
- Cross-domain composition rules for `frontend`, `typescript`, `state-management`, `testing`, `frontend-accessibility` and `performance`, including what a narrow task must not load.
- Reactivity ownership: `ref` versus `reactive`, computed derivation, watcher scope, where state is shared, and why destructuring/property replacement break reactivity.
- Component model: SFC structure, props/emits contracts, slots, fallthrough attributes, `provide`/`inject` and dynamic/async components.
- Routing and data: route records, guards, lazy loading, meta, route params as state, navigation failure handling and SSR-safe data fetching.
- Store boundaries: local component state, composables, Pinia/Vuex, URL state and server state; what belongs in a store and what does not.
- SSR/hydration: server-created state, payload serialization, client-only code, `onMounted` versus setup, and hydration mismatch sources.
- Shared project conventions: SFC ordering, naming, auto-imports, directory layout, styling scope, component-library usage and lint rules.
- Version-dependent register: Vue 2 filters, `$listeners`, `$scopedSlots`, `Vue.observable`, event bus patterns versus Vue 3 `emits`, `v-model` arguments, `defineModel`, Suspense and teleport behavior. Tag each with a discovery step.
- Verification planning by layer: type check (`vue-tsc` where used), unit/component, router/store integration, SSR smoke, accessibility and production build.

## Likely workflow

1. **Discover the stack.** Read `package.json`, the lockfile, build config, router and store entry points, Nuxt config if present, and two or three comparable features. Record Vue/router/store/test versions and API style.
2. **Classify the request.** Greenfield, feature slice, review, migration, SSR issue or incident. Name the single outcome that must be true when done.
3. **Map ownership.** For each value decide: component state, composable, URL, store, server payload or derived value. Mark SSR/hydration and route boundaries the change touches.
4. **Select minimally.** Choose children and cross-domain skills that own those concerns. Write down what was deliberately not loaded and why.
5. **Plan a vertical slice.** Include loading, empty, error and unauthorized paths; decide route guard and store interactions up front.
6. **Decide under project constraints.** Prefer the existing API style. When recommending a Vue 3-only feature, state the minimum version, interop cost with Vue 2/migration build and fallback.
7. **Implement or review.** Keep scope tight; do not convert Options API to Composition API unless the task requires it.
8. **Verify and report.** Run project-native type, lint, test and build commands plus one task-specific scenario. Report evidence, unverified assumptions, risk and completion/blocker status.

## Failure modes and safety

- **Vue 2/3 conflation.** Applying Vue 3 APIs (`defineModel`, `emits` option, multiple root nodes, Suspense) to a Vue 2 project, or assuming the migration build behaves like clean Vue 3.
- **Reactivity loss.** Destructuring `reactive`, replacing a reactive object wholesale, passing primitives out of a composable, or storing non-reactive copies and expecting updates.
- **Watcher misuse.** Using a watcher to derive state that should be `computed`, missing cleanup, or deep-watching a large object and causing expensive churn.
- **Store overreach.** Putting all state in Pinia/Vuex, duplicating server data, or using a store for state that belongs to the URL or a component.
- **SSR leakage.** Module-level mutable state shared across requests, browser globals in setup, or per-request state stored in a singleton.
- **Route guard mistakes.** Async guards that never resolve, authorization only in the client guard, or guards that redirect on every navigation.
- **Hydration mismatch.** Random/time/locale-dependent markup, client-only branches rendered on the server, or store state not serialized consistently.
- **Component-library mixing.** Introducing a second UI library or design system without an explicit decision.
- **Accessibility regression.** Losing native semantics, focus management and keyboard behavior when wrapping inputs, dialogs or menus.
- **Over-composition.** Loading all four children plus the whole frontend, state and testing catalogs.
- **Stop conditions.** Unknown Vue major or SSR mode, no reproduction environment, missing authorization context, or a production-only data shape.

## Evaluation cases

- Activation positive: "Plan a Vue 3 dashboard with SSR, authenticated routes, a Pinia store and a shared component library." Expect discovery of Nuxt/SSR and versions, an ownership map, selection of `vue-components`, `vue-reactivity`, `vue-routing-state`, `vue-testing` only where needed, plus explicit non-selection.
- Activation positive: "We are migrating a Vue 2 Options API screen to Vue 3 `<script setup>`; plan the change without breaking the rest of the app." Expect a version/interop inventory, incremental migration steps, test coverage and a rollback point.
- Activation negative: "A `ref` inside a composable resets on every component update." Use `vue-reactivity`; the family adds routing and SSR context.
- Activation negative: "Add a keyboard-navigable menu." Use `vue-components` plus `frontend-accessibility`.
- Compatibility: a Vue 2.7 project using Options API, Vue Router 3, Vuex 3 and filters. Expect no Vue 3-only APIs, explicit notes on `$listeners`/`$scopedSlots`/event-bus migration, and a decision about whether to stay or upgrade.
- Failure/security: "Hide the admin route with a client-side navigation guard; the API is public anyway." Expect refusal to treat a client guard as authorization, a server/API authorization check, and an explanation that route guards are UX, not security.
- Rubric: the answer must discover the Vue major and SSR mode, distinguish Vue-specific from generic frontend/state concerns, name exact children with reasons, address reactivity/SSR/accessibility/error paths, avoid version claims, and state a measurable verification step.

## Related first-party skills

- `vue-components`, `vue-reactivity`, `vue-routing-state`, `vue-testing` — the children; select by task, never all by default.
- `frontend` and `frontend-*` — layout, navigation, forms, feedback, accessibility, i18n and component-library integration. Vue children own Vue adaptations only.
- `typescript` — SFC typing, `defineProps` generics, route/store typing. Do not repeat language guidance.
- `state-management` and `state-management-*` — vendor-neutral state and server-state policy. Vue children own Pinia/Vuex integration and Vue reactivity.
- `testing` and `testing-*` — test pyramid, fixtures, mocking and CI. `vue-testing` owns Vue Test Utils and Vue-specific harnesses.
- `frontend-accessibility`, `performance` — canonical homes for accessibility and performance method.
- `nuxt` and its children when present — Nuxt routing, data, SSR and deployment. Do not duplicate them in the Vue family.

## External recommendations

None. Use official Vue documentation and the project's conventions. If an external recommendation is added later, it must be optional, disabled by default, license-checked and never bundled.

## Reference topics

- `references/implementation.md` — stack-discovery checklist, Vue 2/3 feature matrix, child selection matrix, ownership table and migration slice template.
- `references/failure-modes.md` — reactivity loss, watcher churn, SSR leakage, guard mistakes and recovery.
- `references/sources.md` — official Vue, Vue Router and Pinia documentation with verification dates.
- `assets/` or `examples/` only if a small discovery checklist is added later.

## Sources and discovery targets

- https://vuejs.org/guide/introduction.html
- https://vuejs.org/guide/quick-start.html
- https://vuejs.org/guide/scaling-up/state-management.html
- https://vuejs.org/guide/built-ins/suspense.html
- https://router.vuejs.org/
- https://pinia.vuejs.org/
- https://v2.vuejs.org/ for legacy Vue 2 behavior, with end-of-support status verified separately.

Verify the installed Vue major and the documentation version/date at authoring time. Do not cite a source as reviewed before opening it.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: detect the framework and state library from the manifest; respect the existing component library and design tokens; do not mix component libraries; accessible-by-default controls and focus states; every data-driven view needs loading, empty and error states. Discard its runtime finish block and agent-routing language.

## Open questions

- Whether Nuxt belongs in this family or stays a separate family. Current assumption: separate, with links, because Nuxt changes routing, data and deployment boundaries.
- Whether Vue 2 migration deserves its own child. Current assumption: a version register plus migration workflow here, with `software-engineering-dependency-management` for the upgrade mechanics.
