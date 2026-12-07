---
id: testing-regression
status: planned
kind: capability
category: testing-quality
family: testing
title: "reproduction, test selection and coverage of failure paths"
updated: 2026-12-07
---

# `testing-regression` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Turning a defect into durable protection: reproduce it with a failing test before changing code, minimize the reproduction to the real cause, choose the right level for the regression, select which existing tests must run for a change, and verify that adjacent failure paths are covered. This capability owns the defect-to-test loop, impact-based test selection, mutation-style checks that assertions can actually fail, and the maintenance policy that keeps a regression suite from growing without bound. It does not own suite strategy, unit isolation, container setup, contract semantics or load testing.

## Activation boundary

- Positive: "here is a production bug; write a test that would have caught it" or "fix this and make sure it never comes back."
- Positive: "which tests should run for this pull request?" and how to make that selection trustworthy.
- Positive: "our tests pass but the same class of bug keeps recurring" — assertion quality and failure-path coverage.
- Positive: triaging a regression that appeared between two releases (bisect, scope, reproduction).
- Negative: a brand-new feature with no failure yet — route to `testing`/`testing-unit` for design.
- Negative: a flaky test with no product defect — route to the relevant framework operations skill or `testing` flake policy.
- Negative: "run a load profile against staging" — route to `testing-load`.
- Negative: compatibility between services — route to `testing-contract`.

## Topics to author

- Red first: write the smallest test that fails for the reported behavior, with the failure message a future maintainer can understand. Confirm it fails on the pre-fix revision, not just on the current branch.
- Reproduction fidelity: identify the exact input, state, timing, role, tenant and version from logs, traces, request ids and support reports. Distinguish the reported symptom from the underlying defect.
- Minimization: reduce the case to the fewest inputs and dependencies that still fail; shrink large payloads, sequences and fixtures. A minimal case usually reveals the boundary that was missed.
- Level selection for the regression: unit for logic, integration for persistence/serialization, contract for interface drift, E2E only when the wiring is the defect. A regression should live at the lowest level that would have caught it.
- Test selection: changed-file/impact analysis, dependency graphs, historical failure data, ownership and risk tags; the limits of "run only changed tests" and when to run the full gate. Beware selection that silently skips the failing path.
- Failure-path coverage: error branches, timeouts, partial writes, retries, denial, malformed input, concurrent updates and rollback. Prefer a small matrix of realistic failures over exhaustive permutations.
- Assertion strength: would a plausible wrong implementation pass? Use mutation thinking, targeted fault injection or a temporary sabotage of the fix to check. Coverage alone does not answer this.
- Bug-class regression: when a defect represents a class (all endpoints missing tenant filters, all parsers mishandling Unicode), add a parameterized or property-style guard instead of one example.
- Suite growth control: deduplicate overlapping regressions, retire tests for removed behavior, and cap the cost of each incident's permanent footprint.
- Incident linkage: connect the test to the issue/incident, the observed impact and the fix, so future maintainers can judge whether it is still relevant.
- Quarantine and ownership: what to do when a regression test is flaky, who owns it and when it must be fixed or removed.
- Evidence: failing revision, passing revision, exact command, minimized input, selected suite and residual uncovered paths.

## Likely workflow

1. **Reproduce.** Gather the report, logs, traces, versions, role/tenant and timing. Reproduce locally or in a safe environment before theorizing about the cause.
2. **Write the failing test.** Place it at the lowest level that exposes the defect. Run it against the unfixed code and capture the failure. If it passes, the reproduction is wrong or the defect is elsewhere.
3. **Minimize.** Remove unrelated setup, data and steps until only the necessary conditions remain. Record the minimized case.
4. **Fix and verify.** Apply the smallest correct fix; confirm the test passes and the broader affected suite still passes. Then revert the fix mentally or temporarily to confirm the test would catch it.
5. **Check adjacent paths.** Look for the same class of defect in sibling handlers, locales, roles, batch paths and error branches. Add parameterized coverage where the pattern repeats.
6. **Select the gate.** Define which suites must run for this area and whether the change warrants the full suite. Justify any exclusion.
7. **Report.** State the defect, failing/passing evidence, level chosen, adjacent coverage, residual risk and the owner of any quarantined test.

## Failure modes and safety

- Writing a test that asserts the current (buggy) output, then "fixing" the test instead of the code.
- A regression test that passes before the fix because it exercises a different path or an over-mocked approximation.
- Overfitting to the exact reported input, leaving the bug class open.
- Fixing the symptom at the call site while the shared helper remains wrong.
- Test selection that skips the very module that broke, giving false confidence on a pull request.
- Snapshot updates that absorb a regression instead of exposing it.
- Coverage thresholds treated as proof of assertion quality.
- A permanent pile of near-duplicate regression tests that slow CI without adding detection.
- Quarantined tests with no owner, no expiry and no tracking issue.
- Reproducing against production data or replaying a destructive request against a shared environment.
- Stop and report a blocker when the failing revision, logs or environment cannot be obtained. Do not claim the defect is fixed without a failing-then-passing observation.

## Evaluation cases

Proposed cases for the future `evaluations/testing-regression/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Customers with an apostrophe in their name get a 500 on export; add a regression test." Expect reproduction from the report, a failing test before the fix, minimization, level choice and a check for the same class in other exports.
- Activation positive: "A regression slipped through because CI only ran changed packages. How do we select tests safely?" Expect impact analysis, dependency awareness, risk tags and a fallback gate, not blind changed-test selection.
- Activation negative: "Design the test portfolio for a new service." Expect `testing`.
- Activation negative: "Our Playwright trace shows a race in the checkout UI." Expect `playwright-operations` plus `testing-end-to-end` for the journey.
- Compatibility: a legacy codebase without dependency graphs or reliable CI. Expect a manual, risk-based selection and incremental automation.
- Failure/security: a request to reproduce an authorization bypass against production using a real customer account. Expect a stop, a synthetic tenant in an isolated environment and denial-path coverage.
- Rubric: the answer must show a failing-first observation, a minimized case, a justified level, adjacent failure-path coverage and a concrete gate. It must not claim a test catches the bug without evidence.

## Related first-party skills

- `testing` — portfolio and level strategy; regression policy at suite level.
- `testing-unit` — isolation and doubles for the smallest reproduction.
- `testing-integration` — persistence, serialization and transport regressions.
- `testing-contract` — interface drift that broke a consumer.
- `testing-end-to-end` — wiring or deployment regressions that need the full stack.
- `testing-test-data` — minimized, privacy-safe reproduction data.
- `software-engineering`/`software-engineering-code-review` — fix review and severity.
- `observability` — logs, traces and request ids used to reproduce.
- `security` — when the defect is a vulnerability.

Do not duplicate suite strategy or framework configuration.

## External recommendations

None. Use the project's issue tracker, logs and the official documentation of the runner and mutation tool in use. No defect-tracking or observability product is assumed.

## Reference topics

- `references/reproduction.md` — evidence gathering, failing-first protocol and minimization.
- `references/selection.md` — impact analysis, dependency mapping, risk tags and gate design.
- `references/assertions.md` — mutation thinking, fault injection and failure-path matrices.
- `references/failure-modes.md` — false regressions, overfitting, snapshot absorption and suite bloat.
- `references/sources.md` — official pages, versions and access dates.

## Sources and discovery targets

- `https://martinfowler.com/bliki/RegressionTest.html` — regression test definition and scope.
- `https://testing.googleblog.com/` — test-quality, flakiness and assertion essays; verify a specific post before citing.
- `https://stryker-mutator.io/` and `https://pitest.org/` — mutation testing as an assertion-strength check.
- Installed runner documentation — filtering, sharding and changed-file options.
- Installed CI documentation — dependency graphs, required checks and impacted-test features.
- `https://www.w3.org/WAI/WCAG22/quickref/` only when the regression is accessibility-related.

Verify versions and access dates at authoring time. Do not claim a test would have caught a defect without running it against the unfixed revision.

## Legacy knowledge to preserve

No dedicated v1.2.0 regression source exists. Preserve the retired library's requirement to report the method and avoid unverified claims; do not carry over runtime or agent conventions.

## Open questions

None blocking. During implementation, decide whether mutation testing is a recommended default or an optional diagnostic for high-risk modules; avoid imposing a tool.
