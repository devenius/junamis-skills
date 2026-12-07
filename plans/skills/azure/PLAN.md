---
id: azure
status: planned
kind: framework
category: infrastructure-devops
family: azure
title: "Build and operate Azure workloads"
updated: 2026-12-07
---

# `azure` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build and operate Azure workloads. This framework is part of the `azure` family in the `infrastructure-devops` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `azure-compute`, `azure-data`, `azure-operations`. The family must not require all of them.

Technology anchors to verify against the installed version: VM/App Service/Container Apps/Functions; VNet/private endpoints; PostgreSQL/Blob/Redis; Entra ID/Managed Identity; Key Vault/Monitor; cost; deployment.

## Activation boundary

- Positive: in a azure project, this task must produce “Build and operate Azure workloads”; inspect VM/App Service/Container Apps/Functions and VNet/private endpoints first.
- Positive: an existing azure project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad azure redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `cloud` or `networking` rather than this one.

## Topics to author

- VM, App Service, Container Apps and Functions
- PostgreSQL, Blob, cache and identity
- networks, Key Vault, monitoring and cost
- VM/App Service/Container Apps/Functions
- VNet/private endpoints
- PostgreSQL/Blob/Redis
- Entra ID/Managed Identity
- Key Vault/Monitor
- cost
- deployment
- VM/App Service/Container Apps
- networking/identity
- PostgreSQL/Blob/cache
- Key Vault/monitoring

## Likely workflow

1. **Discover.** Inspect VM/App Service/Container Apps/Functions and VNet/private endpoints; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use PostgreSQL/Blob/Redis and Entra ID/Managed Identity to capture what exists before changing it.
3. **Bound.** Confirm the task is `azure`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build and operate Azure workloads”; preserve Key Vault/Monitor and keep unrelated refactoring out.
5. **Verify.** Use cost plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured VM/App Service/Container Apps/Functions; unverified VNet/private endpoints; missing rollback for PostgreSQL/Blob/Redis; unsafe production or shared-environment change affecting Entra ID/Managed Identity.
- Verify Key Vault/Monitor before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our azure project, we need to Build and operate Azure workloads; here are the current VM/App Service/Container Apps/Functions and VNet/private endpoints.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `cloud` or `networking`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version azure project with PostgreSQL/Blob/Redis; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break Entra ID/Managed Identity, leak Key Vault/Monitor, or affect production cost; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual azure anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`cloud`, `networking`, `security`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper azure techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://learn.microsoft.com/azure/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
