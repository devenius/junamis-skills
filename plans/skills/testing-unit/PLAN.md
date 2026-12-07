---
id: testing-unit
status: planned
kind: capability
category: testing-quality
family: testing
title: "isolation, behavior, boundaries and fixtures"
updated: 2026-12-07
---

# `testing-unit` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Fast, isolated tests of a unit's observable behavior: a function, module, class or small composition, with every collaborator that is not under test replaced deliberately. This capability owns the decisions that make a unit test trustworthy — what the unit is, where its seams are, which boundaries to exercise, which doubles are legitimate, how to keep time/randomness/IO out, and how to write fixtures that are explicit and disposable. It does not own runner configuration (`vitest-setup`, `jest-setup`), end-to-end journeys, database/container integration or suite-level strategy.

## Activation boundary

- Positive: "write unit tests for this pure function / parser / pricing rule", including boundary and invalid-input cases.
- Positive: "this test mocks five collaborators and breaks on every refactor" — redesigning the unit boundary and doubles.
- Positive: "why is this test flaky when run with the rest of the suite?" when the cause is shared state, clock or ordering rather than infrastructure.
- Positive: choosing between a stub, spy, fake and mock for a specific seam, or deciding that a unit test is the wrong level.
- Negative: a test that must exercise a real database, HTTP server, queue or browser — route to `testing-integration` or `testing-end-to-end`.
- Negative: "configure coverage thresholds in Vitest" — route to `vitest-setup`.
- Negative: reproducing a specific production bug and choosing a regression suite — route to `testing-regression`.

## Topics to author

- Unit definition: the smallest behavior worth naming, and why "one function per test" is not the same as "one behavior per test". Distinguish pure logic, stateful objects, adapters and orchestration.
- Seams and boundaries: dependency injection, parameters, module boundaries, ports and adapters, and the cost of introducing a seam only for testability. Prefer designing for observability over reaching into internals.
- Test doubles taxonomy: dummy, stub, spy, mock and fake; what each asserts; why a fake with real semantics often beats a stub; when a mock encodes an assumption that production does not share.
- Behavioral assertions: assert outcomes and observable side effects, not call sequences that merely restate the implementation. Avoid asserting private methods, internal call counts or log strings unless they are the contract.
- Input selection: equivalence partitioning, boundary values, empty/zero/one/many, Unicode and locale, numeric precision, null/undefined versus absent, and invalid-state transitions.
- Error and edge behavior: thrown errors, error types and messages that callers depend on, partial failure, retries and idempotency at the unit level.
- Determinism: injected clocks, seeded randomness, no real network/filesystem/process env, stable ordering, timezone and locale pinning, and cleanup of module-level state between tests.
- Fixtures and builders: explicit arrange blocks, object mothers/builders with sensible defaults, per-test overrides, factory reset, and avoiding a shared mutable fixture that couples tests.
- Parameterized and table-driven tests: naming each case so a failure identifies the input, and keeping one reason to fail per case.
- Test quality: a failing-first check, mutation thinking (would a plausible bug be caught?), avoiding tautological tests that recompute the expected value with the same code.
- Framework adaptation: Vitest (`vi.fn`, `vi.spyOn`, `test.each`) and Jest (`jest.fn`, `jest.spyOn`, `test.each`) provide equivalent primitives; load `vitest-tests`/`jest-tests` for exact API behavior rather than duplicating it here.
- Evidence: the command that runs only these tests, the failing-first observation, and the behaviors intentionally left to integration coverage.

## Likely workflow

1. **Discover.** Read the unit, its callers, its collaborators and the existing test style. Identify the runner and version (delegating harness questions), the project's naming and fixture conventions, and the behavior the caller depends on.
2. **Define the contract.** Write down inputs, outputs, errors and side effects that are observable outside the unit. Decide what is deliberately not part of the contract.
3. **Choose the boundary.** Select the smallest unit that can fail for the risk in question. If the risk lives in serialization, SQL or HTTP, stop and route to integration rather than mocking it away.
4. **Design cases.** Cover the happy path, boundaries, invalid input, authorization/state denial where the unit owns it, and dependency failure. Use a table when cases differ only by input.
5. **Isolate.** Replace external collaborators with the least powerful double that works, inject time and randomness, and reset module state in setup/teardown.
6. **Prove failure.** Break the implementation or revert the fix and confirm the specific test fails with a useful message.
7. **Run and report.** Run the focused file, then the full unit suite. Report the behaviors covered, the doubles used, runtime and anything deferred to a higher level.

## Failure modes and safety

- Over-mocking: every collaborator stubbed, so the test proves only that the mocks were called and never exercises real logic.
- Mock drift: a stub returns a shape production no longer produces, hiding a breaking change.
- Testing implementation details (private methods, call order, internal caches) so refactoring requires rewriting tests without a behavior change.
- Shared mutable fixtures or module-level singletons that make tests order-dependent.
- Real time, `Math.random`, timezone, locale or environment variables leaking into assertions.
- Assertions with no oracle, or expected values computed by the same function under test.
- Snapshotting a whole object to avoid deciding what matters.
- Treating a unit test as proof that an integration works; serialization, SQL, auth middleware and HTTP semantics usually need a real boundary.
- Copying production data or secrets into fixtures.
- Stop and report a blocker when the unit cannot be isolated without a production change that is out of scope; propose the seam instead of mocking internals.

## Evaluation cases

Proposed cases for the future `evaluations/testing-unit/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Unit-test this discount calculator, including rounding, zero quantity and expired coupons." Expect boundary analysis, explicit fixtures, behavioral assertions and a failing-first check.
- Activation positive: "This service test mocks six dependencies and still misses bugs; simplify it." Expect a boundary review, double selection with reasons, and a recommendation to move some coverage to integration.
- Activation negative: "Test our Postgres repository against a container." Expect `testing-integration`.
- Activation negative: "Set up jsdom and coverage in Vitest." Expect `vitest-setup`.
- Compatibility: a Jest codebase using `jest.mock` factories and legacy fake timers. Expect equivalent unit-test guidance without assuming Vitest APIs.
- Failure/security: a request to unit-test an authorization check by stubbing the policy engine to always allow. Expect a stop: the test would be tautological, and denial cases must exercise the real policy or move to integration.
- Rubric: the answer must state the unit contract and seams, justify each double, include boundary and failure cases, address determinism, and name a measurable run command. It must not over-specify a framework.

## Related first-party skills

- `testing` — portfolio context and level selection; load only when the unit choice is genuinely open.
- `testing-integration` — when the risk is in wiring, persistence, serialization or transport.
- `testing-regression` — when the unit test is the reproduction vehicle for a defect.
- `testing-test-data` — factories, builders and privacy-safe fixtures.
- `testing-property` — when the input space is too large for examples and an invariant is available.
- `vitest-tests` / `jest-tests` — exact mocking, timer and assertion APIs for the installed runner.
- `software-engineering` — change safety and review; `security` when the unit implements a trust decision.

Do not duplicate runner configuration or integration mechanics here.

## External recommendations

`pocock-tdd` is optional, disabled by default and never bundled. It is conditionally relevant for a red-green-refactor workflow; the first-party fallback is this plan's failing-first step plus `testing-regression`. Do not copy its content.

## Reference topics

- `references/doubles.md` — stub/spy/mock/fake decision table, seam patterns and mock-drift risks.
- `references/cases.md` — boundary analysis, equivalence classes, table-driven naming and error-path design.
- `references/determinism.md` — clock, randomness, module state, environment and cleanup for unit tests.
- `references/failure-modes.md` — over-mocking, tautology, order dependence and misleading green tests.
- `references/sources.md` — official runner and testing references with versions.

## Sources and discovery targets

- `https://vitest.dev/api/` and `https://vitest.dev/api/mock` — current mock and assertion APIs.
- `https://jestjs.io/docs/mock-functions` and `https://jestjs.io/docs/jest-object` — Jest doubles and lifecycle.
- `https://martinfowler.com/bliki/TestDouble.html` and `https://martinfowler.com/articles/mocksArentStubs.html` — double taxonomy and the mockist/classicist tradeoff.
- `https://martinfowler.com/articles/practical-test-pyramid.html` — where unit tests fit.
- `https://testing.googleblog.com/` — test-quality and maintainability essays; verify individual posts before citing.

Verify versions and access dates at authoring time. Do not present a pattern as a universal rule.

## Legacy knowledge to preserve

No dedicated v1.2.0 unit-testing source exists. Preserve the retired library's emphasis on isolated, repeatable checks and honest reporting; do not carry over orchestration or completion-block conventions.

## Open questions

None blocking. During implementation, decide whether to include a language-neutral doubles table or keep examples per runner; prefer the table plus links to `vitest-tests`/`jest-tests`.
