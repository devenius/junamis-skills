---
id: oracle-cloud
status: planned
kind: framework
category: infrastructure-devops
family: oracle-cloud
title: "Build and operate OCI workloads"
updated: 2026-12-07
---

# `oracle-cloud` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build and operate OCI workloads. This framework is part of the `oracle-cloud` family in the `infrastructure-devops` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `oracle-cloud-compute`, `oracle-cloud-data`, `oracle-cloud-operations`. The family must not require all of them.

Technology anchors to verify against the installed version: shapes/boot volumes; VCN/subnets/security lists; block/object storage; compartments/IAM; budgets/quotas; termination verification.

## Activation boundary

- Positive: in a oracle-cloud project, this task must produce “Build and operate OCI workloads”; inspect shapes/boot volumes and VCN/subnets/security lists first.
- Positive: an existing oracle-cloud project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad oracle-cloud redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `cloud` or `networking` rather than this one.

## Topics to author

- shapes, boot volumes, VCNs and security lists
- block storage, object storage, backups and vaults
- compartments, IAM, budgets, quotas and termination verification
- shapes/boot volumes
- VCN/subnets/security lists
- block/object storage
- compartments/IAM
- budgets/quotas
- termination verification
- VCN/security lists
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.
- What this family deliberately does not duplicate from its children.
- How to keep the family independently useful when a child skill is unavailable.

## Likely workflow

1. **Discover.** Inspect shapes/boot volumes and VCN/subnets/security lists; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use block/object storage and compartments/IAM to capture what exists before changing it.
3. **Bound.** Confirm the task is `oracle-cloud`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build and operate OCI workloads”; preserve budgets/quotas and keep unrelated refactoring out.
5. **Verify.** Use termination verification plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured shapes/boot volumes; unverified VCN/subnets/security lists; missing rollback for block/object storage; unsafe production or shared-environment change affecting compartments/IAM.
- Verify budgets/quotas before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our oracle-cloud project, we need to Build and operate OCI workloads; here are the current shapes/boot volumes and VCN/subnets/security lists.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `cloud` or `networking`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version oracle-cloud project with block/object storage; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break compartments/IAM, leak budgets/quotas, or affect production termination verification; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual oracle-cloud anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`cloud`, `networking`, `security`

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

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
