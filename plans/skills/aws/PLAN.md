---
id: aws
status: planned
kind: framework
category: infrastructure-devops
family: aws
title: "Build and operate AWS workloads"
updated: 2026-12-07
---

# `aws` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build and operate AWS workloads. This framework is part of the `aws` family in the `infrastructure-devops` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `aws-compute`, `aws-networking`, `aws-data`, `aws-operations`. The family must not require all of them.

Technology anchors to verify against the installed version: EC2/ECS/Lambda; VPC/subnets/security groups; ALB/CloudFront; RDS/ElastiCache/S3; IAM/CloudWatch; quotas/cost; backup/DR.

## Activation boundary

- Positive: in a aws project, this task must produce “Build and operate AWS workloads”; inspect EC2/ECS/Lambda and VPC/subnets/security groups first.
- Positive: an existing aws project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad aws redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `cloud` or `networking` rather than this one.

## Topics to author

- EC2, ECS, Lambda and scaling
- VPC, subnets, security groups, load balancers and CloudFront
- RDS, ElastiCache, S3 and backups
- IAM, CloudWatch, quotas and cost controls
- EC2/ECS/Lambda
- VPC/subnets/security groups
- ALB/CloudFront
- RDS/ElastiCache/S3
- IAM/CloudWatch
- quotas/cost
- backup/DR
- VPC/security groups
- How to select the right child capability by task, stack, version and risk.
- Which cross-domain skills to compose and which to avoid for a narrow task.

## Likely workflow

1. **Discover.** Inspect EC2/ECS/Lambda and VPC/subnets/security groups; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use ALB/CloudFront and RDS/ElastiCache/S3 to capture what exists before changing it.
3. **Bound.** Confirm the task is `aws`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build and operate AWS workloads”; preserve IAM/CloudWatch and keep unrelated refactoring out.
5. **Verify.** Use quotas/cost plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured EC2/ECS/Lambda; unverified VPC/subnets/security groups; missing rollback for ALB/CloudFront; unsafe production or shared-environment change affecting RDS/ElastiCache/S3.
- Verify IAM/CloudWatch before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our aws project, we need to Build and operate AWS workloads; here are the current EC2/ECS/Lambda and VPC/subnets/security groups.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `cloud` or `networking`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version aws project with ALB/CloudFront; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break RDS/ElastiCache/S3, leak IAM/CloudWatch, or affect production quotas/cost; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual aws anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`cloud`, `networking`, `security`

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

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
