---
name: testing-regression
description: "Turn a defect into durable protection: reproduce it with a failing test before fixing, minimize the case, choose the right test level, select the gate and verify that assertions and adjacent failure paths actually catch the bug class. Use after an incident, when CI misses a regression, or when the suite has grown noisy. Does not own portfolio strategy, unit isolation, contract semantics or load testing."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: testing
  category: testing-quality
  kind: capability
---

# Regression testing

A regression test is evidence that a specific defect cannot return unnoticed. The discipline is failing-first: observe the test fail against the unfixed revision, minimize the reproduction, place it at the lowest level that exposes the defect, and confirm the assertion would catch a plausible wrong fix. A test added after the fix without a red observation proves only that the current code passes.

## Purpose and activation

Activate when the task is to:

- turn a production bug, support report or incident into a test that would have caught it;
- triage a regression between two releases and find the change that introduced it;
- decide which tests a pull request must run, and how to keep that selection trustworthy;
- explain why the same bug class keeps recurring despite passing tests;
- strengthen a weak assertion, cover an adjacent failure path or stop snapshot updates from absorbing regressions;
- reduce a bloated suite of overlapping regression tests without losing detection.

Outcome: a minimized failing-first reproduction, a justified level and gate, adjacent-failure coverage where the class repeats, a fix verified by the same test, and a permanent test with an owner and an incident link.

## When not to use

- A new feature with no observed failure: use `testing` and `testing-unit` for design, not this capability.
- A flaky test with no product defect: use the runner's operations guidance or the `testing` flake policy; this skill owns defect regressions.
- The question is overall portfolio shape, coverage policy or the pyramid: use `testing`.
- The failure is a service interface mismatch: use `testing-contract`.
- The failure is load, saturation or capacity: use `testing-load` or `performance`.
- The failure needs a full browser journey to reproduce: use `testing-end-to-end`; this skill chooses the regression level and evidence.
- The defect is a vulnerability with active exploitation: use `security`; regression coverage follows containment.

## Project discovery

Record before writing the test:

1. **The report.** Exact symptom, input, user role, tenant, locale, time, request id, trace id and affected version from logs or support. Distinguish the reported symptom from the suspected defect.
2. **Revisions.** The last known good revision, first known bad revision, current branch and deploy tags. You need a revision where the failure can be observed.
3. **Runner and commands.** Test runner and version, focused command, full command, filtering and sharding options, retry policy and CI job. Read the config; do not invent flags.
4. **Existing coverage.** Tests near the affected code, their level, fixtures, mocks and whether they exercise the failing path or an approximation of it.
5. **Failure-path inventory.** Error branches, timeouts, partial writes, retries, denial, malformed input, concurrent updates, rollback and empty/loading states around the defect.
6. **Selection inputs.** Changed-file detection, dependency graph, ownership tags, risk labels, historical failures and required checks.
7. **Acceptance.** What "fixed" means, who owns the regression, and whether the suite budget allows the new test.

If the failing revision, logs or a safe environment cannot be obtained, report `blocked` and state what evidence is missing. Do not claim the defect is fixed without a failing-then-passing observation.

## Workflow

1. **Reproduce before theorizing.** Use the smallest environment that can show the defect. Capture the exact request, input, state and version. If it does not reproduce, the report is incomplete or the environment differs.
2. **Write the smallest failing test.** Place it at the lowest level that exposes the defect. Run it against the unfixed revision and capture the failure message. If it passes, the reproduction is wrong or the defect is elsewhere.
3. **Minimize the case.** Remove unrelated setup, data, steps and dependencies until only the necessary conditions remain. A minimal case usually reveals the missed boundary.
4. **Choose the level.** Unit for logic, integration for persistence or serialization, contract for interface drift, end-to-end only when wiring is the defect. A regression belongs at the lowest level that would have caught it.
5. **Fix and verify.** Apply the smallest correct fix. Confirm the same test passes, the affected suite passes, and the fix did not merely change the assertion.
6. **Prove sensitivity.** Temporarily revert the fix or inject a plausible wrong implementation; confirm the test fails. Restore. A test that cannot fail for the defect is not a regression test.
7. **Check adjacent paths.** Look for the same class in sibling handlers, locales, roles, batch paths, error branches and shared helpers. Add parameterized or property-style coverage where the pattern repeats.
8. **Select the gate.** Define which suites must run for this area and whether the change warrants the full suite. Justify any exclusion; never let changed-file selection skip the module that broke.
9. **Retain and link.** Keep the test, link the incident or issue, record the failing and passing revisions, and assign an owner for any quarantine.
10. **Report.** State the defect, evidence, minimized input, level, adjacent coverage, selected gate, residual risk and what remains unverified.

### Level selection

| Level | Proves | Choose when | Avoid when |
|---|---|---|---|
| Unit | Logic, validation, mapping, permission predicate | A pure function reproduces the defect | The defect depends on SQL, serialization or wiring |
| Integration | Persistence, transaction, migration, DTO shape | The boundary is the defect | A unit test can prove the same rule |
| Contract | Request/response schema, status, compatibility | A consumer broke on interface drift | No contract is versioned or asserted |
| End-to-end | Real wiring, routing, browser behavior | Only the full stack reproduces it | A lower level already catches it |
| Property / parameterized | A class of inputs or bug class | The defect repeats across values | One concrete case is clearer and sufficient |

A regression at the wrong level is either too slow, too mock-dependent or too narrow. Prefer the lowest level that genuinely exercises the defect; do not use end-to-end to compensate for missing seams.

### Test selection and the gate

- **Changed-file selection** is a fast first pass, not proof. It can miss generated code, configuration, schema, templates, migrations and dynamically imported modules.
- **Dependency-aware selection** walks the import graph from changed files to tests. It still misses runtime edges, environment changes and data migrations.
- **Risk tags and ownership** add suites for critical paths, security boundaries and shared libraries even when the diff is small.
- **Historical failure data** can prioritize, but it can also reinforce old blind spots; do not let it define the whole gate.
- **Fallback gate:** run the full suite before merge when selection is uncertain, when shared infrastructure changed, or when the change crosses a package boundary.
- **Report the selection:** name the command, the included suites and the excluded ones with a reason. A green selected run is not a green full run.

### Assertion strength and fault injection

- Ask: "Would a plausible wrong implementation pass?" Coverage alone cannot answer this.
- Temporarily break the fix, invert a condition, remove a guard or return a wrong value; the regression must fail. Restore immediately.
- Assert the observable contract: status, error shape, persisted state, emitted event, visible outcome. Avoid asserting internal calls unless the call is the contract.
- For a bug class, add a parameterized matrix or a property; for one incident, keep one clear example.
- Use mutation testing as a diagnostic for high-risk modules, not as a universal gate. Surviving mutants indicate assertions that cannot fail; equivalent mutants are noise.

### Failure-path coverage

| Path | Example assertion |
|---|---|
| Denial | Wrong role or tenant receives the documented denial, no data leak |
| Timeout | Deadline error, bounded retry, no partial commit |
| Partial write | Rollback leaves no orphan row or event |
| Duplicate delivery | One effect, stable response, idempotency key stored |
| Malformed input | Stable validation error, no crash or stack trace |
| Concurrent update | Last-write rule or conflict response is explicit |
| Empty / loading / error UI | The user sees the documented state, not a blank screen |

Prefer a small, realistic matrix over exhaustive permutations. Each added case should map to a distinct failure mechanism.

### Snapshot absorption and suite bloat

- A snapshot update is a code change. Review the diff, not only the pass/fail. A large accepted snapshot can hide broken markup, missing labels, removed focus targets or a changed error message.
- Never run update mode automatically in CI. New snapshots should fail in CI and be reviewed in a pull request.
- Prefer explicit assertions for behavior and contract; reserve snapshots for small, stable serialization whose full diff a reviewer will read.
- Deduplicate overlapping regressions found during the same incident. Keep one test per defect class, plus examples that clarify distinct boundaries.
- Retire tests for removed behavior and tests that only assert implementation details. A permanent pile of near-duplicates slows CI without adding detection.
- Record why each regression exists and link the incident. A future maintainer must be able to judge whether it is still relevant.

## Correctness, security, performance and operations

**Correctness.** The test must fail on the pre-fix revision and pass on the fix. The failure message must identify the scenario and the violated expectation. The minimized input must remain valid for the chosen level.

**Security.** Never reproduce against production, shared staging or a real customer account. Use a synthetic tenant in an isolated environment. Test denial and data-boundary paths; do not print tokens, personal data or secrets in failure output or snapshots. If a real credential was exposed, remove and rotate it.

**Performance.** Keep the regression at the cheapest level that catches it. Avoid sleeps and oversized fixtures. Measure the added suite time and prune overlapping cases. Do not turn a correctness regression into a load test.

**Operations.** Make the failure diagnosable with the command, revision, seed and input. Quarantine only with an owner, a linked incident and a fix date. A retry that hides the first failure destroys the evidence.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Test asserts the buggy output | The test passes before the fix | Rewrite around the expected contract; rerun on the pre-fix revision |
| Test passes before the fix | No red observation | Fix the reproduction; it exercises another path or an over-mocked approximation |
| Overfit to the reported input | Only one exact value is covered | Add the bug-class matrix or property |
| Symptom fixed at the call site | Shared helper remains wrong | Fix the shared boundary and add coverage there |
| Selection skips the broken module | Green PR, production regression | Add dependency/risk coverage and a full-suite fallback |
| Snapshot update absorbs the regression | Large diff accepted automatically | Review the snapshot; replace with explicit assertions |
| Coverage treated as proof | High coverage, weak assertions | Inject faults; use mutation diagnostics |
| Near-duplicate pile | Slow suite, no new detection | Deduplicate; keep one test per class plus boundary examples |
| Quarantine with no owner | Test disabled indefinitely | Assign owner, expiry and tracking issue |
| Unsafe reproduction | Production or real customer data used | Stop; use a synthetic tenant in an isolated environment |
| Claim without evidence | "Fixed" but no failing/passing record | Report blocked; run the red/green sequence |

## Verification and completion criteria

Use the project's real commands and record the output:

- Focused test on the unfixed revision: observed failure, with the message.
- The same focused test on the fix: observed pass.
- Full affected suite and type check; note any exclusion.
- Deliberate re-break of the fix: the regression fails again, then restore.
- Selection command and the suite it selected; state what was not selected.
- Adjacent-path cases and the matrix or property used.
- Snapshot diff review, if a snapshot changed.

Complete when:

- the test fails on the pre-fix revision and passes on the fix;
- the reproduction is minimized and the input is domain-valid;
- the level is the lowest that genuinely catches the defect;
- the assertion would fail for a plausible wrong implementation;
- adjacent failure paths and the same bug class are covered where they exist;
- the gate includes the affected suites or justifies the full-suite fallback;
- the incident is linked, the owner is named, and residual risk is stated.

## Related first-party skills

Load only what the task needs.

- `testing` — portfolio, level strategy, coverage policy and flake policy at suite level.
- `testing-unit` — isolation, doubles and the smallest reproduction.
- `testing-integration` — persistence, serialization, transport and transaction regressions.
- `testing-contract` — interface drift that broke a consumer.
- `testing-end-to-end` — wiring or deployment regressions that need the full stack.
- `testing-test-data` — minimized, privacy-safe reproduction data.
- `testing-property` — parameterized or property-style coverage for a bug class.
- `observability` — logs, traces, request ids and versions used to reproduce.
- `software-engineering` — fix review, severity and evidence discipline.
- `security` — when the defect is a vulnerability; regression coverage follows containment.

Do not duplicate suite strategy, framework configuration or mutation-tool installation.

## External recommendations

None. Use the project's issue tracker, logs and the official documentation of the installed runner, CI and mutation tool. No defect-tracking, observability or hosted test-selection product is assumed, bundled or required. Any external recommendation already approved by the project is optional; these evidence rules remain the fallback.

## Sources

- ISTQB, *Regression Testing* glossary entry (vocabulary only; checked 2026-12-07): https://istqb-glossary.page/regression-testing
- Martin Fowler, *Eradicating Non-Determinism in Tests* (2011-04-14; flaky regression suites; checked 2026-12-07): https://martinfowler.com/articles/nonDeterminism.html
- Martin Fowler, *Test Pyramid* (test levels and suite shape; checked 2026-12-07): https://martinfowler.com/bliki/TestPyramid.html
- Google Testing Blog, *Test Sizes* (small/medium/large; checked 2026-12-07): https://testing.googleblog.com/2010/12/test-sizes.html
- Vitest, *Command Line Interface* (v5.1.2; filtering and `--changed`; checked 2026-12-07): https://vitest.dev/guide/cli.html
- Vitest, *Running Only Affected Tests* (v5.1.2; `--changed` and `--since-last-run`; checked 2026-12-07): https://vitest.dev/guide/recipes/affected-tests.html
- Jest, *CLI Options* (30.5; `--onlyChanged`, `--findRelatedTests`, `--changedSince`; checked 2026-12-07): https://jestjs.io/docs/cli
- Stryker Mutator, *What is mutation testing?* (checked 2026-12-07): https://stryker-mutator.io/docs/
- PIT Mutation Testing (JVM; checked 2026-12-07): https://pitest.org/
- Playwright, *Visual comparisons* (1.65.2; snapshot review and update mode; checked 2026-12-07): https://playwright.dev/docs/test-snapshots
- W3C WAI, *How to Meet WCAG 2.2* (only for accessibility-related regressions; checked 2026-12-07): https://www.w3.org/WAI/WCAG22/quickref/

Version-dependent note: runner filters, changed-file behavior, snapshot defaults and mutation-tool options change by major. Verify the installed version before copying a command.

## Reference map

| File | Load when |
|---|---|
| [Reproduction](references/reproduction.md) | Gathering evidence, observing red first, minimizing a case and recording revisions |
| [Selection](references/selection.md) | Designing changed-file, dependency, risk-based and full-suite gate selection |
| [Assertions](references/assertions.md) | Strengthening assertions, injecting faults, covering failure paths and using mutation diagnostics |
| [Failure modes](references/failure-modes.md) | Diagnosing false regressions, overfitting, snapshot absorption, suite bloat and unsafe reproduction |
| [Sources](references/sources.md) | Checking a version-specific runner flag, source date or citation for a regression claim |
