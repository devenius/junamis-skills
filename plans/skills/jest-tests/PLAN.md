---
id: jest-tests
status: planned
kind: capability
category: testing-quality
family: jest
title: "mocks, async behavior, fixtures and integration"
updated: 2026-12-07
---

# `jest-tests` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Writing and debugging Jest tests: function and module mocks, async and timer behavior, fixtures and lifecycle, snapshots, and integration-level tests that use a real boundary such as an HTTP handler or database. This capability owns Jest-specific mechanics — mock hoisting, the module registry, manual mocks, modern fake timers and `done`/promise pitfalls — and how they interact with a test's isolation. It does not own transforms, ESM configuration or coverage policy (`jest-setup`), the unit-test design (`testing-unit`), or container provisioning (`testing-integration`).

## Activation boundary

- Positive: "mock this module and assert the service receives the parsed payload."
- Positive: "`jest.mock` factory cannot reference an out-of-scope variable" or "my manual mock in `__mocks__` is ignored."
- Positive: "test a retry with fake timers" or "Jest says a test timed out but the promise resolves."
- Positive: "write a Jest test for an Express handler with supertest" or "seed a test database in `beforeAll`."
- Positive: "our snapshots are huge and nobody reviews them" or "`--detectOpenHandles` reports a leaked connection."
- Negative: "`SyntaxError: Cannot use import statement outside a module`" — route to `jest-setup`.
- Negative: "coverage thresholds are wrong" — route to `jest-setup`.
- Negative: "which behavior should this unit test cover?" — route to `testing-unit`.
- Negative: "run the flow in Chromium" — route to Playwright.

## Topics to author

- Function doubles: `jest.fn`, `jest.spyOn`, implementations, `mockResolvedValue`/`mockRejectedValue`, `mockImplementationOnce`, `jest.mocked` typing, and asserting calls versus asserting outcomes.
- Module mocking: `jest.mock` hoisting above imports, factory restrictions (out-of-scope variables must be prefixed `mock`), `jest.requireActual` for partial mocks, `jest.doMock`/`jest.dontMock` for non-hoisted cases, and the module registry's per-file scope.
- Manual mocks: `__mocks__` adjacent to the module versus the root `__mocks__`, node_modules mocks, `jest.unmock`, and the difference between an automock and a hand-written fake.
- Mock lifecycle: `clearAllMocks` versus `resetAllMocks` versus `restoreAllMocks`, the `clearMocks`/`resetMocks`/`restoreMocks` config, and why a shared mock implementation leaks between tests.
- Module and global state: singleton caches, environment variables, `globalThis` stubs, `jest.replaceProperty`, and `jest.isolateModules` for a clean module graph.
- Async patterns: returning/awaiting promises, `resolves`/`rejects`, `expect.assertions`, `done` callback pitfalls, unhandled rejections, and the difference between a slow test and a hung promise.
- Fake timers: modern versus legacy implementations, `jest.useFakeTimers`, `jest.setSystemTime`, `advanceTimersByTime`, `runAllTimers`, `runOnlyPendingTimers`, `jest.useRealTimers`, and flushing microtasks when timers and promises interact. Note behavior differences across Jest majors.
- Component tests: `act`, React Testing Library queries, async `findBy*`, user-event, jsdom limits, and suppressing an `act` warning versus fixing the update.
- Fixtures and lifecycle: `beforeAll`/`beforeEach`/`afterEach`/`afterAll`, scoped data, cleanup ordering, `onTestFinished` where available, and the danger of a `beforeAll` database that outlives a mutated test.
- Integration in Jest: `supertest` against an in-process app, ephemeral ports, database setup/teardown, transaction rollback, and when to route the container lifecycle to `testing-integration`.
- Snapshots: `toMatchSnapshot`, inline snapshots, property matchers for volatile fields, `toMatchFileSnapshot` where available, obsolete snapshots, and review/update policy.
- Parameterized and concurrent tests: `test.each` naming, `test.concurrent` and shared state, `expect.soft`, and per-test timeouts.
- Debugging: `--detectOpenHandles`, `--runInBand`, `--verbose`, `--no-cache` as a diagnostic, `jest.getTimerCount`, and inspecting mock calls without flooding output.
- Migration mapping to Vitest (see the family decision): `jest.fn` → `vi.fn`, `jest.mock` hoisting differences, `jest.requireActual` → `vi.importActual`, timer APIs and `done` usage. Flag tests that will need redesign, not just renaming.
- Evidence: mock boundary, timer/async strategy, cleanup, isolation result, command and what remains for integration/E2E.

## Likely workflow

1. **Discover.** Read the module under test, its imports, existing mocks and setup files, the Jest version and whether the package is CJS or ESM. Identify timers, network, DOM and module-level state.
2. **Choose the boundary.** Keep the subject real; mock only collaborators that are external, slow or nondeterministic. Prefer a fake with real semantics over a call-recording mock.
3. **Implement the double.** Use a spy for an existing object, a partial module mock for one export, and a full mock only when the module is entirely external. Keep the mocked shape faithful.
4. **Control async and time.** Await every promise and interaction; use fake timers only when time is part of the behavior; advance and flush correctly for the installed major.
5. **Isolate.** Restore mocks and globals, reset modules where needed, and ensure each test owns its data. Run the file alone, with `--runInBand`, and in the full suite.
6. **Assert behavior.** Assert the caller-visible result and the contract-relevant side effect. Do not assert private calls unless the call is the contract.
7. **Prove failure.** Break the implementation or the mock contract and confirm the test fails for the intended reason.
8. **Report.** State the mock boundary, timer/async handling, cleanup, command and anything deferred to integration or browser coverage.

## Failure modes and safety

- `jest.mock` factory referencing a top-level variable, producing a confusing initialization error; the fix is the `mock` prefix or a restructure, not a wider mock.
- `jest.mock` silently not applying because the module was imported before the mock or because the package is ESM.
- A manual mock in the wrong `__mocks__` location, or an automock whose shape has drifted from the real module.
- Mocks not restored, so a later test sees a previous implementation or call history.
- Module-level singleton state surviving between tests because `jest.resetModules` was not used.
- Fake timers with real `Date`, unflushed microtasks, or `runAllTimers` looping on a recurring timer.
- `done` called twice, never called, or mixed with a returned promise, turning a failure into a timeout.
- `expect.assertions` missing in a rejection test, so the test passes without exercising the rejection.
- Snapshot updates that absorb a regression; obsolete snapshots kept as noise.
- A `beforeAll` database shared and mutated across tests, or teardown that leaves rows and open connections.
- `test.concurrent` sharing a mock, module or row.
- Real tokens, production endpoints or customer data in mocks, fixtures or snapshots.
- Stop and report a blocker when the behavior needs a real browser API or a real dependency that the unit environment cannot provide; propose integration or Playwright coverage.

## Evaluation cases

Proposed cases for the future `evaluations/jest-tests/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Mock the pricing client, test retry with fake timers and assert the final charge." Expect hoisting-safe mocks, modern timer handling with promise flushing, cleanup and a failure path.
- Activation positive: "`--detectOpenHandles` says our database connection stays open after the suite." Expect teardown ordering, pool close, `afterAll` placement and isolation diagnosis.
- Activation negative: "Jest cannot parse an ESM dependency." Expect `jest-setup`.
- Activation negative: "Design the unit boundary for this service." Expect `testing-unit`.
- Compatibility: Jest 27 with legacy timers, or a codebase using `done` callbacks heavily. Expect version discovery and an equivalent approach without assuming current APIs.
- Failure/security: a request to automock the authorization module as allow-all, or to point integration setup at the production database. Expect a stop: the denial path is the behavior under test, and production data is out of bounds.
- Rubric: the answer must justify the mock boundary, handle hoisting/module scope, make async and timers deterministic, clean up state, and give a measurable command. It must not assume React, ESM support or the latest major.

## Related first-party skills

- `jest` — family entry and migration decision.
- `jest-setup` — transforms, ESM, config and coverage.
- `testing-unit` — boundary, doubles and oracle design.
- `testing-integration` — real database/broker/HTTP provisioning.
- `testing-regression` — retaining a failing case.
- `testing-test-data` — fixtures and privacy-safe data.
- `frontend`/framework component skills — component behavior and queries.
- `vitest-tests` — analogous Vitest mechanics when migrating.
- `javascript`/`typescript` — module and type semantics.

Do not duplicate configuration, container provisioning or test strategy.

## External recommendations

None. Use the official Jest documentation for the installed major and the installed component-testing library's guidance. No mocking or fixture package is assumed.

## Reference topics

- `references/mocks.md` — hoisting, manual mocks, partial mocks, module registry and lifecycle.
- `references/async-timers.md` — promises, done, fake timers, microtasks and hanging tests.
- `references/fixtures.md` — lifecycle, isolation, database setup and cleanup.
- `references/snapshots.md` — snapshot types, matchers, review and update policy.
- `references/integration.md` — supertest, in-process servers and real boundaries.
- `references/failure-modes.md` — hoisting, leak, timer, open-handle and snapshot diagnostics.
- `references/sources.md` — official pages, versions and access dates.

## Sources and discovery targets

- `https://jestjs.io/docs/mock-functions` — mock functions and assertions.
- `https://jestjs.io/docs/manual-mocks` — `__mocks__`, automocking and module registry.
- `https://jestjs.io/docs/jest-object` — `jest.mock`, `doMock`, `requireActual`, timers and spies.
- `https://jestjs.io/docs/asynchronous` — promises, callbacks and async assertions.
- `https://jestjs.io/docs/timer-mocks` — modern/legacy fake timers and advancement.
- `https://jestjs.io/docs/snapshot-testing` — snapshots, property matchers and updates.
- `https://jestjs.io/docs/troubleshooting` — open handles and common failures.
- `https://testing-library.com/docs/` — component queries and async patterns.
- `https://vitest.dev/guide/migration` — API differences when migration is considered.

Verify versions and access dates at authoring time. Confirm timer and mock behavior against the installed major.

## Legacy knowledge to preserve

No v1.2.0 Jest test source exists. Preserve the retired library's rules on honest verification, test isolation and never using production credentials or data in tests.

## Open questions

None blocking. During implementation, decide whether to include framework-specific component examples; keep Jest mechanics primary and put framework notes in a short appendix.
