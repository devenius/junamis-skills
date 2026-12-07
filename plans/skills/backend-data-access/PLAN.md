---
id: backend-data-access
status: planned
kind: capability
category: backend
family: backend
title: "repositories, connection lifecycle, isolation and query boundaries"
updated: 2026-12-07
---

# `backend-data-access` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

repositories, connection lifecycle, isolation and query boundaries. This capability is part of the `backend` family in the `backend` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: layering and dependency direction; HTTP semantics/status/errors; input validation and output shaping; authn/authz boundaries; repositories and transactions; background work/idempotency; timeouts/retries/circuit breakers; config/secrets/startup validation.

## Activation boundary

- Positive: in a backend project, this task must produce “repositories, connection lifecycle, isolation and query boundaries”; inspect layering and dependency direction and HTTP semantics/status/errors first.
- Positive: an existing backend project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad backend redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `api-design` or `authentication` rather than this one.

## Topics to author

- repositories
- connection lifecycle
- isolation
- query boundaries
- layering and dependency direction
- HTTP semantics/status/errors
- input validation and output shaping
- authn/authz boundaries
- repositories and transactions
- background work/idempotency
- timeouts/retries/circuit breakers
- config/secrets/startup validation
- pooling/profiling
- unit/integration/contract tests

## Likely workflow

1. **Discover.** Inspect layering and dependency direction and HTTP semantics/status/errors; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use input validation and output shaping and authn/authz boundaries to capture what exists before changing it.
3. **Bound.** Confirm the task is `backend-data-access`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “repositories, connection lifecycle, isolation and query boundaries”; preserve repositories and transactions and keep unrelated refactoring out.
5. **Verify.** Use background work/idempotency plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured layering and dependency direction; unverified HTTP semantics/status/errors; missing rollback for input validation and output shaping; unsafe production or shared-environment change affecting authn/authz boundaries.
- Verify repositories and transactions before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our backend project, we need to repositories, connection lifecycle, isolation and query boundaries; here are the current layering and dependency direction and HTTP semantics/status/errors.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `api-design` or `authentication`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version backend project with input validation and output shaping; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break authn/authz boundaries, leak repositories and transactions, or affect production background work/idempotency; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual backend anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`api-design`, `authentication`, `backend`, `database`, `observability`, `security`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper backend techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://12factor.net/ (verify current version at authoring time)
- https://owasp.org/www-project-top-ten/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
