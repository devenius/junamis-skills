---
id: jest
status: planned
kind: framework
category: testing-quality
family: jest
title: "Build reliable Jest tests"
updated: 2026-12-07
---

# `jest` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Build reliable Jest tests. This framework belongs to the `jest` family in the `testing-quality` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `jest-setup`, `jest-tests`. The family must not require all of them.

## Activation boundary

- Positive: a task whose concrete outcome is “Build reliable Jest tests”.
- Positive: an existing project that needs this capability and has a discoverable jest implementation.
- Negative: a broad jest redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `testing-unit` or `javascript`.

## Topics to author

- transforms, ESM compatibility, configuration and coverage
- mocks, async behavior, fixtures and integration
- transforms/ESM
- mocks/async
- fixtures
- snapshots
- coverage
- migration to Vitest
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.
- What this family deliberately does not duplicate from its children.
- How to keep the family independently useful when a child skill is unavailable.

## Likely workflow

1. **Discover.** Identify the risk and behavior under test; choose the smallest test level that proves it; make the test deterministic; verify failure diagnostics; run the suite and report what was not covered.
2. **Bound.** Confirm the task is `jest` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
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

- Activation positive: “Build reliable Jest tests” in a project that uses jest; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `testing-unit` or `javascript`; expect this skill not to activate.
- Compatibility: an older or mixed-version jest project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to jest, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`testing-unit`, `javascript`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper jest techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://jestjs.io/docs/getting-started (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
