---
id: python
status: planned
kind: language
category: languages
family: python
title: "Build maintainable Python applications and libraries"
updated: 2026-12-07
---

# `python` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Build maintainable Python applications and libraries. This language belongs to the `python` family in the `languages` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `python-language`, `python-packaging`, `python-concurrency`. The family must not require all of them.

Technology anchors to verify against the installed version: typing and dataclasses; async/await and asyncio cancellation; context managers and cleanup; pyproject.toml and uv/pip locks; exception chaining; threads/processes/GIL; pytest and fixtures.

## Activation boundary

- Positive: a task whose concrete outcome is “Build maintainable Python applications and libraries”.
- Positive: an existing project that needs this capability and has a discoverable python implementation.
- Negative: a broad python redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `software-engineering`.

## Topics to author

- typing, dataclasses, async, context managers and exceptions
- virtual environments, pyproject, dependency locks and distribution
- asyncio, processes, threads and cancellation
- typing and dataclasses
- async/await and asyncio cancellation
- context managers and cleanup
- pyproject.toml and uv/pip locks
- exception chaining
- threads/processes/GIL
- pytest and fixtures
- async/await and context managers
- packaging with pyproject
- virtual environments and locks
- exceptions and resource cleanup

## Likely workflow

1. **Discover.** Detect the language/runtime version and build tool; follow existing module and error conventions; make a small change; run the formatter, type checker and relevant tests; verify runtime behavior. For this plan, verify the concrete anchors: typing and dataclasses; async/await and asyncio cancellation; context managers and cleanup; pyproject.toml and uv/pip locks.
2. **Bound.** Confirm the task is `python` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Version mismatch; ignored compiler/linter diagnostics; error paths that lose context; unsafe concurrency or resource cleanup; unverified runtime behavior.
- Specific anchors to verify before changing anything: exception chaining; threads/processes/GIL; pytest and fixtures.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Build maintainable Python applications and libraries” in a project that uses python; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `software-engineering`; expect this skill not to activate.
- Compatibility: an older or mixed-version python project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to python, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`software-engineering`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper python techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.python.org/3/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
