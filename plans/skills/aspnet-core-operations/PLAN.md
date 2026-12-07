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

## Distinctive scope

configuration, health, integration tests and hosting. This capability belongs to the `aspnet-core` family in the `backend` category. It is independently selectable; it does not require the whole `aspnet-core` family.



Technology anchors to verify against the installed version: minimal APIs/controllers; middleware pipeline; model binding/validation; EF Core/transactions/migrations; Identity/JWT/authorization; CORS/antiforgery; configuration/health; integration tests.

## Activation boundary

- Positive: a task whose concrete outcome is “configuration, health, integration tests and hosting”.
- Positive: an existing project that needs this capability and has a discoverable aspnet-core implementation.
- Negative: a broad aspnet-core redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `authentication` or `backend`.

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

1. **Discover.** Detect the framework, transport, validation and data layer; define the request/response contract; implement the smallest server path; cover denied and failure paths; run unit/integration checks. For this plan, verify the concrete anchors: minimal APIs/controllers; middleware pipeline; model binding/validation; EF Core/transactions/migrations.
2. **Bound.** Confirm the task is `aspnet-core-operations` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Missing input validation or authorization; unbounded queries; lost errors; non-idempotent retries; connection pool exhaustion; ungraceful shutdown.
- Specific anchors to verify before changing anything: Identity/JWT/authorization; CORS/antiforgery; configuration/health; integration tests.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “configuration, health, integration tests and hosting” in a project that uses aspnet-core; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `authentication` or `backend`; expect this skill not to activate.
- Compatibility: an older or mixed-version aspnet-core project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to aspnet-core, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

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
