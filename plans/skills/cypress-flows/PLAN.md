---
id: cypress-flows
status: planned
kind: capability
category: testing-quality
family: cypress
title: "stable selectors, fixtures, intercepts and retry semantics"
updated: 2026-12-07
---

# `cypress-flows` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

stable selectors, fixtures, intercepts and retry semantics. This capability is part of the `cypress` family in the `testing-quality` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: selectors/data-cy; fixtures/intercepts; retry-ability; test isolation; screenshots/videos; CI parallelism; flaky tests.

## Activation boundary

- Positive: in a cypress project, this task must produce “stable selectors, fixtures, intercepts and retry semantics”; inspect selectors/data-cy and fixtures/intercepts first.
- Positive: an existing cypress project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad cypress redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `frontend` or `testing-end-to-end` rather than this one.

## Topics to author

- stable selectors
- fixtures
- intercepts
- retry semantics
- selectors/data-cy
- fixtures/intercepts
- retry-ability
- test isolation
- screenshots/videos
- CI parallelism
- flaky tests
- Discovery: how to establish the current cypress version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which cypress sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the stable selectors, fixtures, intercepts and retry semantics outcome.

## Likely workflow

1. **Discover.** Inspect selectors/data-cy and fixtures/intercepts; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use retry-ability and test isolation to capture what exists before changing it.
3. **Bound.** Confirm the task is `cypress-flows`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “stable selectors, fixtures, intercepts and retry semantics”; preserve screenshots/videos and keep unrelated refactoring out.
5. **Verify.** Use CI parallelism plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured selectors/data-cy; unverified fixtures/intercepts; missing rollback for retry-ability; unsafe production or shared-environment change affecting test isolation.
- Verify screenshots/videos before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our cypress project, we need to stable selectors, fixtures, intercepts and retry semantics; here are the current selectors/data-cy and fixtures/intercepts.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `frontend` or `testing-end-to-end`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version cypress project with retry-ability; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break test isolation, leak screenshots/videos, or affect production CI parallelism; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual cypress anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`cypress`, `frontend`, `testing-end-to-end`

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

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
