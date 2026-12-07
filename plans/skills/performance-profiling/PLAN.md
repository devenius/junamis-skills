---
id: performance-profiling
status: planned
kind: capability
category: testing-quality
family: performance
title: "CPU, memory, allocation and traces"
updated: 2026-12-07
---

# `performance-profiling` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

CPU, memory, allocation and traces. This capability is part of the `performance` family in the `testing-quality` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: budgets/Web Vitals; CPU/heap/allocation profiling; benchmarks/regression gates; capacity/saturation/queueing; cost tradeoffs; measurement method.

## Activation boundary

- Positive: in a performance project, this task must produce “CPU, memory, allocation and traces”; inspect CPU profile/flame graph and heap snapshot/allocations first.
- Positive: an existing performance project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad performance redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `database-performance` or `frontend-performance` rather than this one.

## Topics to author

- CPU
- memory
- allocation
- traces
- CPU profile/flame graph
- heap snapshot/allocations
- event-loop lag
- Lighthouse
- trace
- regression benchmark
- Discovery: how to establish the current performance version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which performance sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the CPU, memory, allocation and traces outcome.
- Failure handling: the most likely incorrect or unsafe outcome and how to recover.

## Likely workflow

1. **Discover.** Inspect CPU profile/flame graph and heap snapshot/allocations; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use event-loop lag and Lighthouse to capture what exists before changing it.
3. **Bound.** Confirm the task is `performance-profiling`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “CPU, memory, allocation and traces”; preserve trace and keep unrelated refactoring out.
5. **Verify.** Use regression benchmark plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured CPU profile/flame graph; unverified heap snapshot/allocations; missing rollback for event-loop lag; unsafe production or shared-environment change affecting Lighthouse.
- Verify trace before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our performance project, we need to CPU, memory, allocation and traces; here are the current CPU profile/flame graph and heap snapshot/allocations.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `database-performance` or `frontend-performance`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version performance project with event-loop lag; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break Lighthouse, leak trace, or affect production regression benchmark; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual performance anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`database-performance`, `frontend-performance`, `observability`, `performance`, `testing-load`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper performance techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://web.dev/vitals/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
