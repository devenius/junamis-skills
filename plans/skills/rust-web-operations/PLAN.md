---
id: rust-web-operations
status: planned
kind: capability
category: backend
family: rust-web
title: "Tokio lifecycle, observability, security and tests"
updated: 2026-12-07
---

# `rust-web-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Tokio lifecycle, observability, security and tests. This capability belongs to the `rust-web` family in the `backend` category. It is independently selectable; it does not require the whole `rust-web` family.



Technology anchors to verify against the installed version: Axum/Actix extractors; middleware/tower; error types/IntoResponse; SQLx/Diesel pools/transactions; migrations; Tokio lifecycle; observability/security; integration tests.

## Activation boundary

- Positive: a task whose concrete outcome is “Tokio lifecycle, observability, security and tests”.
- Positive: an existing project that needs this capability and has a discoverable rust-web implementation.
- Negative: a broad rust-web redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `backend` or `database`.

## Topics to author

- Tokio lifecycle
- observability
- security
- tests
- Axum/Actix extractors
- middleware/tower
- error types/IntoResponse
- SQLx/Diesel pools/transactions
- migrations
- observability/security
- integration tests
- Discovery: how to establish the current rust-web version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which rust-web sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the Tokio lifecycle, observability, security and tests outcome.

## Likely workflow

1. **Discover.** Detect the framework, transport, validation and data layer; define the request/response contract; implement the smallest server path; cover denied and failure paths; run unit/integration checks. For this plan, verify the concrete anchors: Axum/Actix extractors; middleware/tower; error types/IntoResponse; SQLx/Diesel pools/transactions.
2. **Bound.** Confirm the task is `rust-web-operations` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Missing input validation or authorization; unbounded queries; lost errors; non-idempotent retries; connection pool exhaustion; ungraceful shutdown.
- Specific anchors to verify before changing anything: migrations; Tokio lifecycle; observability/security; integration tests.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Tokio lifecycle, observability, security and tests” in a project that uses rust-web; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `backend` or `database`; expect this skill not to activate.
- Compatibility: an older or mixed-version rust-web project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to rust-web, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`backend`, `database`, `rust`, `rust-web`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper rust-web techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.rs/axum/latest/axum/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
