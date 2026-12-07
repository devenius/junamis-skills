---
id: terraform
status: planned
kind: framework
category: infrastructure-devops
family: terraform
title: "Manage declarative infrastructure with Terraform or OpenTofu"
updated: 2026-12-07
---

# `terraform` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Manage declarative infrastructure with Terraform or OpenTofu. This framework belongs to the `terraform` family in the `infrastructure-devops` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `terraform-modules`, `terraform-state`, `terraform-changes`. The family must not require all of them.

Technology anchors to verify against the installed version: providers/versions; modules/variables/outputs; remote state/locking; plan/apply/import; state drift/moved blocks; sensitive values; OpenTofu compatibility.

## Activation boundary

- Positive: a task whose concrete outcome is “Manage declarative infrastructure with Terraform or OpenTofu”.
- Positive: an existing project that needs this capability and has a discoverable terraform implementation.
- Negative: a broad terraform redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `cloud` or `security`.

## Topics to author

- variables, outputs, provider constraints and composition
- remote state, locking, sensitive data and drift
- plans, approvals, imports, migration and rollback limits
- providers/versions
- modules/variables/outputs
- remote state/locking
- plan/apply/import
- state drift/moved blocks
- sensitive values
- OpenTofu compatibility
- plans/imports
- provider constraints
- drift
- rollback limits

## Likely workflow

1. **Discover.** Discover the current pipeline/environment/IaC conventions; make a reviewable configuration change; pin versions and permissions; validate locally/plan-only; stop before apply/deploy/publish. For this plan, verify the concrete anchors: providers/versions; modules/variables/outputs; remote state/locking; plan/apply/import.
2. **Bound.** Confirm the task is `terraform` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Unpinned images/actions; excessive permissions; secrets in config; apply before plan review; missing rollback; environment drift.
- Specific anchors to verify before changing anything: state drift/moved blocks; sensitive values; OpenTofu compatibility.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Manage declarative infrastructure with Terraform or OpenTofu” in a project that uses terraform; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `cloud` or `security`; expect this skill not to activate.
- Compatibility: an older or mixed-version terraform project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to terraform, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`cloud`, `security`, `devops`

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

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
