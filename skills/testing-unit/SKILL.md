---
name: testing-unit
description: "Write trustworthy unit tests: define the unit's observable contract, choose seams and the least powerful test double, cover equivalence and boundary cases, and remove clock, randomness and shared-state leakage. Use for parsers, calculators, reducers, policy and adapter logic, or when a test with five mocks breaks on every refactor. Does not own runner setup, database integration or end-to-end journeys."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: testing
  category: testing-quality
  kind: capability
---

# Unit testing

A unit test should fail when a rule changes, not when a file moves. Pick the smallest behaviour worth naming, state the contract a caller depends on, replace only what you must, and make the test prove that contract with inputs a reviewer can reason about.

## Purpose and activation

Activate when the task is to:

- add unit tests for a pure function, parser, validator, calculator, reducer or small state machine;
- cover boundary values, invalid input, error types or state transitions;
- repair tests that mock every collaborator and break on every refactor;
- decide between a stub, spy, mock, fake or a real in-memory implementation;
- remove clock, randomness, locale, environment or module-state leakage from unit tests;
- decide that a case does not belong at unit level and should move to integration.

Outcome: a named unit contract, justified doubles, boundary and failure cases, a focused run command, and an observed failing-first check.

## When not to use

- The test must reach a real database, HTTP server, broker, cache or filesystem: use `testing-integration`.
- The test drives a browser or a multi-page user journey: use `testing-end-to-end`.
- The task is runner installation, transform, coverage thresholds or DOM environment: use `vitest-setup` (planned), `jest-setup` (planned) or the installed runner's documentation.
- The task is the overall level mix and acceptance evidence: use `testing`.
- The task is reproducing a production defect and choosing regression scope: use `testing-regression`.
- The input space is too large for examples and an invariant exists: use `testing-property`.
- The unit cannot be isolated without a production design change: propose the seam; do not reach into private internals or mock the thing under test.

## Project discovery

Record before writing tests:

1. **Unit and callers.** The module, class or function under test, its public surface and the callers whose behaviour defines the contract.
2. **Runner and language.** Runner and version, assertion style, mocking primitives, module system, fake-timer support and the exact focused command. Read the manifest and config.
3. **Existing conventions.** File naming and location, arrange/act/assert style, fixture builders, setup files, table-driven patterns and how module state is reset.
4. **Collaborators.** Which dependencies are pure, which perform IO, which are global, and which boundaries already have fakes.
5. **Contract.** Inputs, outputs, thrown errors, side effects and the invariants a caller relies on. Note what is deliberately not part of the contract.
6. **Known failures.** Order dependence, clock assumptions, random IDs, timezone-sensitive assertions and shared mutable fixtures.
7. **Versions.** Verified anchors at authoring were Vitest 5.1.2 and Jest 30.5.2; the installed major decides mock, timer and ESM behaviour.

If the unit depends on framework request context or a live connection, the unit boundary is wrong. Extract the logic or move the case up a level.

## Workflow

1. **Name the behaviour.** Write the scenario and expected outcome in one sentence. "Applies the member discount once per order" is a unit; "calls `discountService.apply`" is an implementation.
2. **Write the contract.** List inputs, outputs, errors and observable side effects. Decide what callers must not depend on: private methods, call order, cache shape, log text.
3. **Choose the boundary.** Select the smallest unit that can fail for the risk. If serialization, SQL, transport or framework middleware is the risk, stop and route to integration. Do not mock the risk away.
4. **Find or create the seam.** Prefer a parameter, constructor argument, port interface or module boundary over patching internals. A seam introduced only for a test should be justified by a real caller or a real variation.
5. **Select cases.** Cover the happy path, equivalence classes, boundaries, empty and missing values, invalid input, error types and state transitions. Add a table when cases differ only by input.
6. **Choose the least powerful double.** Use a real value or fake when it preserves semantics; use a stub for a canned response, a spy to observe a contract interaction and a mock only when the interaction itself is the assertion. Avoid a double whose behaviour production does not share.
7. **Control the environment.** Inject the clock, ID source and random generator; set locale and timezone explicitly; avoid real network, filesystem and process environment; reset module-level state between tests.
8. **Build explicit data.** Use a builder or object mother with named defaults and per-test overrides. Do not share a mutable fixture across tests; create what the case needs.
9. **Prove the test can fail.** Break the implementation or revert the fix, run only the intended test, and confirm it fails for the intended reason. Restore and rerun the file.
10. **Run and report.** Run the focused file, then the full unit suite and type check. Report the behaviours covered, the doubles used, runtime and anything deferred to integration.

### Test-double quick reference

| Double | Provides | Asserts | Use when | Danger |
|---|---|---|---|---|
| Dummy | Nothing; fills a parameter | Nothing | The argument is unused in this path | Hides that the collaborator matters |
| Stub | Canned responses | No interaction | The unit needs a dependency result | Drifts from the real response shape |
| Spy | Wraps a real or stub implementation | Calls, arguments, order | The interaction is part of the contract | Asserting incidental call order |
| Mock | Pre-programmed expectations | Calls and order | A protocol interaction must occur exactly | Couples the test to implementation |
| Fake | Working in-memory implementation | Behaviour through the real interface | A real semantic is needed without IO | A fake that is too simple proves only itself |

Use a fake with real semantics for repositories, clocks, queues and ID generators when the logic depends on their behaviour. A stub is enough when the unit only needs one value back.

### Case design

| Class | Examples | Rule |
|---|---|---|
| Equivalence | Valid, invalid, empty, unauthorised | One representative per class, plus the boundaries |
| Boundary | 0, 1, max, max+1, empty string, one item, many | Test the edge and just past it |
| Absence | `null`, `undefined`, missing property, empty array | Distinguish absent from empty when the contract does |
| Numeric | Rounding, precision, negative zero, overflow | Assert the business rounding rule, not floating-point trivia |
| Text | Unicode, combining characters, locale casing, length limits | Pin locale and normalisation |
| Time | Deadline, DST, month end, leap day | Inject the clock; assert the boundary |
| State | Invalid transition, repeated transition, concurrent attempt | Assert the rejected transition and unchanged state |
| Error | Thrown type, message, code, partial side effect | Assert what the caller can rely on |

### Behavioural assertions

- Assert the return value, the persisted or emitted effect, or the error the caller sees.
- Assert absence where a partial write, duplicate effect or leak is possible.
- Keep call assertions for contracts: an emitted event, an audit record, a debounced save, a required external call.
- Never recompute the expected value with the code under test. Use a literal, a table or an independently derived model.
- Avoid asserting private methods, internal call counts, log strings and whole-object snapshots unless they are the contract.
- One reason to fail per case. Name each table row so a failure identifies the input.

## Correctness, security and performance

**Correctness.** A test must fail when the contract breaks. Use a deliberate mutation and confirm the intended test goes red. Prefer a failing-first regression test when fixing a defect. Report any behaviour left to integration rather than implying it is proven.

**Security.** Do not unit-test an authorization decision by stubbing the policy to allow. Exercise the real policy or move the case to integration; denial cases are the point. Keep secrets, tokens and real personal data out of fixtures and failure output. When the unit implements a trust decision, cover the denied branch and the error path.

**Performance.** Unit tests should stay fast enough to run on every change. Avoid oversized fixtures, real IO, sleeps and container startup. Do not mock a slow dependency merely to hit a runtime target if the risk is its real behaviour; move that case to integration instead.

**Operability.** Failure output must identify the scenario, input and expected versus actual. Keep test helpers small and explicit; a hidden global setup makes failures hard to reproduce. Reset module state so the suite runs in any order.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Over-mocking | Every collaborator is stubbed; refactors break tests; bugs still escape | Remove doubles that add no control; use real values or a fake; move boundary risk to integration |
| Mock drift | The stub returns a shape production no longer produces | Constrain the fake to observed responses; add a contract or integration test |
| Implementation coupling | Private methods, call order or internal state asserted | Rewrite around the public result and required side effects |
| Tautological oracle | Expected value computed with the same function | Use an independent literal, table or model |
| Shared mutable fixture | Passes alone, fails in the file or in parallel | Per-test builders; reset module state; randomise order |
| Real time or randomness | Failures at midnight, around DST or with generated IDs | Inject clock and generator; pin timezone and locale |
| Environment leakage | Test depends on a developer's shell or files | Set and restore explicitly; use a temp directory |
| Snapshot avoidance | Whole object snapshot instead of deciding what matters | Assert the fields the caller depends on |
| Wrong level | A unit test claims serialization, SQL or HTTP behaviour | Move to integration and state the gap |
| Real data or secrets | PII or credentials in fixtures or logs | Remove and rotate; synthesise data; scan before commit |
| Unisolatable unit | Requires framework context or a live connection | Extract logic or move up a level; do not mock internals |

## Verification and completion criteria

Use the project's real commands and record the output:

- Focused run for the changed file, then the full unit suite and type check.
- Repeat the file in randomized or reverse order where the runner supports it.
- Mutation check: one deliberate break observed to fail the intended case, then restored.
- For a regression, the failing-first run before the fix and the passing run after.

Complete when:

- the unit contract, seams and doubles are stated, and each double has a reason;
- boundary, invalid-input and applicable error or denial cases are covered;
- expected values are independent of the implementation;
- time, randomness, locale and module state are controlled;
- no test asserts private internals or incidental call order;
- the focused and full commands ran, or the report names what did not;
- no secret or real customer data appears in fixtures or output.

## Related first-party skills

Load only what the task needs.

- `testing` — when the level choice or portfolio context is genuinely open.
- `testing-integration` — when the risk is in persistence, serialization, transport or wiring.
- `testing-regression` — when the unit test is the reproduction vehicle for a defect.
- `testing-test-data` — factories, builders, object mothers and privacy-safe fixtures.
- `testing-property` — when examples are insufficient and an invariant is available.
- `vitest-tests` / `jest-tests` (planned) — exact mock, timer, module and assertion APIs for the installed runner.
- `software-engineering` — change safety and review; `security` when the unit implements a trust decision.
- `typescript` — typed builders, discriminated unions and test helpers.

Do not duplicate runner configuration or integration mechanics here.

## External recommendations

`pocock-tdd` (`mattpocock/skills`, selector `tdd`, MIT) is optional, advisory and disabled by default. It is conditionally relevant for a red-green-refactor loop; the per-skill license must still be verified before use, and its content must not be copied or bundled. First-party fallback: this skill's failing-first step plus `testing-regression`. Skip it when the project uses a different change workflow.

## Sources

- Vitest, *Mocks* and *API* (accessed 2026-12-07; verify the installed major, anchor 5.1.2): https://vitest.dev/api/mock and https://vitest.dev/api/
- Jest, *Mock Functions* and *Jest Object* (accessed 2026-12-07; verify the installed major, anchor 30.5.2): https://jestjs.io/docs/mock-functions and https://jestjs.io/docs/jest-object
- Martin Fowler, *TestDouble* and *Mocks Aren't Stubs* (accessed 2026-12-07; double taxonomy and classicist/mockist tradeoff): https://martinfowler.com/bliki/TestDouble.html
- Martin Fowler, *The Practical Test Pyramid* (accessed 2026-12-07; where unit tests fit): https://martinfowler.com/articles/practical-test-pyramid.html
- Google Testing Blog, *Test Sizes* (accessed 2026-12-07; small-test constraints): https://testing.googleblog.com/2010/12/test-sizes.html
- fast-check, *Introduction* (accessed 2026-12-07; when example-based cases are insufficient): https://fast-check.dev/docs/introduction/

Version-dependent note: mock hoisting, ESM behaviour, fake-timer defaults and assertion APIs differ by runner major. Read the installed version before copying an example.

## Reference map

- `references/doubles.md` — stub, spy, mock and fake decision table, seam patterns, mock-drift risks and worked examples. Load when choosing a double or simplifying an over-mocked test.
- `references/cases.md` — equivalence partitioning, boundary tables, naming, error and state cases, and a case-design worksheet. Load when designing inputs.
- `references/determinism.md` — clock, randomness, module state, environment and cleanup recipes for unit tests. Load when a unit test is flaky or order-dependent.
- `references/failure-modes.md` — over-mocking, tautology, implementation coupling, misleading green tests and recovery. Load when tests are contested or refactoring is expensive.
- `references/sources.md` — verified runner and testing sources, version gates and citation rules. Load when a claim depends on a version or date.
