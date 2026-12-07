---
id: terraform-state
status: planned
kind: capability
category: infrastructure-devops
family: terraform
title: "remote state, locking, sensitive data and drift"
updated: 2026-12-07
---

# `terraform-state` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

remote state, locking, sensitive data and drift. This capability is part of the `terraform` family in the `infrastructure-devops` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: providers/versions; modules/variables/outputs; remote state/locking; plan/apply/import; state drift/moved blocks; sensitive values; OpenTofu compatibility.

## Activation boundary

- Positive: in a terraform project, this task must produce “remote state, locking, sensitive data and drift”; inspect backend "s3"/azurerm/gcs and terraform init -migrate-state first.
- Positive: an existing terraform project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad terraform redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `cloud` or `devops` rather than this one.

## Topics to author

- remote state
- locking
- sensitive data
- drift
- backend "s3"/azurerm/gcs
- terraform init -migrate-state
- state locking (DynamoDB/lease)
- terraform state list/mv/rm
- -refresh=false
- sensitive=true
- terraform plan -detailed-exitcode
- drift detection
- import/moved blocks
- OpenTofu compatibility

## Likely workflow

1. **Discover.** Inspect backend "s3"/azurerm/gcs and terraform init -migrate-state; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use state locking (DynamoDB/lease) and terraform state list/mv/rm to capture what exists before changing it.
3. **Bound.** Confirm the task is `terraform-state`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “remote state, locking, sensitive data and drift”; preserve -refresh=false and keep unrelated refactoring out.
5. **Verify.** Use sensitive=true plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured backend "s3"/azurerm/gcs; unverified terraform init -migrate-state; missing rollback for state locking (DynamoDB/lease); unsafe production or shared-environment change affecting terraform state list/mv/rm.
- Verify -refresh=false before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our terraform project, we need to remote state, locking, sensitive data and drift; here are the current backend "s3"/azurerm/gcs and terraform init -migrate-state.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `cloud` or `devops`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version terraform project with state locking (DynamoDB/lease); expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break terraform state list/mv/rm, leak -refresh=false, or affect production sensitive=true; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual terraform anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`cloud`, `devops`, `security`, `terraform`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper terraform techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://developer.hashicorp.com/terraform/docs (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
