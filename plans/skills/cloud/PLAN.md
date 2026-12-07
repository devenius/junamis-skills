---
id: cloud
status: planned
kind: domain
category: infrastructure-devops
family: cloud
title: "Select and operate cloud infrastructure"
updated: 2026-12-07
---

# `cloud` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Select and operate cloud infrastructure. This domain belongs to the `cloud` family in the `infrastructure-devops` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `cloud-architecture`, `cloud-security`, `cloud-reliability`, `cloud-cost`. The family must not require all of them.

Technology anchors to verify against the installed version: compute/storage/network/identity; private networking/encryption; zones/backups/DR; quotas/cost; least privilege; managed vs self-hosted; provider selection.

## Activation boundary

- Positive: a task whose concrete outcome is “Select and operate cloud infrastructure”.
- Positive: an existing project that needs this capability and has a discoverable cloud implementation.
- Negative: a broad cloud redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `security` or `networking`.

## Topics to author

- compute, storage, database, network and identity selection
- IAM, private networks, encryption and secret rotation
- zones, backups, scaling and disaster recovery
- billing units, quotas, alerts, forecasts and egress
- compute/storage/network/identity
- private networking/encryption
- zones/backups/DR
- quotas/cost
- least privilege
- managed vs self-hosted
- provider selection
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.
- What this family deliberately does not duplicate from its children.

## Likely workflow

1. **Discover.** Discover the current pipeline/environment/IaC conventions; make a reviewable configuration change; pin versions and permissions; validate locally/plan-only; stop before apply/deploy/publish. For this plan, verify the concrete anchors: compute/storage/network/identity; private networking/encryption; zones/backups/DR; quotas/cost.
2. **Bound.** Confirm the task is `cloud` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Unpinned images/actions; excessive permissions; secrets in config; apply before plan review; missing rollback; environment drift.
- Specific anchors to verify before changing anything: least privilege; managed vs self-hosted; provider selection.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Select and operate cloud infrastructure” in a project that uses cloud; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `security` or `networking`; expect this skill not to activate.
- Compatibility: an older or mixed-version cloud project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to cloud, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`security`, `networking`, `devops`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper cloud techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://aws.amazon.com/architecture/well-architected/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
