---
id: gcp-data
status: planned
kind: capability
category: infrastructure-devops
family: gcp
title: "Cloud SQL, object storage, Pub/Sub and identity"
updated: 2026-12-07
---

# `gcp-data` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Cloud SQL, object storage, Pub/Sub and identity. This capability is part of the `gcp` family in the `infrastructure-devops` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: Compute/Cloud Run/GKE; VPC/firewall/IAM; Cloud SQL/GCS/PubSub; Monitoring/budgets; security; deployment.

## Activation boundary

- Positive: in a gcp project, this task must produce “Cloud SQL, object storage, Pub/Sub and identity”; inspect Compute/Cloud Run/GKE and VPC/firewall/IAM first.
- Positive: an existing gcp project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad gcp redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `cloud` or `networking` rather than this one.

## Topics to author

- Cloud SQL
- object storage
- Pub/Sub
- identity
- Compute/Cloud Run/GKE
- VPC/firewall/IAM
- Cloud SQL/GCS/PubSub
- Monitoring/budgets
- security
- deployment
- Discovery: how to establish the current gcp version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which gcp sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the Cloud SQL, object storage, Pub/Sub and identity outcome.
- Failure handling: the most likely incorrect or unsafe outcome and how to recover.

## Likely workflow

1. **Discover.** Inspect Compute/Cloud Run/GKE and VPC/firewall/IAM; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use Cloud SQL/GCS/PubSub and Monitoring/budgets to capture what exists before changing it.
3. **Bound.** Confirm the task is `gcp-data`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Cloud SQL, object storage, Pub/Sub and identity”; preserve security and keep unrelated refactoring out.
5. **Verify.** Use deployment plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured Compute/Cloud Run/GKE; unverified VPC/firewall/IAM; missing rollback for Cloud SQL/GCS/PubSub; unsafe production or shared-environment change affecting Monitoring/budgets.
- Verify security before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our gcp project, we need to Cloud SQL, object storage, Pub/Sub and identity; here are the current Compute/Cloud Run/GKE and VPC/firewall/IAM.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `cloud` or `networking`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version gcp project with Cloud SQL/GCS/PubSub; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break Monitoring/budgets, leak security, or affect production deployment; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual gcp anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`cloud`, `gcp`, `networking`, `security`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper gcp techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://cloud.google.com/docs (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
