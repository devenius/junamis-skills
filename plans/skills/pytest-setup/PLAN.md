---
id: pytest-setup
status: planned
kind: capability
category: testing-quality
family: pytest
title: "fixtures, parametrization, markers and isolation"
updated: 2026-12-07
---

# `pytest-setup` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

fixtures, parametrization, markers and isolation. This capability is part of the `pytest` family in the `testing-quality` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: fixtures/conftest/scope; parametrize/markers; monkeypatch/mock; pytest-asyncio; database fixtures/transactions; coverage/xdist; plugins.

## Activation boundary

- Positive: in a pytest project, this task must produce “fixtures, parametrization, markers and isolation”; inspect fixtures/conftest/scope and parametrize/markers first.
- Positive: an existing pytest project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad pytest redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `python` or `testing-unit` rather than this one.

## Topics to author

- fixtures
- parametrization
- markers
- isolation
- fixtures/conftest/scope
- parametrize/markers
- monkeypatch/mock
- pytest-asyncio
- database fixtures/transactions
- coverage/xdist
- plugins
- Discovery: how to establish the current pytest version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which pytest sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the fixtures, parametrization, markers and isolation outcome.

## Likely workflow

1. **Discover.** Inspect fixtures/conftest/scope and parametrize/markers; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use monkeypatch/mock and pytest-asyncio to capture what exists before changing it.
3. **Bound.** Confirm the task is `pytest-setup`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “fixtures, parametrization, markers and isolation”; preserve database fixtures/transactions and keep unrelated refactoring out.
5. **Verify.** Use coverage/xdist plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured fixtures/conftest/scope; unverified parametrize/markers; missing rollback for monkeypatch/mock; unsafe production or shared-environment change affecting pytest-asyncio.
- Verify database fixtures/transactions before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our pytest project, we need to fixtures, parametrization, markers and isolation; here are the current fixtures/conftest/scope and parametrize/markers.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `python` or `testing-unit`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version pytest project with monkeypatch/mock; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break pytest-asyncio, leak database fixtures/transactions, or affect production coverage/xdist; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual pytest anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`pytest`, `python`, `testing-unit`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper pytest techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.pytest.org/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
