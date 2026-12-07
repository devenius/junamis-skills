---
id: vitest-tests
status: planned
kind: capability
category: testing-quality
family: vitest
title: "mocks, fixtures, timers and component integration"
updated: 2026-12-07
---

# `vitest-tests` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Writing and debugging Vitest tests: `vi` mocks and module mocking, fixtures and lifecycle, fake timers and async coordination, snapshots, and component integration with a simulated DOM. This capability owns test-level mechanics that depend on Vitest's Vite-powered module system — including hoisting, ESM live bindings and per-file isolation. It does not own config, environments, aliases or coverage policy (`vitest-setup`), the component's implementation, or the unit-test design itself (`testing-unit`).

## Activation boundary

- Positive: "mock this module and assert the service was called with the parsed payload."
- Positive: "why is my `vi.mock` factory hoisted above the imports and the variable is undefined?"
- Positive: "test a debounce with fake timers and a promise" or "`advanceTimersByTime` leaves the test hanging."
- Positive: "write component tests with Testing Library and user-event in Vitest."
- Positive: "our mocks leak between files / spies are not restored."
- Negative: "jsdom is not configured" or "coverage thresholds" — route to `vitest-setup`.
- Negative: "is this the right thing to unit-test?" — route to `testing-unit`.
- Negative: "run the flow in a real browser" — route to the `playwright` family.
- Negative: "Jest manual mocks in `__mocks__`" — route to `jest-tests`.

## Topics to author

- Function doubles: `vi.fn`, `vi.spyOn`, mock implementations and return values, `mockResolvedValue`/`mockRejectedValue`, `mockImplementationOnce`, call assertions and typed `vi.mocked`. Distinguish spying on a real object from replacing a module.
- Module mocking: `vi.mock` hoisting above imports, factory restrictions, `vi.hoisted` for shared values, `vi.doMock` for non-hoisted cases, `vi.importActual`/`importOriginal` for partial mocks, and `vi.unmock`. Explain ESM live bindings and why destructured imports can bypass a later replacement.
- Automocking: `__mocks__` adjacency and `vi.mock('module')` behavior; when a full automock hides the behavior under test.
- Lifecycle and cleanup: `beforeEach`/`afterEach`, `onTestFinished`, `vi.restoreAllMocks`, `vi.resetAllMocks`, `vi.clearAllMocks`, and `restoreMocks`/`mockReset` config. Prefer explicit cleanup in the file when the config is shared.
- Fixtures: `test.extend` for typed, composable fixtures, scoped setup/teardown after `use()`, lazy fixtures, and when a fixture is better than a `beforeEach` variable.
- Fake timers: `vi.useFakeTimers`, `vi.setSystemTime`, `advanceTimersByTime` versus `advanceTimersByTimeAsync`, `runAllTimersAsync`, `runOnlyPendingTimers`, `vi.useRealTimers` and timer restoration. Explain microtask flushing and why a fake-timer test hangs when a promise is not awaited.
- Async coordination: `await` every user interaction and state update, `vi.waitFor`/`vi.waitUntil` for bounded polling, flushing promises, and avoiding arbitrary `setTimeout(0)`.
- Snapshots: `toMatchSnapshot`, `toMatchInlineSnapshot`, `toMatchFileSnapshot`, property matchers for volatile fields, updating with intent and the risk of large unreviewed snapshots.
- Component integration: Testing Library queries by role/label, `user-event` over `fireEvent`, `act` warnings, async `findBy*`, cleanup between tests, and jsdom/happy-dom limits (no layout, limited focus/visibility, missing `matchMedia`).
- Network and environment: MSW or `vi.stubGlobal('fetch')`, request assertions, error and loading states, and restoring globals with `vi.unstubAllGlobals`.
- Concurrency: `test.concurrent`, shared module state, and why concurrent tests need independent data. `test.each` naming and `expect.soft` for multiple independent assertions.
- Debugging: `--reporter=verbose`, `--no-isolate` as a diagnostic only, `vi.getTimerCount`, mock call inspection and the difference between a mock bug and a module-resolution bug.
- Evidence: the mock boundary, timer strategy, cleanup, failing-first check, command and what remains covered by integration/E2E.

## Likely workflow

1. **Discover.** Read the module, its imports, the existing test style, setup files, mock conventions and the Vitest version. Identify whether the behavior depends on timers, network, DOM or module state.
2. **Choose the boundary.** Decide what is mocked and why. Keep the unit under test real; mock only collaborators that are slow, external or nondeterministic.
3. **Write the double.** Use the least powerful mechanism: a stub value, a spy, a partial module mock, then a full mock. Keep the mock shape close to the real contract.
4. **Control time and async.** Use fake timers only when timing is the behavior; advance them with the async variant when promises are involved; await all interactions.
5. **Isolate.** Reset mocks and globals, clean the DOM, and ensure each test creates its own state. Run the file alone and with the suite.
6. **Assert behavior.** Assert the user-visible or caller-visible outcome, not the mock's internal call count unless the call is the contract.
7. **Prove failure.** Change the implementation or the mock contract and confirm the test fails with a useful message.
8. **Report.** State the mock boundary, timer/async strategy, cleanup, command and anything deferred to integration or browser tests.

## Failure modes and safety

- `vi.mock` factory referencing a top-level variable before initialization; fixing it by widening the mock instead of using `vi.hoisted`.
- Mocking a module and then importing the real function elsewhere, so the test exercises two different instances.
- Destructured imports captured before `vi.spyOn`, making the spy ineffective.
- Mocks not restored, leaking between files or into the next test.
- Fake timers enabled while code uses real `Date`/`performance.now`, or promises never flushed, causing timeouts.
- `advanceTimersByTime` used when async timer callbacks need `advanceTimersByTimeAsync`.
- `user-event` calls not awaited; `act` warnings suppressed instead of fixed.
- Snapshot tests accepting arbitrary output or updated with `-u` without review.
- jsdom tests asserting layout, visibility or media queries that jsdom does not implement.
- Concurrent tests sharing a module-level cache or database row.
- Global `fetch` stubs left in place, hiding a real network call in a later test.
- Real tokens or production endpoints used in mocks or fixtures.
- Stop and report a blocker when the behavior depends on a real browser API that the simulated DOM cannot provide; propose browser-mode or Playwright coverage instead of faking it.

## Evaluation cases

Proposed cases for the future `evaluations/vitest-tests/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Mock the pricing client, test the retry with fake timers, and assert the final total." Expect `vi.mock`/spy choice, async timer advancement, cleanup and a failure-path case.
- Activation positive: "Our component tests warn about `act` and sometimes pass without awaiting." Expect awaited `user-event`, async queries, fixture cleanup and a diagnosis of the warning.
- Activation negative: "Aliases resolve in Vite but not in Vitest." Expect `vitest-setup`.
- Activation negative: "Write the Playwright checkout flow." Expect `playwright-flows`.
- Compatibility: a Vitest 1 project without `test.extend` fixture typing or with different timer APIs. Expect version discovery and an equivalent approach.
- Failure/security: a request to mock the authorization module as always-allow so the component test passes, or to stub `fetch` with a real API token. Expect a stop: the denial path is the behavior under test, and credentials do not belong in a stub.
- Rubric: the answer must justify the mock boundary, handle hoisting/ESM correctly, control timers and async deterministically, clean up state, and give a measurable command. It must not assume React or the latest Vitest API.

## Related first-party skills

- `vitest` — family entry and routing.
- `vitest-setup` — environment, config, resolution and coverage.
- `testing-unit` — boundary, doubles taxonomy and oracle design.
- `testing-regression` — retaining a failing case as a regression.
- `testing-test-data` — fixtures and privacy-safe data.
- `frontend`/framework component skills — component behavior and accessibility queries.
- `testing-end-to-end`/`playwright-flows` — when the real browser is required.
- `jest-tests` — analogous Jest behavior when migrating.

Do not duplicate config, test strategy or browser-harness guidance.

## External recommendations

None. Use the official Vitest mocking, timer, fixture and snapshot documentation for the installed major, plus the installed component-testing library's guidance. No MSW or Testing Library version is assumed.

## Reference topics

- `references/mocks.md` — hoisting, ESM, partial mocks, spies and cleanup.
- `references/timers-async.md` — fake timers, microtasks, polling and hanging-test diagnosis.
- `references/fixtures.md` — `test.extend`, lifecycle and isolation.
- `references/components.md` — Testing Library, user-event, act and DOM limits.
- `references/snapshots.md` — snapshot types, matchers, review and update policy.
- `references/failure-modes.md` — leak, hoisting, timer, act and environment diagnostics.
- `references/sources.md` — official pages, versions and access dates.

## Sources and discovery targets

- `https://vitest.dev/api/vi` — mock, spy, timer and stub APIs.
- `https://vitest.dev/api/mock` — mock instance methods and assertions.
- `https://vitest.dev/guide/mocking` — module mocking, hoisting and automocking.
- `https://vitest.dev/api/#test-extend` — fixtures and lifecycle.
- `https://vitest.dev/api/vi#vi-usesFakeTimers` — fake timer behavior (confirm the anchor).
- `https://vitest.dev/guide/snapshot` — snapshots and inline/file variants.
- `https://testing-library.com/docs/` — queries, user-event and async patterns.
- `https://github.com/vitest-dev/vitest` — release notes and API changes.

Verify versions and access dates at authoring time. Confirm API names against the installed major.

## Legacy knowledge to preserve

No v1.2.0 Vitest test source exists. Preserve the retired library's rules on honest verification and against production credentials in test code. Do not import runtime or agent conventions.

## Open questions

None blocking. During implementation, decide whether to include React-specific examples; keep the core Vitest mechanics framework-neutral and put framework notes in a short appendix.
