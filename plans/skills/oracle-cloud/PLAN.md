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

## Distinctive scope

Build and operate OCI workloads. This framework belongs to the `oracle-cloud` family in the `infrastructure-devops` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `oracle-cloud-compute`, `oracle-cloud-data`, `oracle-cloud-operations`. The family must not require all of them.

Technology anchors to verify against the installed version: shapes/boot volumes; VCN/subnets/security lists; block/object storage; compartments/IAM; budgets/quotas; termination verification.

## Activation boundary

- Positive: a task whose concrete outcome is “Build and operate OCI workloads”.
- Positive: an existing project that needs this capability and has a discoverable oracle-cloud implementation.
- Negative: a broad oracle-cloud redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `cloud` or `networking`.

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

1. **Discover.** Discover the current pipeline/environment/IaC conventions; make a reviewable configuration change; pin versions and permissions; validate locally/plan-only; stop before apply/deploy/publish. For this plan, verify the concrete anchors: shapes/boot volumes; VCN/subnets/security lists; block/object storage; compartments/IAM.
2. **Bound.** Confirm the task is `oracle-cloud` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Unpinned images/actions; excessive permissions; secrets in config; apply before plan review; missing rollback; environment drift.
- Specific anchors to verify before changing anything: budgets/quotas; termination verification.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Build and operate OCI workloads” in a project that uses oracle-cloud; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `cloud` or `networking`; expect this skill not to activate.
- Compatibility: an older or mixed-version oracle-cloud project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to oracle-cloud, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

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
