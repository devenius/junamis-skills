---
id: python-concurrency
status: planned
kind: capability
category: languages
family: python
title: "asyncio, processes, threads and cancellation"
updated: 2026-12-07
---

# `python-concurrency` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

asyncio, processes, threads and cancellation. This capability is part of the `python` family in the `languages` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: typing and dataclasses; async/await and asyncio cancellation; context managers and cleanup; pyproject.toml and uv/pip locks; exception chaining; threads/processes/GIL; pytest and fixtures.

## Activation boundary

- Positive: in a python project, this task must produce “asyncio, processes, threads and cancellation”; inspect typing and dataclasses and async/await and asyncio cancellation first.
- Positive: an existing python project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad python redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `software-engineering` rather than this one.

## Topics to author

- asyncio
- processes
- threads
- cancellation
- typing and dataclasses
- async/await and asyncio cancellation
- context managers and cleanup
- pyproject.toml and uv/pip locks
- exception chaining
- threads/processes/GIL
- pytest and fixtures
- Discovery: how to establish the current python version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which python sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the asyncio, processes, threads and cancellation outcome.

## Likely workflow

1. **Discover.** Inspect typing and dataclasses and async/await and asyncio cancellation; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use context managers and cleanup and pyproject.toml and uv/pip locks to capture what exists before changing it.
3. **Bound.** Confirm the task is `python-concurrency`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “asyncio, processes, threads and cancellation”; preserve exception chaining and keep unrelated refactoring out.
5. **Verify.** Use threads/processes/GIL plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured typing and dataclasses; unverified async/await and asyncio cancellation; missing rollback for context managers and cleanup; unsafe production or shared-environment change affecting pyproject.toml and uv/pip locks.
- Verify exception chaining before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our python project, we need to asyncio, processes, threads and cancellation; here are the current typing and dataclasses and async/await and asyncio cancellation.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `software-engineering`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version python project with context managers and cleanup; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break pyproject.toml and uv/pip locks, leak exception chaining, or affect production threads/processes/GIL; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual python anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`python`, `software-engineering`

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

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
