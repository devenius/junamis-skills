---
id: vue-testing
status: planned
kind: capability
category: web-frontend
family: vue
title: "Build Vue applications using version-matched conventions: component behavior, rendering and SSR compatibility"
updated: 2026-12-07
---

# `vue-testing` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own **Vue-specific verification**: mounting components with Vue Test Utils, providing router/store/plugin context, asserting props/emits/slots and user-visible behavior, handling async updates, and smoke-testing SSR/hydration. It covers the Vue harness and the scenarios Vue components need; it does not own the overall test strategy.

It does not own test pyramid, fixtures, contract/load testing or CI topology (`testing`, `testing-*`), generic accessibility auditing (`frontend-accessibility`), reactivity design (`vue-reactivity`) or route/store architecture (`vue-routing-state`). It verifies those designs and reports failures back.

## Activation boundary

- Positive: "Write tests for a Vue form component with validation, async submit and server errors." The task is component behavior testing.
- Positive: "Our tests use `wrapper.vm` internals and break on refactors; rewrite them around DOM behavior." The task is test design for Vue.
- Positive: "A component uses `provide`/`inject` and slots; test it with real providers and a router." The task is Vue test setup.
- Positive: "Add an SSR/hydration smoke test for the checkout page." The task is Vue SSR compatibility verification.
- Negative: "Design the repository's test strategy and coverage gates." Use `testing`.
- Negative: "The component does not update after a store change." Use `vue-reactivity` or `vue-routing-state`; the test may reproduce it, but the fix is elsewhere.
- Negative: "Audit WCAG compliance." Use `frontend-accessibility`.
- Negative: "Run an E2E purchase flow across three services." Use `testing` and the E2E tooling skill.

## Topics to author

- Test levels: pure composable/function, component with VTU, feature integration with router/store, SSR/hydration and E2E; what each can prove.
- Mounting: `mount` versus `shallowMount`, when stubs hide the behavior under test, global plugins/components/directives, and rendering slots.
- Querying: accessible roles/labels/text first, avoiding `wrapper.findAll('div')` and implementation selectors; when `data-testid` is justified.
- Interaction: triggering DOM events versus user-event-style helpers, `v-model` updates, keyboard behavior, focus and form submission.
- Contract assertions: props, emitted events (`wrapper.emitted()`), slot content and exposed methods; assert observable outcomes where possible.
- Async: `await nextTick()`, `flushPromises`, watcher flush timing, fake timers and avoiding arbitrary sleeps; asserting loading then settled state.
- Router testing: real router versus mocked `$route`/`$router`, navigation guards, route params, redirects and direct-entry scenarios.
- Pinia/store testing: `createPinia` per test, initial state, actions/getters, plugins, and resetting between tests; testing SSR per-request isolation.
- Provide/inject and plugins: symbol keys, defaults, optional injections and testing missing-provider behavior.
- Network mocking: MSW or the project's boundary mock, error/latency scenarios, and avoiding mocks of internal modules.
- Accessibility: accessible names/roles, focus order, keyboard interaction, `aria-live` and axe integration as a supplement to manual review.
- SSR/hydration: `renderToString`, payload state, hydration warnings, client-only branches and route-level smoke tests where the framework supports them.
- Snapshots and visual regression: when a small DOM snapshot is useful, why large snapshots hide regressions, and review discipline.
- Flake control: shared module state, timers, unhandled promise rejections and test isolation.

## Likely workflow

1. **Discover.** Identify the runner (Vitest/Jest), DOM environment, VTU version, Vue major, existing setup files, router/store helpers and CI commands.
2. **Choose the level.** Prefer a composable or component test; use an integration test when router/store/providers are part of the behavior; reserve E2E for cross-service flows.
3. **Define scenarios.** Happy path, loading, empty, error, unauthorized, keyboard-only and SSR where relevant. Add a regression case for the bug.
4. **Build realistic context.** Use real router/Pinia/providers where practical; mock at the network or platform boundary. Reset state per test.
5. **Write behavior-first tests.** Query as a user, interact through the DOM, assert rendered output, emitted events and accessible state. Avoid `wrapper.vm` unless testing an exposed public method.
6. **Make async deterministic.** Await `nextTick`/`flushPromises`, use fake timers for debounce, and assert the condition rather than sleeping.
7. **Add accessibility and SSR checks.** Assert names/roles/focus; add SSR smoke for routes that render on the server.
8. **Verify and report.** Run the narrow file, then the project's full test/type/lint commands. Report evidence, skipped/flaky cases, coverage gaps and unverified environments.

## Failure modes and safety

- **Implementation coupling.** Reaching into `wrapper.vm`, asserting internal refs or component structure; tests break on refactors and miss user breakage.
- **Stub overuse.** `shallowMount` stubbing the component whose behavior is under test, or stubs that no longer match the real contract.
- **Async flakiness.** Missing `await nextTick`, arbitrary timeouts, unresolved promises and fake timers mixed with real I/O.
- **Router mocks that lie.** Mocking `$route` with a shape the real router never produces, or skipping guard behavior.
- **Shared Pinia state.** Reusing one store instance across tests, causing order-dependent results.
- **Provider mismatch.** Missing an injected dependency, or testing with a default the app never uses.
- **Accessibility theater.** Axe-only checks without keyboard/focus verification, or checking a state that users never see.
- **SSR blind spot.** Testing only client rendering for a server-rendered route; hydration errors reach production.
- **Snapshot noise.** Large snapshots accepted without review.
- **Unsafe fixtures.** Real user data, production tokens or live endpoints in tests.
- **Stop conditions.** No runnable environment, non-deterministic time/network, or behavior only observable in a real browser/device/hydration environment.

## Evaluation cases

- Activation positive: "Test a Vue registration form: required fields, async availability check, submit error and keyboard-only completion." Expect user-visible queries, fake timers for debounce, MSW handlers, focus/error assertions and no sleeps.
- Activation positive: "Rewrite tests that assert `wrapper.vm.internalState` into behavior tests for a tabs component." Expect a prioritized inventory, role/keyboard interactions, slot content checks and a note on which tests to delete.
- Activation positive: "Add an SSR smoke test for a Pinia-backed product page and catch hydration warnings." Expect per-request store creation, `renderToString`/payload checks, hydration assertion and console-error capture.
- Activation negative: "Set coverage thresholds and CI sharding." Use `testing` and `devops-ci-cd`.
- Activation negative: "A computed value is stale in production." Use `vue-reactivity`.
- Compatibility: a Vue 2 project using `@vue/test-utils` v1, Jest and `wrapper.vm.$nextTick`. Expect version-valid helpers, no VTU v2/`flushPromises`/Composition API assumptions, and an explicit migration decision.
- Failure/security: "Use the production admin cookie in the test to exercise the real API." Expect refusal, a mocked or ephemeral test identity, and a note on secret handling and data isolation.
- Rubric: the answer must choose the right level, mount with realistic providers, query by accessible behavior, handle async deterministically, cover loading/empty/error/accessibility/SSR, and state what remains unverified.

## Related first-party skills

- `vue` — parent entry point.
- `vue-components` — component contract and slots/emits to test.
- `vue-reactivity` — composable and watcher behavior, fake timers and cleanup.
- `vue-routing-state` — router/store integration and SSR isolation.
- `testing` and `testing-*` — test strategy, fixtures, E2E, coverage and CI. This plan does not duplicate the pyramid.
- `frontend-accessibility` — accessibility standard and manual checks.
- `typescript` — typed test helpers and fixture factories where non-trivial.

## External recommendations

None. Use official Vue Test Utils, Vitest and project documentation.

## Reference topics

- `references/implementation.md` — test-level decision table, mounting/provider template, async recipe, router/Pinia harness and SSR smoke checklist.
- `references/failure-modes.md` — flakiness, stub drift, shared state, SSR gaps, accessibility theater and recovery.
- `references/sources.md` — official Vue Test Utils, Vitest and Vue SSR documentation with verification dates.

## Sources and discovery targets

- https://vuejs.org/guide/scaling-up/testing.html
- https://test-utils.vuejs.org/guide/
- https://vitest.dev/guide/
- https://mswjs.io/docs/
- https://vuejs.org/guide/scaling-up/ssr.html
- https://github.com/dequelabs/axe-core
- The project's installed runner, DOM environment and setup files.

Verify versions/dates at authoring time; VTU v1 and v2 differ substantially.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: loading, empty and error states are mandatory for data-driven components; forms need inline accessible errors; responsive behavior should be checked at realistic widths. These become test scenarios. Discard the runtime finish block.

## Open questions

- Whether Nuxt-specific testing belongs here or in a Nuxt testing child. Current assumption: Vue core here; Nuxt route/server testing in the Nuxt skill.
- How to treat visual regression. Current assumption: mention as a complement; do not require a vendor.
