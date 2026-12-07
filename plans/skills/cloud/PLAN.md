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

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Select and operate cloud infrastructure. This domain is part of the `cloud` family in the `infrastructure-devops` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `cloud-architecture`, `cloud-security`, `cloud-reliability`, `cloud-cost`. The family must not require all of them.

Technology anchors to verify against the installed version: compute/storage/network/identity; private networking/encryption; zones/backups/DR; quotas/cost; least privilege; managed vs self-hosted; provider selection.

## Activation boundary

- Positive: in a cloud project, this task must produce “Select and operate cloud infrastructure”; inspect compute/storage/network/identity and private networking/encryption first.
- Positive: an existing cloud project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad cloud redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `security` or `networking` rather than this one.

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

1. **Discover.** Inspect compute/storage/network/identity and private networking/encryption; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use zones/backups/DR and quotas/cost to capture what exists before changing it.
3. **Bound.** Confirm the task is `cloud`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Select and operate cloud infrastructure”; preserve least privilege and keep unrelated refactoring out.
5. **Verify.** Use managed vs self-hosted plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured compute/storage/network/identity; unverified private networking/encryption; missing rollback for zones/backups/DR; unsafe production or shared-environment change affecting quotas/cost.
- Verify least privilege before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our cloud project, we need to Select and operate cloud infrastructure; here are the current compute/storage/network/identity and private networking/encryption.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `security` or `networking`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version cloud project with zones/backups/DR; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break quotas/cost, leak least privilege, or affect production managed vs self-hosted; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual cloud anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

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
