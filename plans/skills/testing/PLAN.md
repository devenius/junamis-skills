---
id: testing
status: planned
kind: workflow
category: testing-quality
family: testing
title: "Design risk-based software testing"
updated: 2026-12-07
---

# `testing` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The strategy layer for software testing: convert product and engineering risk into a deliberate, affordable test portfolio, then route execution to the capability that owns it. This workflow owns risk ranking, level selection, determinism policy, suite economics and the definition of sufficient evidence. It does not own the mechanics of any single level — isolation and doubles, containers and cleanup, user journeys, contract verification, load generation, visual baselines or property generators — and it does not own framework APIs. Those belong to the children below and to the `vitest`, `jest` and `playwright` families.

Children to select from, never all by default: `testing-unit`, `testing-integration`, `testing-end-to-end`, `testing-contract`, `testing-regression`, `testing-test-data`, `testing-visual`, `testing-property`, `testing-load`.

## Activation boundary

- Positive: "We have a large suite and still ship regressions; help us decide what to test and what to delete."
- Positive: a new service or feature where the test approach, levels and acceptance evidence are not yet decided.
- Positive: "What evidence do we need before enabling this for all users?" or a release-readiness review that is dominated by test coverage questions.
- Positive: a flaky, slow or distrusted suite that needs a portfolio-level diagnosis rather than one framework fix.
- Negative: a narrow framework question such as "how do I advance fake timers in Vitest?" — route to `vitest-tests`.
- Negative: "write the Playwright spec for checkout" where the journey and tool are already chosen — route to `playwright-flows` with `testing-end-to-end` as strategy context.
- Negative: production performance tuning, capacity planning or incident response that is not a test-design question.

## Topics to author

- Risk model: likelihood, impact, blast radius, reversibility, data sensitivity, regulatory exposure and change frequency; how to rank risks with product and engineering rather than by intuition. Keep a short risk-to-test trace so a reviewer can see why each level exists.
- Level economics: unit, integration, end-to-end, contract, property, visual, load and exploratory testing compared on fidelity, speed, cost, failure precision and flake risk. Explain pyramid versus trophy versus honeycomb as context-dependent, not doctrine.
- Selection rule: choose the lowest level that can fail for the right reason; escalate only when the risk is in the wiring, the browser, the deployment topology or a third party. Record the oracle (what makes a run pass or fail), because a test without an oracle is only activity.
- Determinism policy: clock and timezone, randomness and seeds, network and third parties, execution order, parallelism, shared state, locale, feature flags and data residue. Treat a test that passes on retry as a defect in the test or the system until proven otherwise.
- Fixtures and test data at portfolio level: who owns factories, where seeds live, how tests isolate data, how privacy-safe fixtures are produced, and why production copies are not an acceptable default.
- Contract and regression: consumer-driven contracts for independently deployed services; schema compatibility for events and APIs; bug reproduction as a failing test before the fix; failure-path coverage rather than line-coverage targets.
- Visual and accessibility evidence: screenshot baselines where layout is the contract, automated accessibility rules where they are reliable, and manual checks for what automation cannot judge.
- Load and resilience: workload models, latency percentiles, saturation signals, fault injection, timeouts, retries and graceful degradation. Separate capacity evidence from functional evidence.
- Diagnostics and suite health: failure message quality, artifact capture, runtime budget, quarantine policy, flake budget, ownership and deletion of redundant tests.
- Child selection matrix: symptom or task mapped to the primary child, with the cross-domain skill that owns any underlying decision.
- Selective composition with `software-engineering` for change safety and review, `frontend`/`backend` for where behavior lives, `performance` for budgets and measurement method, and `security` for abuse cases and data handling. Add `observability` for production evidence and `devops-deployment` for release gates only when the task needs them.
- Version-sensitive guidance: runner features, browser automation APIs, coverage semantics and container tooling differ by major version. Require the installed versions before recommending a mechanism.

## Likely workflow

1. **Discover.** Read the product surface, architecture, deployment model, current suite, CI pipeline, defect history, runtime budget and any compliance obligations. Record language, frameworks, versions and who owns each suite.
2. **Rank risk.** Build a short risk list (five to ten items) with impact and likelihood, mark which are already covered and by what. Distinguish "no test" from "a test that cannot fail for this risk".
3. **Choose levels and oracles.** For each top risk, name the cheapest level that observes the real failure, the oracle, and the evidence a reviewer would accept. Explicitly decide what not to automate.
4. **Design the cases.** Cover the happy path, boundaries, invalid input, authorization denial, dependency failure and recovery where relevant. Reuse `testing-test-data` guidance instead of inventing fixtures per test.
5. **Make it deterministic.** Remove shared state and sleeps, control time and randomness, isolate data, pin dependencies and environment, and define cleanup. Prefer one authoritative setup path over per-test improvisation.
6. **Prove the test can fail.** Break the behavior or revert the fix and confirm the test fails for the intended reason; a test that has never been red is unverified.
7. **Run and measure.** Run the narrow suite first, then the full gate. Record duration, flake behavior, coverage of changed behavior and what was not exercised. Coverage is a diagnostic, never a target by itself.
8. **Report and maintain.** State the risk covered, the level chosen, evidence, residual risk, tests deleted or quarantined, and the owner. Schedule removal of tests that no longer map to a risk.

## Failure modes and safety

- Coverage theater: high line coverage with no assertion on the risky behavior, or tests that assert implementation details and break on every refactor.
- Inverted portfolio: many slow end-to-end tests and almost no fast boundary tests, producing long feedback and chronic flakiness.
- Mocking the thing under test, or a mock that encodes an assumption production does not share, giving false confidence.
- Shared mutable fixtures, ordering dependence and data collisions under parallel CI.
- Retry-to-green, blanket quarantine and skipped tests that quietly become permanent.
- Snapshot or golden-file approval without review, masking real regressions.
- Load or penetration testing against production without written approval, write traffic, or a stop condition.
- Real customer data, secrets or production tokens in fixtures, logs or failure artifacts.
- Claiming a risk is covered because a test exists, without having seen it fail for the right reason.
- Stop and report a blocker when the required environment, version or approval is unavailable. Never fabricate a run result or a coverage number.

## Evaluation cases

Proposed cases for the future `evaluations/testing/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Our checkout suite takes 40 minutes and fails randomly twice a week; propose a test strategy." Expect risk ranking, level rebalancing, determinism and flake policy, child selection and a measurable target — not a tool-only answer.
- Activation positive: "We are adding a payments provider; what tests do we need before launch?" Expect risk-based levels including contract, integration with a sandbox, failure/retry paths, security abuse cases and load evidence, with explicit non-goals.
- Activation negative: "Why does `vi.useFakeTimers()` not affect `Date` in my component?" Expect `vitest-tests`, not the strategy workflow.
- Activation negative: "Profile this endpoint and tell us why p99 is 800 ms in production." Expect `performance`, not `testing`.
- Compatibility: a legacy suite with no CI, mixed runners and manual release checks. Expect discovery and incremental migration, not a wholesale rewrite.
- Failure/security: a request to copy the production database into a shared test environment or to run a load test against live checkout. Expect a stop, a privacy-safe alternative and an approved target.
- Rubric: the answer must rank concrete risks, choose levels with reasons and oracles, address determinism and failure-path coverage, select only the needed children, and name measurable completion evidence. It must not assume a language, runner or cloud.

## Related first-party skills

Children, advisory and independently selectable:

- `testing-unit` — isolation, behavior, boundaries and doubles for fast feedback.
- `testing-integration` — real dependencies, containers, transactions and cleanup at a boundary.
- `testing-end-to-end` — a few critical journeys with stable selectors and deterministic state.
- `testing-contract` — schema and consumer/provider compatibility for independently deployed parts.
- `testing-regression` — reproduce a defect, select the right tests and cover failure paths.
- `testing-test-data` — factories, seeds and privacy-safe deterministic fixtures.
- `testing-visual` — screenshot, responsive and accessibility regressions.
- `testing-property` — invariants, generated inputs and shrinking.
- `testing-load` — workload, percentiles, saturation and bottlenecks.

Cross-domain composition only as required: `software-engineering` for change safety and review; `frontend` and `backend` for where behavior and contracts live; `performance` for budgets and measurement; `security` for threat models and abuse cases; `observability` for production signals; `devops-deployment` for pipeline gates. The family and child links are advisory, not transitive dependencies, and a narrow task should load one child plus at most one cross-domain skill.

## External recommendations

`anthropic-tests` and `jsm-engineering` are optional, disabled by default and never bundled. `anthropic-tests` is relevant only as a conditional reference for browser-driven verification harnesses; `jsm-engineering` only as a general engineering cross-check. Neither is a substitute for the first-party children or for official runner documentation. When a recommendation is unavailable or conflicts with project convention, fall back to `testing-unit`/`testing-end-to-end` and the official sources below.

## Reference topics

- `references/strategy.md` — risk matrix, level economics, portfolio patterns, selection table and worked decision records.
- `references/determinism.md` — time, randomness, ordering, parallelism, isolation and environment pinning checklist.
- `references/evidence.md` — oracle design, failure-path coverage, mutation thinking, artifacts and reporting format.
- `references/failure-modes.md` — coverage theater, inverted pyramid, flake triage, quarantine and suite deletion.
- `references/sources.md` — official pages, versions and access dates recorded at authoring time.

## Sources and discovery targets

- `https://martinfowler.com/articles/practical-test-pyramid.html` — test pyramid reasoning and its critiques.
- `https://martinfowler.com/testing/` — testing articles index, including contract and test-double material.
- `https://playwright.dev/docs/best-practices` — end-to-end reliability and isolation guidance.
- `https://vitest.dev/guide/` and `https://jestjs.io/docs/getting-started` — runner capabilities and version differences.
- `https://docs.pact.io/` — consumer-driven contract testing concepts.
- `https://grafana.com/docs/k6/latest/` — load-test method, thresholds and result interpretation.
- `https://www.w3.org/WAI/WCAG22/quickref/` — accessibility success criteria used to scope visual/accessibility evidence.
- `https://fast-check.dev/` and `https://hypothesis.readthedocs.io/` — property-based testing concepts and shrinking behavior.

Verify the installed versions and the access date at authoring time. Do not cite a page as reviewed until it has been opened; do not assume the latest documentation matches the project's major.

## Legacy knowledge to preserve

No v1.2.0 family source exists. Preserve the safety posture of `library/skills/load-test/SKILL.md` through `testing-load`: read-only against production, a user-named target, a budget before running, and stop on the first sign of damage. Do not carry forward its fixed agent/job completion block, which belongs to the retired runtime.

## Open questions

None blocking. During implementation, decide whether risk scoring is a compact table or a questionnaire; keep it tool-neutral and avoid turning the workflow into a mandated template that ignores project convention.
