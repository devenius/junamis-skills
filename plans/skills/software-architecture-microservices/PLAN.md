---
id: software-architecture-microservices
status: planned
kind: capability
category: foundation
family: software-architecture
title: "contracts, independent deployment, failure isolation and distributed tradeoffs"
updated: 2026-12-07
---

# `software-architecture-microservices` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

contracts, independent deployment, failure isolation and distributed tradeoffs. This capability is part of the `software-architecture` family in the `foundation` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: quality attributes and scenarios; bounded contexts and dependency direction; C4/context and container diagrams; ADR alternatives and consequences; modular monolith seams; failure isolation and deployment units; fitness functions and architecture tests.

## Activation boundary

- Positive: in a software-architecture project, this task must produce “contracts, independent deployment, failure isolation and distributed tradeoffs”; inspect quality attributes and scenarios and bounded contexts and dependency direction first.
- Positive: an existing software-architecture project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad software-architecture redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `project-discovery` or `security` rather than this one.

## Topics to author

- contracts
- independent deployment
- failure isolation
- distributed tradeoffs
- quality attributes and scenarios
- bounded contexts and dependency direction
- C4/context and container diagrams
- ADR alternatives and consequences
- modular monolith seams
- failure isolation and deployment units
- fitness functions and architecture tests
- Discovery: how to establish the current software-architecture version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which software-architecture sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the contracts, independent deployment, failure isolation and distributed tradeoffs outcome.

## Likely workflow

1. **Discover.** Inspect quality attributes and scenarios and bounded contexts and dependency direction; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use C4/context and container diagrams and ADR alternatives and consequences to capture what exists before changing it.
3. **Bound.** Confirm the task is `software-architecture-microservices`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “contracts, independent deployment, failure isolation and distributed tradeoffs”; preserve modular monolith seams and keep unrelated refactoring out.
5. **Verify.** Use failure isolation and deployment units plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured quality attributes and scenarios; unverified bounded contexts and dependency direction; missing rollback for C4/context and container diagrams; unsafe production or shared-environment change affecting ADR alternatives and consequences.
- Verify modular monolith seams before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our software-architecture project, we need to contracts, independent deployment, failure isolation and distributed tradeoffs; here are the current quality attributes and scenarios and bounded contexts and dependency direction.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `project-discovery` or `security`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version software-architecture project with C4/context and container diagrams; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break ADR alternatives and consequences, leak modular monolith seams, or affect production failure isolation and deployment units; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual software-architecture anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`project-discovery`, `security`, `software-architecture`, `software-engineering`, `technical-documentation`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper software-architecture techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- Official software-architecture project documentation; discover the canonical URL from the project repository before authoring. Do not invent a URL.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
