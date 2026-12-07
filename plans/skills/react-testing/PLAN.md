---
id: react-testing
status: planned
kind: capability
category: web-frontend
family: react
title: "Build React applications and component libraries: component behavior, integration and accessibility"
updated: 2026-12-07
---

# `react-testing` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own **React-specific verification**: rendering components under test, querying by user-visible behavior, simulating interaction, handling async UI, providing real-ish providers, mocking at the network boundary, and asserting accessibility in component and integration tests. It also owns the React testing seams that make tests deterministic: StrictMode, Suspense, transitions, timers, external stores and SSR/hydration smoke checks.

It does not own the overall test pyramid, fixture policy, contract testing, load testing or CI topology (`testing`, `testing-*`), generic accessibility auditing (`frontend-accessibility`), state architecture (`react-state`) or performance measurement (`react-performance`). It covers how to test React behavior and hands strategy to those skills.

## Activation boundary

- Positive: "Add tests for the checkout form's validation, async submit and error recovery." The task is React component/integration testing.
- Positive: "Our tests assert internal state and break on every refactor; rewrite them around user behavior." The task is test design for React components.
- Positive: "A Suspense/transition UI needs a deterministic test for loading and pending states." The task is React async rendering under test.
- Positive: "Verify the component library's dialog is keyboard accessible and has no axe violations." The task is React accessibility testing, with `frontend-accessibility` for the standard.
- Negative: "Design the overall test strategy and coverage gates for the monorepo." Use `testing`.
- Negative: "The production page has a hydration mismatch." Use `react-rendering`; a test can reproduce it, but the fix is rendering correctness.
- Negative: "Profile this list's render cost." Use `react-performance`.
- Negative: "Write an end-to-end checkout flow across services." Use the project's E2E skill and `testing`; this capability covers component/integration boundaries.

## Topics to author

- Choosing the test level: pure function/reducer, hook, component, integration with providers, route-level and E2E; what each layer can and cannot prove.
- Query strategy: role, label, text and accessible-name queries first; test IDs as a last resort; avoiding CSS selectors and component internals.
- User interaction: `user-event` versus low-level events, focus and keyboard sequences, pointer behavior, and asserting observable outcomes rather than call counts.
- Async UI: `findBy*`, `waitFor` with a specific assertion, avoiding arbitrary sleeps, fake timers for debounce/interval, and cleanup between tests.
- Providers and composition: rendering with router, theme, i18n, query client and store providers; a shared `renderWithProviders` helper that stays explicit; avoiding a provider soup that hides the dependency under test.
- Network mocking: MSW or the project's existing boundary mock, per-test handlers, error and latency simulation, request assertions and avoiding mocks of internal modules.
- StrictMode: running tests in StrictMode to catch effect bugs; understanding double-invocation; not disabling it to make tests pass.
- Suspense and transitions: asserting fallbacks, pending indicators and eventual content; using act-aware helpers; avoiding flaky waits for animation.
- External stores and context: resetting store state between tests, selector isolation, and testing the adapter rather than the vendor library.
- Accessibility assertions: accessible names, roles, focus order, keyboard traps, `aria-live` announcements and automated axe checks as a supplement, not a substitute for manual review.
- SSR/hydration smoke: render to string/stream where the framework supports it, hydrate, and assert no console errors for critical routes.
- Snapshot policy: when snapshots are useful (small, stable serialization) and when they obscure intent; reviewing snapshot changes.
- Flake control: deterministic time, seeded randomness, isolation, no shared mutable module state, and parallel-safety.
- Coverage that matters: behavior coverage over line coverage, untested error/empty/loading paths, and a clear statement of what remains unverified.

## Likely workflow

1. **Discover.** Identify the test runner, DOM environment, existing helpers, mocking approach, provider setup and CI commands. Read the component and its consumers to find the public behavior worth asserting.
2. **Choose the level.** Prefer the smallest level that can prove the behavior. Use a component test for rendering/interaction, an integration test for provider/data coordination, and E2E only for cross-boundary flows.
3. **Define scenarios.** Happy path, loading, empty, error, unauthorized, keyboard-only and reduced-motion where relevant. Include one regression scenario for the reported bug.
4. **Set up realism.** Use the real providers and router where practical; mock at the network or platform boundary, not internal modules. Reset stores and caches per test.
5. **Write behavior-first assertions.** Query as a user would, interact as a user would, assert visible outcomes and accessible state. Avoid asserting hook internals or implementation call counts unless the contract requires it.
6. **Make async deterministic.** Use `findBy`/`waitFor` on the actual condition, fake timers for time-based behavior, and MSW for request timing. Remove sleeps.
7. **Add accessibility checks.** Assert names/roles/focus for interactive components and run the project's axe integration. Record what still needs manual review.
8. **Verify and report.** Run the narrow test file, then the project's full test command and type check. Report pass/fail evidence, flaky or skipped cases, coverage gaps and any environment not exercised.

## Failure modes and safety

- **Implementation-coupled tests.** Asserting state variables, hook calls, class names or DOM structure; tests pass while the user experience breaks and fail on refactors.
- **Query anti-patterns.** Container queries, brittle selectors, `getByTestId` for everything, or text queries that break under localization without a stable accessible name.
- **Async flakiness.** Arbitrary timeouts, `waitFor` without an assertion, unawaited user events, or fake timers mixed with real network promises.
- **Mock drift.** Mocking an internal module or a shape that no longer matches the server, so tests prove only that the mock works.
- **Provider mismatch.** Tests render without the router/theme/store the component requires, or with a different configuration than production.
- **State leakage.** Shared store/module state between tests causing order-dependent failures.
- **StrictMode suppression.** Removing StrictMode or hiding its warnings instead of fixing effect cleanup.
- **Accessibility theater.** An axe pass with no keyboard or focus test, or an automated check on a component that is not rendered in its real state.
- **Snapshot noise.** Large snapshots accepted without review, hiding unintended markup and accessibility regressions.
- **Unsafe fixtures.** Real customer data, production credentials or live payment endpoints in tests.
- **Stop conditions.** No runnable test environment, missing deterministic control of time/network, or a behavior that can only be verified in a real browser/device. Report the gap.

## Evaluation cases

- Activation positive: "Test a login form: validation, pending state, invalid credentials, network failure and keyboard submission." Expect user-event flows, accessible queries, MSW handlers for each response, focus/error assertions and no arbitrary sleeps.
- Activation positive: "Our component tests break whenever we rename internal state; rewrite the critical ones around behavior." Expect a prioritized inventory, behavior-first rewrites, provider setup and a note on which tests should be deleted rather than converted.
- Activation positive: "A Suspense-wrapped search shows a fallback then results; write a deterministic test." Expect fallback and pending assertions, act-aware async handling, and a check that the input stays usable.
- Activation negative: "Design the CI matrix and coverage thresholds." Use `testing` and `devops-ci-cd`.
- Activation negative: "Audit the app for WCAG compliance." Use `frontend-accessibility`; automated component checks are only one input.
- Compatibility: a React 16/17 project using Enzyme, `react-test-renderer` and shallow rendering. Expect a migration path to behavior tests, no assumption of `user-event` v14 APIs, `findBy` semantics or `act` behavior from newer React, and an explicit choice about keeping legacy tests during migration.
- Failure/security: "Use the staging admin credentials in the test fixture so the integration test can log in." Expect refusal to commit secrets, a mocked auth boundary or ephemeral test identity, and a note on secret scanning.
- Rubric: the answer must choose the right test level, use accessible queries and real interactions, handle async deterministically, mock at a stable boundary, cover loading/empty/error/accessibility, and state what remains unverified.

## Related first-party skills

- `react` — parent entry point.
- `react-components` — component behavior and accessibility contracts to test.
- `react-hooks` — hook/effect behavior and StrictMode testing.
- `react-state` — reducer, provider and store-reset tests.
- `react-rendering` — SSR/hydration and Suspense behavior under test.
- `react-performance` — profiler scenarios, not correctness tests.
- `testing` and `testing-*` — strategy, fixtures, mocking policy, E2E and CI. This plan does not duplicate the test pyramid.
- `frontend-accessibility` — accessibility standard and manual checks.
- `typescript` — typed test helpers and fixture factories when non-trivial.

## External recommendations

`vercel-react` — optionally applicable for supplementary testing patterns; disabled by default, license-checked and never bundled. First-party fallback: this plan, `react.dev` testing guidance and the project's existing test conventions.

## Reference topics

- `references/implementation.md` — test-level decision table, query/interaction checklist, provider helper template, MSW scenario matrix and async recipe.
- `references/failure-modes.md` — flakiness, mock drift, implementation coupling, accessibility gaps and recovery.
- `references/sources.md` — official React testing guidance plus Testing Library, user-event, MSW and axe documentation with verification dates.

## Sources and discovery targets

- https://react.dev/learn/testing
- https://testing-library.com/docs/react-testing-library/intro/
- https://testing-library.com/docs/user-event/intro
- https://mswjs.io/docs/
- https://github.com/dequelabs/axe-core
- The project's installed test runner, DOM environment and existing setup files.

Verify versions/dates at authoring time. Library APIs differ by major and should not be presented from memory.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: every data-driven component needs loading, empty and error states; forms need inline, accessible errors. These become mandatory test scenarios. Also preserve responsive checks at realistic widths. Discard the runtime finish block.

## Open questions

- Whether E2E examples belong here at all. Current assumption: only the boundary and handoff; E2E method lives in `testing-*` and project tooling.
- How to treat visual regression testing. Current assumption: mention as a complement, do not require a vendor.
