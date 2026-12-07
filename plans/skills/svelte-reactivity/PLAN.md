---
id: svelte-reactivity
status: planned
kind: capability
category: web-frontend
family: svelte
title: "Build Svelte applications and reusable components: version-specific runes or legacy syntax, stores and effects"
updated: 2026-12-07
---

# `svelte-reactivity` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own Svelte's reactivity: runes (`$state`, `$derived`, `$effect`, `$props`, `$bindable`) and legacy syntax (`let`, `$:`, stores) as **version-specific alternatives**, plus stores (writable/readable/derived/custom), context, lifecycle, cleanup, SSR safety and the rules that make updates predictable. It answers "why did this update, why not, and which reactivity generation should this code use".

It does not own component props/snippets/events API (`svelte-components`), SvelteKit routing/load/form actions (SvelteKit skill), test harness setup (`svelte-testing`), generic state-library choice (`state-management`) or rendering/hydration strategy beyond reactivity-specific notes (`svelte` family). It is not a general JavaScript reactivity primer.

## Activation boundary

- Positive: "A `$state` array mutates but a `$derived` value does not update; fix the dependency." The task is runes reactivity.
- Positive: "A legacy `$:` statement runs before a dependency is initialized; restructure the reactive graph." The task is legacy reactive-statement ordering.
- Positive: "A store subscription leaks and updates after the component is destroyed." The task is store lifecycle/cleanup.
- Positive: "Decide between `$state`, `$derived`, a store and a context value for a shared filter." The task is reactivity-model selection.
- Positive: "Migrate a component's `$:` statements to `$derived`/`$effect` correctly." The task is runes migration.
- Negative: "Design the component's props and snippets." Use `svelte-components`.
- Negative: "The route data is stale after navigation." Use the SvelteKit skill or `state-management`.
- Negative: "Choose a global store library." Use `state-management`.
- Negative: "The page hydrates with mismatched markup." Use the Svelte rendering/SSR guidance in `svelte` or SvelteKit.

## Topics to author

- Runes: `$state`, `$state.raw`, `$state.snapshot`, `$derived`, `$derived.by`, `$effect`, `$effect.pre`, `$props`, `$bindable`, `$inspect` and `untrack`. Explain deep versus shallow state and when raw state is appropriate.
- Rune rules: where runes can be used, top-level component scope, `$derived` versus `$effect`, effect cleanup, and why writing state inside `$derived` is wrong.
- Legacy reactivity: `let` declarations, `$:` reactive statements, dependency detection, ordering, top-level-only constraints and the pitfalls of implicit dependencies.
- Stores: `writable`, `readable`, `derived`, custom stores, `get`, auto-subscription with `$store`, subscription cleanup, and store contracts.
- Store versus rune state: module-level stores for shared state, `$state` for local/component state, context for scoped sharing, and avoiding a store for everything.
- Context: `setContext`/`getContext`, symbol keys, reactive context values, provider scope and SSR isolation.
- Lifecycle: `onMount`, `onDestroy`, `tick`, `$effect` timing, `beforeUpdate`/`afterUpdate` in legacy, and when DOM work belongs in an effect/action.
- Derived versus effect: compute values with `$derived`/`$:`, reserve effects for external synchronization (DOM, subscriptions, analytics) and include cleanup.
- Async reactivity: promises in templates (`{#await}`), loading/error states, race conditions, cancellation and the boundary with SvelteKit `load`.
- SSR: per-request state, avoiding module-level mutable stores, `browser` guards, serialization and hydration-safe initial values.
- Performance: deep state on large structures, over-broad effects, unnecessary store subscriptions and derived chains.
- Migration: legacy `$:` to `$derived`/`$effect`, `export let` to `$props`, stores retained where appropriate, and incremental mixed-mode rules.

## Likely workflow

1. **Discover.** Record the Svelte major and syntax mode (runes/legacy/mixed), SvelteKit presence, store usage, SSR mode and the exact symptom. Read the component/store and its consumers.
2. **Classify.** Not updating, updating too often, updating at the wrong time, leaking after destroy, or a model-selection/migration question.
3. **Trace the dependency.** Identify the reactive source, the consumer and the broken link: non-reactive copy, missed mutation, wrong rune, implicit `$:` dependency, or unscoped store.
4. **Choose the generation-appropriate model.** Runes: `$derived` for derivation, `$state` for local mutable state, `$effect` for external sync. Legacy: `$:` for derivation, stores for shared state.
5. **Make lifecycle explicit.** Clean up subscriptions, timers and listeners; tie effects to component lifetime; guard browser-only work for SSR.
6. **Handle async states.** Define loading, error, empty, cancellation and retry before coding.
7. **Verify.** Test updates after source changes, teardown behavior with fake timers, SSR render isolation and migration parity; run `svelte-check`, tests and build.
8. **Report.** State the broken dependency, chosen model, cleanup guarantees, version constraints and remaining risks.

## Failure modes and safety

- **Rune/legacy mixing.** Using `$state` in a legacy component that the compiler does not treat as runes mode, or mixing `export let` and `$props()` without a clear boundary.
- **Deep-state surprise.** Mutating a nested object that is not deeply reactive (`$state.raw` or a plain object), so the template does not update.
- **Effect for derivation.** Using `$effect` to compute a value that should be `$derived`; extra renders and a second source of truth.
- **Effect loops.** An effect that writes state it reads, directly or through a store.
- **Legacy ordering.** `$:` statements that depend on declarations that are not yet initialized, or implicit dependencies the compiler cannot see.
- **Store leaks.** Manual subscriptions without unsubscribe, or module-level subscriptions that outlive the component.
- **SSR singleton.** A writable store at module scope holding request/user data; cross-request leakage.
- **Context loss.** Destructuring a context object once and losing updates; string keys colliding.
- **Browser globals.** `window`/`localStorage` at module scope, breaking SSR/prerender.
- **Over-reactivity.** Deep state on large immutable datasets, or effects watching broad objects and firing constantly.
- **Migration regressions.** Mechanical `$:` → `$effect` conversion that changes timing or creates loops; behavior not pinned by tests.
- **Stop conditions.** Unknown Svelte major/syntax mode, unreproducible timing issue, or SSR-only leakage requiring request isolation to observe.

## Evaluation cases

- Activation positive: "A `$state` object is replaced by a plain object from an API and updates stop; fix it and preserve the public shape." Expect an explanation of deep state/proxies, a correct assignment or `$state` design and a test proving updates.
- Activation positive: "A legacy component has three interdependent `$:` statements and runs in the wrong order; restructure it." Expect a dependency graph, `$derived` or explicit function extraction, and behavior-preserving tests.
- Activation positive: "A writable store subscription updates a destroyed component; fix the lifecycle and check SSR." Expect auto-subscription or explicit unsubscribe, teardown test and per-request isolation.
- Activation positive: "Migrate `$:` derivations to `$derived` without turning them into effects." Expect a rule-based conversion, timing equivalence and tests for loading/error states.
- Activation negative: "The `bind:value` does not reach the parent." Use `svelte-components`.
- Activation negative: "The SvelteKit `load` result is stale after a form action." Use the SvelteKit skill.
- Compatibility: a Svelte 3/4 project using `$:`, `export let`, `writable` stores and `onMount`. Expect legacy-valid guidance, no rune assumptions, and an explicit decision about mixed-mode migration.
- Failure/security: "Cache the authenticated user in a module-level writable store so all requests share it." Expect refusal, an explanation of SSR cross-request leakage, and a per-request/context-scoped store design.
- Rubric: the answer must trace the dependency, choose the generation-appropriate primitive, address cleanup and SSR isolation, avoid effect-for-derivation, and include update/teardown/migration tests.

## Related first-party skills

- `svelte` — parent entry point.
- `svelte-components` — props/snippets/events and context boundaries.
- `svelte-testing` — reactivity, store and SSR tests.
- `state-management` — vendor-neutral store/state ownership and server-state policy.
- `typescript` — rune/store typing and `svelte-check`.
- `performance` — when reactivity cost becomes a measured problem.

## External recommendations

None. Use official Svelte runes, legacy-reactivity and store documentation.

## Reference topics

- `references/implementation.md` — runes/legacy decision table, derived-versus-effect tree, store lifecycle checklist, migration recipe and SSR isolation rules.
- `references/failure-modes.md` — mixing, deep-state, loops, ordering, leaks, SSR leakage and recovery.
- `references/sources.md` — official Svelte runes, legacy reactivity, stores and lifecycle documentation with verification dates.

## Sources and discovery targets

- https://svelte.dev/docs/svelte/what-are-runes
- https://svelte.dev/docs/svelte/$state
- https://svelte.dev/docs/svelte/$derived
- https://svelte.dev/docs/svelte/$effect
- https://svelte.dev/docs/svelte/legacy-reactive-statements (verify current path)
- https://svelte.dev/docs/svelte/stores
- https://svelte.dev/docs/svelte/context
- https://svelte.dev/docs/svelte/lifecycle-hooks
- https://svelte.dev/docs/kit/state-management (for SvelteKit SSR interaction; verify path)

Verify the installed major and documentation date at authoring time. Runes and legacy syntax have different semantics and cannot be blended casually.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: detect the state library in use rather than imposing one, and require loading/empty/error states for async UI. Preserve detection-first and explicit async states; discard the runtime finish block.

## Open questions

- Whether to cover Svelte's compiled reactivity internals. Current assumption: only enough to explain symptoms.
- Whether async data/resource guidance belongs here or in the SvelteKit skill. Current assumption: reactivity mechanics here; route data/caching there.
