---
id: aspnet-core-operations
status: planned
kind: capability
category: backend
family: aspnet-core
title: "configuration, health, integration tests and hosting"
updated: 2026-12-07
---

# `aspnet-core-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

configuration, health, integration tests and hosting. This capability is part of the `aspnet-core` family in the `backend` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: minimal APIs/controllers; middleware pipeline; model binding/validation; EF Core/transactions/migrations; Identity/JWT/authorization; CORS/antiforgery; configuration/health; integration tests.

## Activation boundary

- Positive: in a aspnet-core project, this task must produce “configuration, health, integration tests and hosting”; inspect minimal APIs/controllers and middleware pipeline first.
- Positive: an existing aspnet-core project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad aspnet-core redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `authentication` or `backend` rather than this one.

## Topics to author

- configuration
- health
- integration tests
- hosting
- minimal APIs/controllers
- middleware pipeline
- model binding/validation
- EF Core/transactions/migrations
- Identity/JWT/authorization
- CORS/antiforgery
- configuration/health
- Discovery: how to establish the current aspnet-core version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which aspnet-core sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the configuration, health, integration tests and hosting outcome.

## Likely workflow

1. **Discover.** Inspect minimal APIs/controllers and middleware pipeline; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use model binding/validation and EF Core/transactions/migrations to capture what exists before changing it.
3. **Bound.** Confirm the task is `aspnet-core-operations`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “configuration, health, integration tests and hosting”; preserve Identity/JWT/authorization and keep unrelated refactoring out.
5. **Verify.** Use CORS/antiforgery plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured minimal APIs/controllers; unverified middleware pipeline; missing rollback for model binding/validation; unsafe production or shared-environment change affecting EF Core/transactions/migrations.
- Verify Identity/JWT/authorization before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our aspnet-core project, we need to configuration, health, integration tests and hosting; here are the current minimal APIs/controllers and middleware pipeline.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `authentication` or `backend`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version aspnet-core project with model binding/validation; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break EF Core/transactions/migrations, leak Identity/JWT/authorization, or affect production CORS/antiforgery; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual aspnet-core anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`aspnet-core`, `authentication`, `backend`, `csharp`, `database`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper aspnet-core techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://learn.microsoft.com/aspnet/core/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
