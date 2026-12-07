---
id: technical-documentation-runbooks
status: planned
kind: capability
category: foundation
family: technical-documentation
title: "prerequisites, recovery steps, verification and escalation"
updated: 2026-12-07
---

# `technical-documentation-runbooks` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

prerequisites, recovery steps, verification and escalation. This capability is part of the `technical-documentation` family in the `foundation` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: Diátaxis task/reference/concept/how-to split; OpenAPI/JSON Schema contracts; Keep a Changelog and SemVer; ADR and runbook structure; docs-as-code links and linting; ownership and deprecation notices; source provenance and review dates.

## Activation boundary

- Positive: in a technical-documentation project, this task must produce “prerequisites, recovery steps, verification and escalation”; inspect purpose and trigger and preconditions first.
- Positive: an existing technical-documentation project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad technical-documentation redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `project-discovery` or `software-architecture` rather than this one.

## Topics to author

- prerequisites
- recovery steps
- verification
- escalation
- purpose and trigger
- preconditions
- ordered steps with commands
- rollback
- escalation/ownership
- on-call contact
- dry run
- last-reviewed date
- Discovery: how to establish the current technical-documentation version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which technical-documentation sibling or cross-domain skill owns the rest.

## Likely workflow

1. **Discover.** Inspect purpose and trigger and preconditions; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use ordered steps with commands and verification to capture what exists before changing it.
3. **Bound.** Confirm the task is `technical-documentation-runbooks`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “prerequisites, recovery steps, verification and escalation”; preserve rollback and keep unrelated refactoring out.
5. **Verify.** Use escalation/ownership plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured purpose and trigger; unverified preconditions; missing rollback for ordered steps with commands; unsafe production or shared-environment change affecting verification.
- Verify rollback before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our technical-documentation project, we need to prerequisites, recovery steps, verification and escalation; here are the current purpose and trigger and preconditions.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `project-discovery` or `software-architecture`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version technical-documentation project with ordered steps with commands; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break verification, leak rollback, or affect production escalation/ownership; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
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
