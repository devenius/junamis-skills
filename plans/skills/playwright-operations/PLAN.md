---
id: playwright-operations
status: planned
kind: capability
category: testing-quality
family: playwright
title: "traces, screenshots, CI parallelism and flaky test diagnosis"
updated: 2026-12-07
---

# `playwright-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

traces, screenshots, CI parallelism and flaky test diagnosis. This capability belongs to the `playwright` family in the `testing-quality` category. It is independently selectable; it does not require the whole `playwright` family.



## Activation boundary

- Positive: a task whose concrete outcome is “traces, screenshots, CI parallelism and flaky test diagnosis”.
- Positive: an existing project that needs this capability and has a discoverable playwright implementation.
- Negative: a broad playwright redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `frontend` or `testing-end-to-end`.

## Topics to author

- traces
- screenshots
- CI parallelism
- flaky test diagnosis
- Discovery: how to establish the current playwright version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which playwright sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the traces, screenshots, CI parallelism and flaky test diagnosis outcome.
- Failure handling: the most likely incorrect or unsafe outcome and how to recover.

## Likely workflow

1. **Discover.** Identify the risk and behavior under test; choose the smallest test level that proves it; make the test deterministic; verify failure diagnostics; run the suite and report what was not covered.
2. **Bound.** Confirm the task is `playwright-operations` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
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

- Activation positive: “traces, screenshots, CI parallelism and flaky test diagnosis” in a project that uses playwright; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `frontend` or `testing-end-to-end`; expect this skill not to activate.
- Compatibility: an older or mixed-version playwright project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to playwright, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`frontend`, `playwright`, `testing-end-to-end`, `testing-visual`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper playwright techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://playwright.dev/docs/intro (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
