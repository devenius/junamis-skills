---
id: aws-compute
status: planned
kind: capability
category: infrastructure-devops
family: aws
title: "EC2, ECS, Lambda and scaling"
updated: 2026-12-07
---

# `aws-compute` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

EC2, ECS, Lambda and scaling. This capability is part of the `aws` family in the `infrastructure-devops` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: EC2/ECS/Lambda; VPC/subnets/security groups; ALB/CloudFront; RDS/ElastiCache/S3; IAM/CloudWatch; quotas/cost; backup/DR.

## Activation boundary

- Positive: in a aws project, this task must produce “EC2, ECS, Lambda and scaling”; inspect EC2/ECS/Fargate/Lambda and autoscaling first.
- Positive: an existing aws project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad aws redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `cloud` or `networking` rather than this one.

## Topics to author

- EC2
- ECS
- Lambda
- scaling
- EC2/ECS/Fargate/Lambda
- autoscaling
- ALB
- IAM roles
- VPC/security groups
- CloudWatch
- cost
- Discovery: how to establish the current aws version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which aws sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the EC2, ECS, Lambda and scaling outcome.

## Likely workflow

1. **Discover.** Inspect EC2/ECS/Fargate/Lambda and autoscaling; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use ALB and IAM roles to capture what exists before changing it.
3. **Bound.** Confirm the task is `aws-compute`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “EC2, ECS, Lambda and scaling”; preserve VPC/security groups and keep unrelated refactoring out.
5. **Verify.** Use CloudWatch plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured EC2/ECS/Fargate/Lambda; unverified autoscaling; missing rollback for ALB; unsafe production or shared-environment change affecting IAM roles.
- Verify VPC/security groups before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our aws project, we need to EC2, ECS, Lambda and scaling; here are the current EC2/ECS/Fargate/Lambda and autoscaling.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `cloud` or `networking`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version aws project with ALB; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break IAM roles, leak VPC/security groups, or affect production CloudWatch; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual aws anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`aws`, `cloud`, `networking`, `security`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper aws techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.aws.amazon.com/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
