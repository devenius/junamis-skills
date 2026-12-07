---
id: technical-documentation-api-documentation
status: planned
kind: capability
category: foundation
family: technical-documentation
title: "examples, errors, auth, compatibility and contracts"
updated: 2026-12-07
---

# `technical-documentation-api-documentation` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

examples, errors, auth, compatibility and contracts. This capability is part of the `technical-documentation` family in the `foundation` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: Diátaxis task/reference/concept/how-to split; OpenAPI/JSON Schema contracts; Keep a Changelog and SemVer; ADR and runbook structure; docs-as-code links and linting; ownership and deprecation notices; source provenance and review dates.

## Activation boundary

- Positive: in a technical-documentation project, this task must produce “examples, errors, auth, compatibility and contracts”; inspect Diátaxis task/reference/concept/how-to split and OpenAPI/JSON Schema contracts first.
- Positive: an existing technical-documentation project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad technical-documentation redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `project-discovery` or `software-architecture` rather than this one.

## Topics to author

- examples
- errors
- auth
- compatibility
- contracts
- Diátaxis task/reference/concept/how-to split
- OpenAPI/JSON Schema contracts
- Keep a Changelog and SemVer
- ADR and runbook structure
- docs-as-code links and linting
- ownership and deprecation notices
- source provenance and review dates
- Discovery: how to establish the current technical-documentation version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which technical-documentation sibling or cross-domain skill owns the rest.

## Likely workflow

1. **Discover.** Inspect Diátaxis task/reference/concept/how-to split and OpenAPI/JSON Schema contracts; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use Keep a Changelog and SemVer and ADR and runbook structure to capture what exists before changing it.
3. **Bound.** Confirm the task is `technical-documentation-api-documentation`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “examples, errors, auth, compatibility and contracts”; preserve docs-as-code links and linting and keep unrelated refactoring out.
5. **Verify.** Use ownership and deprecation notices plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured Diátaxis task/reference/concept/how-to split; unverified OpenAPI/JSON Schema contracts; missing rollback for Keep a Changelog and SemVer; unsafe production or shared-environment change affecting ADR and runbook structure.
- Verify docs-as-code links and linting before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our technical-documentation project, we need to examples, errors, auth, compatibility and contracts; here are the current Diátaxis task/reference/concept/how-to split and OpenAPI/JSON Schema contracts.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `project-discovery` or `software-architecture`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version technical-documentation project with Keep a Changelog and SemVer; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break ADR and runbook structure, leak docs-as-code links and linting, or affect production ownership and deprecation notices; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual technical-documentation anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`project-discovery`, `software-architecture`, `software-engineering`, `technical-documentation`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper technical-documentation techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- Official technical-documentation project documentation; discover the canonical URL from the project repository before authoring. Do not invent a URL.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
