---
id: oracle-cloud-operations
status: planned
kind: capability
category: infrastructure-devops
family: oracle-cloud
title: "compartments, IAM, budgets, quotas and termination verification"
updated: 2026-12-07
---

# `oracle-cloud-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

compartments, IAM, budgets, quotas and termination verification. This capability is part of the `oracle-cloud` family in the `infrastructure-devops` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: shapes/boot volumes; VCN/subnets/security lists; block/object storage; compartments/IAM; budgets/quotas; termination verification.

## Activation boundary

- Positive: in a oracle-cloud project, this task must produce “compartments, IAM, budgets, quotas and termination verification”; inspect shapes/boot volumes and VCN/subnets/security lists first.
- Positive: an existing oracle-cloud project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad oracle-cloud redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `cloud` or `networking` rather than this one.

## Topics to author

- compartments
- IAM
- budgets
- quotas
- termination verification
- shapes/boot volumes
- VCN/subnets/security lists
- block/object storage
- compartments/IAM
- budgets/quotas
- Discovery: how to establish the current oracle-cloud version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which oracle-cloud sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the compartments, IAM, budgets, quotas and termination verification outcome.
- Failure handling: the most likely incorrect or unsafe outcome and how to recover.

## Likely workflow

1. **Discover.** Inspect shapes/boot volumes and VCN/subnets/security lists; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use block/object storage and compartments/IAM to capture what exists before changing it.
3. **Bound.** Confirm the task is `oracle-cloud-operations`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “compartments, IAM, budgets, quotas and termination verification”; preserve budgets/quotas and keep unrelated refactoring out.
5. **Verify.** Use termination verification plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured shapes/boot volumes; unverified VCN/subnets/security lists; missing rollback for block/object storage; unsafe production or shared-environment change affecting compartments/IAM.
- Verify budgets/quotas before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our oracle-cloud project, we need to compartments, IAM, budgets, quotas and termination verification; here are the current shapes/boot volumes and VCN/subnets/security lists.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `cloud` or `networking`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version oracle-cloud project with block/object storage; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break compartments/IAM, leak budgets/quotas, or affect production termination verification; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual oracle-cloud anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`cloud`, `networking`, `oracle-cloud`, `security`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper oracle-cloud techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.oracle.com/en-us/iaas/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
