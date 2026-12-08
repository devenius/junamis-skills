---
name: vue
description: "Use for broad or mixed Vue work that spans more than one concern: planning or reviewing a Vue feature across components, reactivity, routing/state and tests; discovering whether a project is Vue 2 or Vue 3, Options API or Composition API with <script setup>; mapping local, URL, server and store state; or deciding which Vue capability applies. Family entry point: it discovers versions and rendering model first, then selects the smallest useful set of vue-components, vue-reactivity, vue-routing-state and vue-testing instead of loading all four."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: vue
  category: web-frontend
  kind: framework
---

# Vue

## Purpose and activation

Plan and review Vue work where the component model, reactivity, routing/state and verification meet. The family exists to prevent the common outcome where each concern is fixed locally and the feature ends with duplicated state, a broken watcher, an unprotected route and no test that proves the user-visible behavior.

The outcome is a scoped Vue design or change with a recorded version and API style, an ownership map, the minimum set of Vue capabilities, one vertical slice covering loading/empty/error/unauthorized paths, and verification using the project's real toolchain.

Activate when:

- a request names Vue but not a specific concern ("build the settings area", "our Vue app is hard to change");
- several concerns interact (component contract, shared state, route boundary, SSR, tests);
- you must decide between Nuxt, a Vite SPA, SSR or a hybrid;
- you are reviewing an existing Vue feature before release;
- the same symptom could belong to reactivity, component API, routing or testing.

Deactivate once the task resolves to one capability; load that child directly. Do not carry the family for a narrow bug.

## When not to use

- Ref/computed/watcher behavior, cleanup or reactivity loss is the subject: use `vue-reactivity`.
- Props, emits, `v-model`, slots, fallthrough attributes, async components or composables are the subject: use `vue-components`.
- Vue Router, guards, URL state, Pinia/Vuex or SSR state is the subject: use `vue-routing-state`.
- Mounting, async assertions, router/store test harnesses or SSR smoke tests are the subject: use `vue-testing`.
- Generic layout, navigation, forms, feedback or design-system method belongs to `frontend` and `frontend-*`.
- Vendor-neutral store or server-state selection belongs to `state-management`.
- Overall test strategy, fixtures or CI belongs to `testing`.
- Nuxt conventions (route rules, data fetching, payload, deployment) belong to `nuxt` (planned); this family owns Vue core conventions only.
- Vue Native or a non-web Vue target is out of scope.

## Project discovery

Establish these before giving version-specific advice. Record the evidence, not a memory of "current Vue".

| Area | Evidence to collect |
|---|---|
| Vue version | `node -p "require('vue/package.json').version"`, the lockfile, and `pnpm why vue` (or the package-manager equivalent). Note Vue 2, Vue 3, `@vue/compat` migration build, or a duplicate copy. |
| API style | Presence of `<script setup>`, `setup()`, Options API, `@vue/composition-api` on Vue 2, and whether both styles coexist. |
| Framework | Nuxt or another meta-framework and its major; who owns routing, data, SSR and deployment. Do not restate its conventions here. |
| Rendering | SPA, SSR, SSG or hybrid; hydration entry points; server renderer; client-only components. |
| Router and store | Vue Router major (3 for Vue 2, 4/5 for Vue 3), Vuex major or Pinia, and which values they own. |
| UI system | Component library, styling approach (`scoped`, modules, `v-bind()` in CSS), tokens and icon set. Do not introduce a second library. |
| Toolchain | TypeScript, `vue-tsc`, build tool, test runner, DOM environment, accessibility tooling and the exact CI commands. |
| Conventions | File/feature layout, naming, auto-imports, SFC block order, lint rules, and the two or three nearest existing features. |
| Acceptance | The observable outcome and the evidence that proves it: a recorded interaction, a passing test, a build artifact, an SSR smoke check. |

If the Vue major or rendering model cannot be established, stop before recommending APIs. Report the missing evidence instead of guessing.

## Workflow

1. **State the outcome.** One or two sentences: what must be true for the user and how it will be observed.
2. **Discover the stack.** Complete the table above. Capture a baseline check result on the unmodified tree.
3. **Classify the work.** Greenfield feature, change to an existing feature, review, migration, SSR issue or incident. Name the single outcome that defines done.
4. **Map ownership.** For each value name the owner and lifetime: component state, composable, URL/route, store, server payload or derived value. Mark the SSR/hydration and route boundaries the change touches.
5. **Select minimally.** Use the child table below. For each selected child, record why; for each rejected child, record why not. A narrow task loads one child and at most one adjacent skill.
6. **Plan one vertical slice.** Include loading, empty, error, unauthorized and success paths; include the navigation or mutation that proves the design.
7. **Decide under project constraints.** Prefer the existing API style. When recommending a newer API, state the minimum version, interop cost with Vue 2 or the compatibility build, and the fallback.
8. **Implement or review, then verify.** Keep the change scoped. Run project-native type, lint, test and build commands plus one task-specific scenario. Report evidence, unverified assumptions and residual risk.

### Child selection

All four children are independently selectable. Never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `vue-components` | SFC structure, props/emits, `v-model`, slots, attrs, async components, provide/inject or composables shape the task. | The question is why a value does or does not update, or where shared state lives. | `vue-reactivity`, `vue-routing-state` |
| `vue-reactivity` | Ref/reactive choice, destructuring loss, computed, watcher timing, cleanup, effect scope or store reactivity is central. | The component contract or route/store topology is the real subject. | `vue-components`, `vue-routing-state` |
| `vue-routing-state` | Vue Router records/guards/lazy loading, URL state, Pinia/Vuex structure, SSR state or client cache invalidation. | The task is a local UI interaction with no navigation or shared state. | `vue-components`, `vue-reactivity` |
| `vue-testing` | Component behavior, router/store integration, async UI assertions, accessibility assertions or SSR compatibility must be proven. | Existing tests already prove the change and no new level is needed. | Run the project's existing tests |

### Cross-domain composition

Add a cross-domain skill only for a concern the task actually has:

- `frontend` / `frontend-*` for layout, navigation, forms, feedback, accessibility method or design-system governance.
- `typescript` for non-trivial SFC, prop, route or store typing. Do not repeat language mechanics.
- `state-management` when the question is vendor-neutral store or server-state policy; `vue-routing-state` owns Vue integration.
- `testing` for strategy, fixtures, mocking policy or CI; `vue-testing` owns the Vue harness.
- `frontend-accessibility` for the accessibility standard; `performance` only when a budget or measurement exists.
- `nuxt` (planned) when Nuxt routing, data, SSR or deployment conventions dominate.

A narrow component task loads one child and at most one adjacent skill. Loading the whole frontend, state and testing catalogs produces contradictory advice and hides the decision.

## Correctness, security and operations

- **Discover before advising.** Vue 3.5 is the current line (3.5.47 at this check); Vue 2.7 is the last 2.x (2.7.16) and is end-of-support. APIs such as `<script setup>`, `defineModel`, `defineExpose`, multiple root nodes, Teleport, Suspense and `emits` option are Vue 3. Do not apply them to a Vue 2 project or assume the `@vue/compat` migration build behaves like clean Vue 3.
- **Respect the rendering model.** Do not give SPA advice to an SSR app. Server-created state, payload serialization, client-only code and hydration are part of the design, not a later fix.
- **Server is a trust boundary.** Client route guards are UX, never authorization. Enforce authorization at the API or server data boundary.
- **One source of truth per value.** Do not copy props into state, store derived values, or keep both URL and store copies of the same filter. Derive unless the value must survive independently.
- **Reactivity is a dependency graph.** Prefer `computed` for derivation, watchers for external effects, and scoped cleanup for every subscription.
- **Hydration is a correctness property.** The first client render must match the server output. Time, randomness, locale and browser-only values need a deliberate strategy, not a suppression.
- **Accessibility survives Vue.** Preserve native semantics, labels, names, focus order and keyboard behavior. A wrapper component must forward the behavior of the element it replaces.
- **Measure before optimizing.** `shallowRef`, `v-once`, `v-memo` and component splitting are not substitutes for a profile.
- **Testing follows user behavior.** Prefer behavior and integration tests over snapshots of internals. SSR and hydration paths need their own smoke check.

Version-dependent advice: `defineModel` (stable from 3.4), `useTemplateRef` and reactive props destructure (3.5), `onWatcherCleanup` (3.5), Suspense and Teleport behavior, Vue 2 filters, `$listeners`, `$scopedSlots` and `Vue.observable` all depend on the installed major. Confirm the version before relying on any of them.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Vue 2/3 conflation (Vue 3 API in a Vue 2 tree) | Re-check the lockfile and the Vue major; restate the supported API set; add the migration prerequisite or a Vue 2-valid alternative |
| Reactivity loss (destructured `reactive`, replaced object, primitive returned from a composable) | Trace the dependency, return refs/getters or `toRefs`, and add a test that changes the source and observes the consumer |
| Watcher misuse (derive in a watcher, missing cleanup, deep watch on a large object) | Move derivation to `computed`, scope and clean the effect, narrow the source |
| Store overreach (all state in Pinia/Vuex, duplicated server data) | Name the owner per value, delete copies, reset on logout, keep URL state in the URL |
| SSR leakage (module-level mutable state, browser globals in setup) | Create state per request, move browser work into `onMounted`, pass request context explicitly |
| Route guard mistake (loop, hung async guard, client-only authorization) | Add a terminating condition, handle errors, and enforce authorization on the server |
| Hydration mismatch (time/random/locale markup, client-only branch) | Make server and client output identical or isolate client-only rendering deliberately |
| Component-library mixing | Return to the existing design system or record an explicit migration decision |
| Over-composition (all four children plus whole catalogs) | Return to the selection table and justify each loaded skill by a concrete concern |
| Blocked (unknown Vue major or SSR mode, no reproduction, missing authorization context) | Report `blocked`, state the missing evidence and the smallest decision needed; do not present a conditional guess as verified |

## Verification and completion criteria

Run the project's own commands, not substitutes. Record exact commands and distinguish **passed**, **failed** and **not run**.

Typical evidence, adjusted to the discovered toolchain:

```bash
node -p "require('vue/package.json').version"
pnpm exec vue-tsc --noEmit          # or the project's type-check command
pnpm exec eslint .                  # or the project's lint command
pnpm test                           # or the project's unit/component runner
pnpm build                          # production build
```

Add the task-specific check: a component test for the interaction, a route guard test for direct URL entry, an SSR or hydration smoke check, an accessibility scan of the changed view, or a bundle check when size is in scope. For a review, state the severity and the evidence behind each finding.

Complete when:

- the Vue version, API style, framework owner and rendering model are recorded with evidence;
- the ownership map and touched boundaries are explicit;
- selected and deliberately rejected children are justified;
- loading, empty, error, unauthorized and success paths are covered where they exist;
- accessibility and security implications are addressed, not deferred silently;
- the relevant checks ran and their results are reported;
- unverified assumptions and residual risk are listed with a next check.

## Related first-party skills

Load on demand; none is mandatory. If a named skill is absent in the installed set, use this family's method and record the gap.

- `vue-components`, `vue-reactivity`, `vue-routing-state`, `vue-testing` — the four children. Select with the table above.
- `frontend` and `frontend-*` (ready) — layout, navigation, forms, feedback, accessibility and design-system method. The Vue family owns Vue adaptations, not shared UI method.
- `typescript` (ready) — SFC generics, prop/emit typing, route and store typing.
- `state-management` (ready) and its children — vendor-neutral store and server-state policy.
- `testing` (ready) and its children — test pyramid, fixtures, mocking policy and CI.
- `frontend-accessibility` (ready) and `performance` (ready) — the canonical homes for accessibility and performance method.
- `nuxt` (planned) and its children when present — Nuxt routing, data, SSR and deployment conventions.

## External recommendations

None. No external Vue skill is recommended for this family. Use the official Vue documentation, the project's conventions, and its existing design system. If an external recommendation is added later, it must be optional, disabled by default, license-checked and never bundled.

## Sources

- Vue core, npm registry, https://registry.npmjs.org/vue/latest: latest `3.5.47`; last 2.x `2.7.16`. Checked 2026-12-08.
- Vue documentation, https://vuejs.org/guide/introduction.html and https://vuejs.org/guide/quick-start.html: application model, SFCs, API styles. Checked 2026-12-08.
- Vue documentation, https://vuejs.org/guide/scaling-up/state-management.html and https://vuejs.org/guide/scaling-up/ssr.html: state ownership and SSR/hydration. Checked 2026-12-08.
- Vue Router, https://router.vuejs.org/: routing guide; npm latest `5.6.1`, last 4.x `4.6.5`, last 3.x `3.6.5`. Checked 2026-12-08.
- Pinia, https://pinia.vuejs.org/: store guide; npm latest `4.1.0`, last 2.x `2.3.1`. Checked 2026-12-08.
- Vue 2 documentation, https://v2.vuejs.org/: legacy behavior and end-of-support status. Checked 2026-12-08.
- The project's installed `vue`, router, store and test packages and lockfile are authoritative for what applies.

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Running stack discovery, building the ownership map, choosing children or planning a vertical slice |
| [Failure modes](references/failure-modes.md) | A reactivity loss, SSR leak, guard mistake or hydration mismatch needs a cause and recovery path |
| [Sources](references/sources.md) | Verifying which Vue page, package version or release note supports a claim, or recording dated evidence |
