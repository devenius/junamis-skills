---
id: vue-reactivity
status: planned
kind: capability
category: web-frontend
family: vue
title: "Build Vue applications using version-matched conventions: refs, computed, watchers and cleanup"
updated: 2026-12-07
---

# `vue-reactivity` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own Vue's reactivity system: `ref`, `reactive`, `shallowRef`/`shallowReactive`, `computed`, `watch`/`watchEffect`, watcher flush timing, cleanup, `effectScope`, `toRef`/`toRefs`, `readonly`, `markRaw`, `nextTick` and the rules that preserve or break dependency tracking. This capability answers "why did this update, why did it not, and what is the cheapest correct dependency model".

It does not own component props/emits/slots (`vue-components`), router/Pinia integration (`vue-routing-state`), test harness setup (`vue-testing`), generic state-library selection (`state-management`) or rendering/SSR strategy beyond reactivity-specific hydration notes (`vue`, framework skills). It is not a general JavaScript reactivity primer.

## Activation boundary

- Positive: "A `computed` stops updating after we destructure the reactive store; find and fix the dependency break." The task is reactivity tracking.
- Positive: "A deep watcher fires on every nested change and causes an expensive request storm; redesign the dependency." The task is watcher scope/timing.
- Positive: "We need a shared reactive clock/composable that cleans up correctly across components and SSR." The task is effect scope and cleanup.
- Positive: "Decide between `ref`, `reactive`, `shallowRef` and a plain value for a large immutable dataset." The task is reactivity model selection.
- Negative: "Design the component's props and slots." Use `vue-components`.
- Negative: "Move filters to Vue Router query params." Use `vue-routing-state`.
- Negative: "The store should be Pinia instead of a composable." Use `state-management` for the architectural choice; this plan covers reactivity mechanics.
- Negative: "Hydration mismatch on the timestamp." Use the SSR/rendering guidance in `vue` or the framework skill.

## Topics to author

- `ref` versus `reactive`: when each is appropriate, `.value` ergonomics, template unwrapping, losing reactivity by destructuring or reassigning, and why `reactive` is not a drop-in object replacement.
- Shallow versus deep reactivity: `shallowRef`, `shallowReactive`, `markRaw`, frozen/immutable data, third-party instances and performance/memory tradeoffs.
- `computed`: lazy evaluation, caching, purity, writable computed, chaining, and avoiding side effects or async work inside computed.
- Watchers: `watch` versus `watchEffect`, source shapes (getter, ref, reactive object, array), `deep`, `immediate`, `once`, flush timing (`pre`/`post`/`sync`), and when a watcher is the wrong tool.
- Cleanup: `onCleanup`/`onWatcherCleanup` for requests, timers and subscriptions; `onUnmounted`; abort controllers; and cleanup ordering.
- Effect scope: `effectScope`, detached scopes, composable lifecycle, shared global effects and why module-level watchers leak.
- Reactivity utilities: `toRef`, `toRefs`, `unref`, `isRef`, `readonly`, `triggerRef`, `nextTick`; their correct and incorrect uses.
- Dependency tracking mechanics: what gets tracked during render/computed/effect, conditional dependencies, and why accessing a value outside the active effect does not subscribe.
- Async reactivity: awaiting inside watchers/composables, stale results, loading/error state and the difference between a computed and an async resource.
- SSR implications: per-request state isolation, avoiding module-level reactive singletons, serializing state and client-only reactive sources.
- Performance: avoiding oversized reactive graphs, deep watchers on lists, unnecessary computed chains and excessive `sync` watchers.
- Vue 2 differences where relevant: `Vue.observable`, `$set`/`$delete`, array index caveats and the Composition API plugin; gate all advice on the detected version.

## Likely workflow

1. **Discover.** Record the Vue major, API style, whether Pinia/Vuex is present, SSR mode and the exact symptom. Read the composable/store and the component that consumes it.
2. **Classify.** Not updating, updating too often, updating at the wrong time, leaking after unmount, or a model choice question. Each has a different root cause.
3. **Trace the dependency.** Identify the reactive source, the effect that should track it, and the point where the link is broken (destructure, copy, reassignment, raw object, wrong scope).
4. **Choose the cheapest model.** Prefer a plain value for immutable data, `shallowRef` for large replacements, `ref` for primitives and `reactive` only when property-level tracking is genuinely needed.
5. **Replace watchers with derivation where possible.** If the value can be computed from existing state, use `computed`; keep watchers for external effects.
6. **Make effects scoped and clean.** Tie watchers/timers/requests to component or explicit scope, include cleanup, and test unmount behavior.
7. **Verify.** Unit-test the composable directly or through a host, test dependency changes and cleanup, check SSR render for module-level leakage, and run type/lint/build.
8. **Report.** State the broken dependency, the chosen model, cleanup guarantees, performance implications and any version-specific behavior.

## Failure modes and safety

- **Destructuring loss.** `const { count } = reactive(state)` or returning primitives from a composable; the consumer gets a snapshot.
- **Reassignment loss.** `state = reactive({...})` replacing the binding or replacing a nested object without preserving the reactive proxy where consumers hold the old one.
- **Computed side effects.** Fetching, mutating or logging inside `computed`; repeated evaluation and unpredictable behavior.
- **Watcher storms.** Deep watchers on large lists, `sync` watchers triggering cascades, or watchers that write the value they watch.
- **Missing cleanup.** Intervals, listeners, observers and in-flight requests surviving unmount; state updates after teardown.
- **Module-level singleton state.** Reactive state created at module scope shared across SSR requests and users.
- **Wrong flush timing.** Reading the DOM before `post` flush, or expecting a watcher to run before render when it runs after.
- **Over-reactive graphs.** Making large immutable datasets deeply reactive, causing memory and CPU cost.
- **Vue 2 assumptions.** Using `$set` in Vue 3, or expecting Vue 3 proxy behavior in Vue 2; mixing composition-api plugin limitations with native Vue 3.
- **Stop conditions.** Unknown Vue major, unreproducible timing issue, or SSR-only leakage that requires production request isolation to observe.

## Evaluation cases

- Activation positive: "A composable returns `{ user, isLoading }` from a `reactive` object and consumers never see updates; fix it without changing the API shape unnecessarily." Expect an explanation of destructuring loss, `toRefs`/getter or ref-based return, and tests proving updates.
- Activation positive: "A deep watcher on a 10,000-item array fires on every cell edit and triggers a save per keystroke; redesign it." Expect dependency narrowing, debounce/queue at the effect boundary, `shallowRef` or immutable replacement where appropriate, and cleanup.
- Activation positive: "Create a `useInterval` composable that works in SSR, pauses when the tab is hidden and cleans up on unmount." Expect scope, cleanup, SSR guard, visibility handling and tests with fake timers.
- Activation negative: "Props are not updating in the child." Use `vue-components`; this may be a prop contract issue rather than reactivity tracking.
- Activation negative: "The route query and the store disagree." Use `vue-routing-state`.
- Compatibility: a Vue 2.6 project using `Vue.observable`, `$set` and Options API watchers. Expect version-valid guidance, no `watchEffect`/`effectScope`/`toRefs` assumptions unless the composition plugin provides them, and an explicit migration decision.
- Failure/security: "Cache the current user in a module-level reactive object so every request reuses it." Expect refusal, an explanation of cross-request data leakage in SSR, and a per-request store/context design.
- Rubric: the answer must trace the broken dependency, choose the least reactive model that works, address cleanup and SSR isolation, use version-valid APIs, and include a test for update and teardown behavior.

## Related first-party skills

- `vue` — parent entry point.
- `vue-components` — props/emits/slots and composable boundaries.
- `vue-routing-state` — reactivity inside router and Pinia.
- `vue-testing` — composable and component tests, fake timers and SSR checks.
- `state-management` — vendor-neutral state ownership and store choice.
- `typescript` — ref/computed generics and typed composables.
- `performance` — when reactivity cost becomes a measured performance problem.

## External recommendations

None. Use official Vue reactivity documentation and the project's existing conventions.

## Reference topics

- `references/implementation.md` — ref/reactive decision table, watcher diagnostic tree, cleanup checklist, effect-scope patterns and SSR isolation rules.
- `references/failure-modes.md` — destructuring/reassignment loss, watcher storms, leaks, flush-timing errors and recovery.
- `references/sources.md` — official Vue reactivity, computed, watcher, effect-scope and SSR documentation with verification dates.

## Sources and discovery targets

- https://vuejs.org/guide/essentials/reactivity-fundamentals.html
- https://vuejs.org/guide/essentials/computed.html
- https://vuejs.org/guide/essentials/watchers.html
- https://vuejs.org/api/reactivity-core.html
- https://vuejs.org/api/reactivity-advanced.html
- https://vuejs.org/api/reactivity-utilities.html
- https://vuejs.org/guide/scaling-up/ssr.html
- https://v2.vuejs.org/v2/guide/reactivity.html for Vue 2 caveats, with support status verified separately.

Verify version/date at authoring time. Vue 2 and Vue 3 reactivity differ materially.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: detect the state library in use rather than imposing one, and treat loading/empty/error states as part of data-driven UI. Preserve detection-first and explicit async states; discard the runtime finish block.

## Open questions

- Whether to cover Vue's reactivity internals (proxy traps, dependency maps). Current assumption: only enough to explain symptoms; no implementation-level deep dive.
- Whether async-data composables belong here or in `vue-routing-state`. Current assumption: reactivity mechanics here, data/cache policy there.
