---
id: reliability-resilience-testing
status: planned
kind: capability
category: infrastructure-devops
family: reliability
title: "dependency faults, timeouts, load and recovery"
updated: 2026-12-07
---

# `reliability-resilience-testing` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

dependency faults, timeouts, load and recovery. This capability is part of the `reliability` family in the `infrastructure-devops` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: incident command/timeline; rollback/known-good artifact; RPO/RTO/restore drills; resilience testing/fault injection; SLOs/error budgets; postmortems.

## Activation boundary

- Positive: in a reliability project, this task must produce “dependency faults, timeouts, load and recovery”; inspect incident command/timeline and rollback/known-good artifact first.
- Positive: an existing reliability project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad reliability redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `database-reliability` or `devops-deployment` rather than this one.

## Topics to author

- dependency faults
- timeouts
- load
- recovery
- incident command/timeline
- rollback/known-good artifact
- RPO/RTO/restore drills
- resilience testing/fault injection
- SLOs/error budgets
- postmortems
- Discovery: how to establish the current reliability version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which reliability sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the dependency faults, timeouts, load and recovery outcome.
- Failure handling: the most likely incorrect or unsafe outcome and how to recover.

## Likely workflow

1. **Discover.** Inspect incident command/timeline and rollback/known-good artifact; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use RPO/RTO/restore drills and resilience testing/fault injection to capture what exists before changing it.
3. **Bound.** Confirm the task is `reliability-resilience-testing`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “dependency faults, timeouts, load and recovery”; preserve SLOs/error budgets and keep unrelated refactoring out.
5. **Verify.** Use postmortems plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured incident command/timeline; unverified rollback/known-good artifact; missing rollback for RPO/RTO/restore drills; unsafe production or shared-environment change affecting resilience testing/fault injection.
- Verify SLOs/error budgets before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our reliability project, we need to dependency faults, timeouts, load and recovery; here are the current incident command/timeline and rollback/known-good artifact.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `database-reliability` or `devops-deployment`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version reliability project with RPO/RTO/restore drills; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break resilience testing/fault injection, leak SLOs/error budgets, or affect production postmortems; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual reliability anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`database-reliability`, `devops-deployment`, `observability`, `reliability`, `security`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper reliability techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://sre.google/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
