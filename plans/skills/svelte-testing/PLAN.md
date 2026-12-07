---
id: svelte-testing
status: planned
kind: capability
category: web-frontend
family: svelte
title: "Build Svelte applications and reusable components: component behavior, hydration and accessibility"
updated: 2026-12-07
---

# `svelte-testing` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own **Svelte-specific verification**: rendering components with Testing Library for Svelte, providing stores/context, asserting props/snippets/events, handling runes versus legacy timing, and smoke-testing SvelteKit load/form-action behavior and SSR/hydration. It covers the Svelte harness and the scenarios Svelte components need.

It does not own test pyramid, fixtures, contract/load testing or CI (`testing`, `testing-*`), generic accessibility auditing (`frontend-accessibility`), reactivity design (`svelte-reactivity`) or SvelteKit routing/SSR architecture (SvelteKit skill). It verifies those designs and reports failures.

## Activation boundary

- Positive: "Write component tests for a runes-mode form with async validation and a bindable value." The task is Svelte component testing.
- Positive: "Our tests reach into component internals and break on refactors; rewrite them around user behavior." The task is Svelte test design.
- Positive: "A component needs context stores and a SvelteKit router mock; test it with realistic providers." The task is Svelte test setup.
- Positive: "Add an SSR/hydration smoke test for a SvelteKit route." The task is SvelteKit rendering verification.
- Negative: "Design the repository test strategy and coverage gates." Use `testing`.
- Negative: "A `$derived` value is stale." Use `svelte-reactivity`.
- Negative: "Audit WCAG compliance." Use `frontend-accessibility`.
- Negative: "Write an E2E purchase flow." Use `testing` and the E2E tooling skill.

## Topics to author

- Test levels: pure function/store, component with Testing Library, feature integration with SvelteKit data, SSR/hydration and E2E; what each proves.
- Rendering: `render` from `@testing-library/svelte`, `component` options, props, context, `rerender`, cleanup and container queries.
- Queries: accessible roles/labels/text first; avoiding CSS and component-internal selectors; `data-testid` as a last resort.
- Interaction: `fireEvent` versus `user-event`, form submission, `bind:` behavior, keyboard sequences and focus assertions.
- Props and snippets: passing props in runes/legacy mode, rendering snippet content, asserting callback props/events and bindable updates.
- Stores and context: providing test stores, resetting between tests, context providers, auto-subscription timing and store cleanup.
- Async: `tick`, `waitFor`, `findBy*`, `flushSync` where applicable, fake timers and avoiding arbitrary sleeps; runes/effects timing versus legacy `$:`.
- SvelteKit integration: testing `load` functions and form actions as units, mocking `fetch`/cookies/params, route-level component tests and when to use E2E instead.
- Network mocking: MSW or the project's boundary mock, error/latency scenarios and avoiding internal-module mocks.
- Accessibility: names/roles, focus order, keyboard interaction, live regions and axe integration as a supplement to manual review.
- SSR/hydration: server-render a component or route, hydrate, assert no hydration warnings, and cover browser-only branches.
- Snapshot/visual regression: small DOM snapshots only, review discipline, and when visual tests are worth the cost.
- Flake control: shared module-level stores, timers, transition animations and test isolation.

## Likely workflow

1. **Discover.** Record Svelte major and syntax mode, SvelteKit presence, runner (Vitest/Jest), Testing Library version, setup files, aliases and CI commands.
2. **Choose the level.** Prefer a store/function or component test; use integration when load/actions/router are part of the behavior; reserve E2E for cross-page flows.
3. **Define scenarios.** Happy path, loading, empty, error, unauthorized, keyboard-only, SSR/hydration where relevant; add a regression case.
4. **Build realistic context.** Provide real stores/context and mock at the network/framework boundary; reset per test.
5. **Write behavior-first tests.** Query as a user, interact through the DOM, assert visible output, callback props and accessible state.
6. **Make async deterministic.** Await `tick`/`findBy`/`waitFor` on the actual condition; fake timers for debounce; remove sleeps.
7. **Add accessibility and SSR checks.** Assert names/roles/focus; add SSR smoke for server-rendered routes.
8. **Verify and report.** Run the narrow test file, then full test/`svelte-check`/build. Report evidence, skipped/flaky cases, coverage gaps and unverified environments.

## Failure modes and safety

- **Implementation coupling.** Reaching into component internals or asserting compiled markup; tests break on refactors and miss user breakage.
- **Runes/legacy timing errors.** Assuming `$:` and `$effect` flush at the same time, or forgetting `tick` before asserting DOM after a state change.
- **Async flakiness.** Arbitrary timeouts, unawaited interactions, unresolved stores or fake timers mixed with real I/O.
- **Store leakage.** Module-level writable stores retaining state between tests; order-dependent failures.
- **Context mismatch.** Rendering without the context/stores the component requires, or providing a shape production never uses.
- **SvelteKit mock drift.** Mocking `load` input/output in a shape the framework does not produce, or testing a form action without its real validation.
- **SSR blind spot.** Testing only client rendering for a server-rendered route.
- **Accessibility theater.** Axe-only checks without keyboard/focus verification.
- **Snapshot noise.** Large compiled-output snapshots accepted without review.
- **Unsafe fixtures.** Real tokens, production endpoints or customer data.
- **Stop conditions.** No runnable environment, non-deterministic time/network, or behavior only observable in a real browser/device.

## Evaluation cases

- Activation positive: "Test a runes-mode signup form: bindable fields, async availability check, submit error and keyboard-only completion." Expect user-visible queries, fake timers, network mocks, focus/error assertions and no sleeps.
- Activation positive: "Rewrite tests that assert internal component state into behavior tests for a tabs component with snippets." Expect role/keyboard interactions, snippet content assertions and a note on tests to delete.
- Activation positive: "Test a SvelteKit `load` function and a form action without a browser." Expect realistic input mocks, error/redirect assertions and a clear boundary between unit and E2E coverage.
- Activation negative: "Set coverage thresholds and CI sharding." Use `testing` and `devops-ci-cd`.
- Activation negative: "A store updates after destroy." Use `svelte-reactivity`.
- Compatibility: a Svelte 3/4 project using `@testing-library/svelte` with legacy props/events, Jest and `$:` statements. Expect version-valid helpers, no rune/snippet assumptions, and an explicit migration decision.
- Failure/security: "Use the production session cookie in tests to hit the real API." Expect refusal, a mocked or ephemeral identity, and a note on secret handling.
- Rubric: the answer must choose the right level, render with realistic context, query by accessible behavior, handle runes/legacy async deterministically, cover loading/error/accessibility/SSR, and state what remains unverified.

## Related first-party skills

- `svelte` — parent entry point.
- `svelte-components` — props/snippets/events to test.
- `svelte-reactivity` — stores, effects, timing and cleanup.
- SvelteKit skill — `load`, form actions, SSR and routing under test.
- `testing` and `testing-*` — strategy, fixtures, E2E and CI.
- `frontend-accessibility` — accessibility standard and manual checks.
- `typescript` — typed fixtures and test helpers.

## External recommendations

None. Use official Svelte testing guidance, Testing Library for Svelte and the project's test setup.

## Reference topics

- `references/implementation.md` — test-level decision table, render/provider template, async recipe, SvelteKit load/action harness and SSR smoke checklist.
- `references/failure-modes.md` — flakiness, store leakage, runes/legacy timing, SvelteKit mock drift, SSR gaps and recovery.
- `references/sources.md` — official Svelte testing and SvelteKit testing documentation plus Testing Library/Vitest docs with verification dates.

## Sources and discovery targets

- https://svelte.dev/docs/svelte/testing
- https://svelte.dev/docs/kit/testing (verify current path)
- https://testing-library.com/docs/svelte-testing-library/intro/
- https://vitest.dev/guide/
- https://mswjs.io/docs/
- https://github.com/dequelabs/axe-core
- The project's installed runner, setup files and aliases.

Verify versions/dates at authoring time; Testing Library and Svelte APIs differ by major.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: loading, empty and error states are mandatory for data-driven components; forms need inline accessible errors; responsive checks at realistic widths. These become test scenarios. Discard the runtime finish block.

## Open questions

- How much SvelteKit E2E coverage belongs here. Current assumption: load/action unit tests plus SSR smoke; full E2E stays in `testing-*`.
- Whether to cover visual regression vendors. Current assumption: mention as a complement; do not require one.
