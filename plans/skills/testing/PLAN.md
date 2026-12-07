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

## Distinctive scope

Design risk-based software testing. This workflow belongs to the `testing` family in the `testing-quality` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `testing-unit`, `testing-integration`, `testing-end-to-end`, `testing-contract`, `testing-regression`, `testing-test-data`, `testing-visual`, `testing-property`, `testing-load`. The family must not require all of them.

## Activation boundary

- Positive: a task whose concrete outcome is “Design risk-based software testing”.
- Positive: an existing project that needs this capability and has a discoverable testing implementation.
- Negative: a broad testing redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `software-engineering` or `performance`.

## Topics to author

- isolation, behavior, boundaries and fixtures
- real dependencies, containers, transactions and cleanup
- critical journeys, stable selectors and deterministic state
- schema, consumer compatibility and provider verification
- reproduction, test selection and coverage of failure paths
- factories, seeds, privacy-safe fixtures and determinism
- screenshots, accessibility and responsive regressions
- invariants, randomized inputs and shrinking
- workload, percentiles, saturation and bottlenecks
- risk-based selection
- unit/integration/E2E
- fixtures/determinism

## Likely workflow

1. **Discover.** Identify the risk and behavior under test; choose the smallest test level that proves it; make the test deterministic; verify failure diagnostics; run the suite and report what was not covered.
2. **Bound.** Confirm the task is `testing` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

## Failure modes and safety

Flaky tests; mocked behavior that does not match production; missing failure-path coverage; nondeterministic time/network; false confidence from a single run.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Design risk-based software testing” in a project that uses testing; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `software-engineering` or `performance`; expect this skill not to activate.
- Compatibility: an older or mixed-version testing project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to testing, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`software-engineering`, `performance`, `security`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

`anthropic-tests`, `jsm-engineering`

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper testing techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://martinfowler.com/testing/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
