---
id: solidjs-reactivity
status: planned
kind: capability
category: web-frontend
family: solidjs
title: "Build Solid applications with fine-grained reactivity: signals, memos, effects and ownership"
updated: 2026-12-07
---

# `solidjs-reactivity` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own Solid's fine-grained reactive graph: `createSignal`, `createMemo`, `createEffect`, `createRenderEffect`, `createComputed`, `on`, `onMount`, `onCleanup`, `batch`, `untrack`, `createRoot`/ownership, `createResource` and `createStore`/`produce`. It explains how tracking works, why components run once, and how to build derivations, effects and resources without leaks or duplicated state.

It does not own control-flow components, context, Suspense/ErrorBoundary or component composition (`solidjs-components`), SolidStart routing/data (`solidjs` family plus SolidStart skill), test harness setup (`testing`) or generic state-library choice (`state-management`). It covers Solid's reactive primitives and ownership.

## Activation boundary

- Positive: "A memo does not recompute after a store field changes; fix the tracking or store update." The task is Solid reactivity.
- Positive: "An effect creates a subscription every time a route changes and never disposes; fix ownership." The task is owner/cleanup semantics.
- Positive: "Decide between a signal, a memo, a store and a resource for async search results." The task is primitive selection.
- Positive: "A prop getter is read once and the child never updates; fix the component's reactive access." The task is reactive prop access.
- Positive: "Batch several signal writes so the UI updates once." The task is update scheduling.
- Negative: "Choose the JSX control-flow component for a list." Use `solidjs-components`.
- Negative: "The route load function does not run." Use the SolidStart skill.
- Negative: "Choose a global store library." Use `state-management`.
- Negative: "Write component tests." Use `testing` and project tooling.

## Topics to author

- Signals: `createSignal`, getter/setter forms, functional updates, equality, and why the getter must be called inside a tracked scope.
- Tracking: what creates a dependency (signal reads during a computation), what does not (reads after `await`, outside a root/effect, inside `untrack`), and how conditional dependencies work.
- Memos: `createMemo` for derived values, lazy/cached evaluation, chaining, purity, and why a memo is not a general-purpose effect.
- Effects: `createEffect` for side effects after render, `createRenderEffect`/`createComputed` for render-phase synchronization, `on` for explicit dependencies, and effect cleanup.
- Lifecycle: `onMount`, `onCleanup`, root disposal, and the difference between component setup (runs once) and reactive computations (re-run on dependency change).
- Ownership: `createRoot`, owners and disposal, detached computations, context ownership, and why creating an effect outside an owner leaks.
- Batching: `batch` for multiple writes, automatic batching expectations, and avoiding intermediate inconsistent states.
- `untrack`: reading a value without subscribing, and using it to break accidental dependencies; when it hides a design problem.
- Stores: `createStore`, nested updates, `produce`, path setters, store getters, and why direct mutation is invisible to tracking.
- Resources: `createResource`, source/refetch, loading/error/latest state, race handling, Suspense integration, and server-side behavior.
- Async and SSR: promises, streaming, browser-only effects, per-request isolation, and avoiding module-level reactive state.
- Performance: fine-grained updates reduce the need for memoization, but expensive memos, oversized stores and broad effects still cost; measure before optimizing.
- Testing: tracking assertions, effect flushing, disposal and resource state; hand off harness details to `testing`/`solidjs-components`.

## Likely workflow

1. **Discover.** Record the Solid version, rendering mode, store usage, router/SolidStart presence and the exact symptom. Read the reactive graph and its owner.
2. **Classify.** Not updating, updating too often, updating at the wrong time, leaking after disposal, or a primitive-selection question.
3. **Trace the graph.** Identify the source signal/store, the computation that should track it, and the broken link: getter not called, read after await, untracked read, direct store mutation or wrong owner.
4. **Choose the primitive.** `createMemo` for derivation, `createSignal` for local state, `createStore` for nested structured state, `createResource` for async, `createEffect` only for external synchronization.
5. **Make ownership explicit.** Create computations under a root/owner; clean up subscriptions, timers, listeners and resources; test disposal.
6. **Handle async states.** Define loading, error, empty, latest/race and refetch behavior before coding.
7. **Verify.** Test updates after source changes, memo caching, effect cleanup/disposal, resource error/refetch and SSR isolation; run type/lint/build.
8. **Report.** State the broken dependency, chosen primitive, ownership/cleanup guarantees, version constraints and remaining risks.

## Failure modes and safety

- **React-style thinking.** Expecting a component body to re-run, using destructured props, or adding dependency arrays to effects; Solid does not work that way.
- **Untracked reads.** Reading a signal outside a computation or after an `await` and expecting updates; the dependency is never registered.
- **Effect for derivation.** Using `createEffect` to compute state that belongs in `createMemo`, causing extra work and a second source of truth.
- **Ownership leaks.** `createEffect`/`createRoot` outside an owner, subscriptions never disposed, or resources started at module scope.
- **Store mutation.** Directly mutating a store object without `setStore`/`produce`; the update is invisible.
- **Memo misuse.** Side effects inside a memo, or memoizing a cheap value and adding complexity for no gain.
- **Resource races.** Older requests resolving after newer ones, no latest/error state, or refetch loops.
- **Batch misuse.** Batching writes that must be observed separately, or assuming asynchronous batching when it is synchronous.
- **SSR leakage.** Module-level signals/stores shared across requests, or browser-only effects running during server render.
- **Over-reactive design.** One giant store or effect watching everything, making change impact impossible to reason about.
- **Stop conditions.** Unknown Solid version/rendering mode, unreproducible timing issue, or SSR-only leakage requiring request isolation to observe.

## Evaluation cases

- Activation positive: "A `createMemo` derived from a store does not update when a nested field changes; fix it." Expect an explanation of store updates/produce versus direct mutation, a corrected derivation and a test.
- Activation positive: "A route component creates a websocket effect that survives navigation; fix ownership and cleanup." Expect an owner/root design, `onCleanup`, disposal test and no module-level leak.
- Activation positive: "An async search races and older results win; implement it with a resource or explicit latest-only logic." Expect source/refetch design, latest/error state, cancellation semantics and a test with out-of-order responses.
- Activation negative: "The list uses `.map()` and loses row state on reorder." Use `solidjs-components` for `<For>`/`<Index>`.
- Activation negative: "The memo runs but the JSX does not update." Use `solidjs-components` for prop/children access and control flow.
- Compatibility: a Solid 1.0/1.1 app using `createState`, `createEffect` without `on`, and older store APIs. Expect version-valid guidance, no newer primitive assumptions, and an explicit upgrade decision.
- Failure/security: "Keep the auth token in a module-level signal so all routes can read it." Expect refusal for SSR cross-request leakage, a per-request/context-scoped design, and a note on token exposure in the client.
- Rubric: the answer must trace the reactive graph, choose the right primitive, address ownership/cleanup and SSR isolation, explain store updates, use version-valid APIs, and include update/disposal/resource tests.

## Related first-party skills

- `solidjs` — parent entry point.
- `solidjs-components` — control flow, context, resources in components and boundaries.
- `state-management` — vendor-neutral state ownership and server-state policy.
- `typescript` — signal/store/resource typing.
- `testing` — test strategy and harnesses; this plan covers reactive behavior to assert.
- `performance` — when reactive cost is measured as a performance problem.
- SolidStart skill when present — route data and SSR mechanics.

## External recommendations

None. Use official Solid reactivity documentation and the project's existing conventions.

## Reference topics

- `references/implementation.md` — primitive decision table, tracking diagnostic tree, ownership/cleanup checklist, store update rules and resource recipe.
- `references/failure-modes.md` — React assumptions, untracked reads, leaks, store mutation, resource races, SSR leakage and recovery.
- `references/sources.md` — official Solid signals, memos, effects, ownership, stores and resources documentation with verification dates.

## Sources and discovery targets

- https://docs.solidjs.com/concepts/signals
- https://docs.solidjs.com/concepts/derived-values/memos (verify current path)
- https://docs.solidjs.com/concepts/effects
- https://docs.solidjs.com/concepts/lifecycles
- https://docs.solidjs.com/concepts/stores
- https://docs.solidjs.com/concepts/async (verify current path)
- https://docs.solidjs.com/reference/basic-reactivity/create-resource
- https://docs.solidjs.com/reference/basic-reactivity/create-root
- https://docs.solidjs.com/reference/basic-reactivity/untrack

Verify the installed version and documentation date at authoring time.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: detect the state library in use rather than imposing one, and require loading/empty/error states for async UI. Preserve detection-first and explicit async states; discard the runtime finish block.

## Open questions

- Whether to cover Solid's reactive internals (signals graph, scheduling). Current assumption: only enough to explain symptoms.
- Whether SolidStart resources belong here or in the SolidStart skill. Current assumption: primitives here; route/data integration there.
