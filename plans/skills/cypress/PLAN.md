---
id: cypress
status: planned
kind: framework
category: testing-quality
family: cypress
title: "Build Cypress browser tests"
updated: 2026-12-07
---

# `cypress` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Build Cypress browser tests. This framework belongs to the `cypress` family in the `testing-quality` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `cypress-flows`, `cypress-operations`. The family must not require all of them.

Technology anchors to verify against the installed version: selectors/data-cy; fixtures/intercepts; retry-ability; test isolation; screenshots/videos; CI parallelism; flaky tests.

## Activation boundary

- Positive: a task whose concrete outcome is “Build Cypress browser tests”.
- Positive: an existing project that needs this capability and has a discoverable cypress implementation.
- Negative: a broad cypress redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `testing-end-to-end` or `frontend`.

## Topics to author

- stable selectors, fixtures, intercepts and retry semantics
- test isolation, artifacts, CI and flaky tests
- selectors/data-cy
- fixtures/intercepts
- retry-ability
- test isolation
- screenshots/videos
- CI parallelism
- flaky tests
- selectors/fixtures
- intercepts
- retry semantics
- isolation
- artifacts/CI

## Likely workflow

1. **Discover.** Identify the risk and behavior under test; choose the smallest test level that proves it; make the test deterministic; verify failure diagnostics; run the suite and report what was not covered. For this plan, verify the concrete anchors: selectors/data-cy; fixtures/intercepts; retry-ability; test isolation.
2. **Bound.** Confirm the task is `cypress` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Flaky tests; mocked behavior that does not match production; missing failure-path coverage; nondeterministic time/network; false confidence from a single run.
- Specific anchors to verify before changing anything: screenshots/videos; CI parallelism; flaky tests.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Build Cypress browser tests” in a project that uses cypress; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `testing-end-to-end` or `frontend`; expect this skill not to activate.
- Compatibility: an older or mixed-version cypress project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to cypress, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`testing-end-to-end`, `frontend`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper cypress techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.cypress.io/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
