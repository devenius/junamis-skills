---
id: backend
status: planned
kind: domain
category: backend
family: backend
title: "Build secure and reliable server applications"
updated: 2026-12-07
---

# `backend` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

## Distinctive scope

Build secure and reliable server applications. This domain belongs to the `backend` family in the `backend` category. It is a family entry point that helps select its children and relevant cross-domain capabilities.

Children to select from: `backend-architecture`, `backend-http-api`, `backend-validation`, `backend-business-logic`, `backend-data-access`, `backend-background-work`, `backend-configuration`, `backend-resilience`, `backend-performance`, `backend-testing`. The family must not require all of them.

Technology anchors to verify against the installed version: layering and dependency direction; HTTP semantics/status/errors; input validation and output shaping; authn/authz boundaries; repositories and transactions; background work/idempotency; timeouts/retries/circuit breakers; config/secrets/startup validation.

## Activation boundary

- Positive: a task whose concrete outcome is “Build secure and reliable server applications”.
- Positive: an existing project that needs this capability and has a discoverable backend implementation.
- Negative: a broad backend redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `api-design` or `database`.

## Topics to author

- services, boundaries, dependency direction and application layering
- REST resources, status codes, pagination, errors and versioning
- input schemas, coercion, limits and safe outputs
- domain invariants, transactions and service contracts
- repositories, connection lifecycle, isolation and query boundaries
- retries, idempotency, scheduling, cancellation and dead letters
- environment schemas, secret boundaries and startup validation
- timeouts, backoff, circuit breakers and graceful shutdown
- concurrency limits, profiling, pooling and bottlenecks
- unit, integration, contract and fault-path coverage
- layering and dependency direction
- HTTP semantics/status/errors
- input validation and output shaping
- authn/authz boundaries

## Likely workflow

1. **Discover.** Detect the framework, transport, validation and data layer; define the request/response contract; implement the smallest server path; cover denied and failure paths; run unit/integration checks. For this plan, verify the concrete anchors: layering and dependency direction; HTTP semantics/status/errors; input validation and output shaping; authn/authz boundaries.
2. **Bound.** Confirm the task is `backend` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Missing input validation or authorization; unbounded queries; lost errors; non-idempotent retries; connection pool exhaustion; ungraceful shutdown.
- Specific anchors to verify before changing anything: repositories and transactions; background work/idempotency; timeouts/retries/circuit breakers; config/secrets/startup validation.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Build secure and reliable server applications” in a project that uses backend; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `api-design` or `database`; expect this skill not to activate.
- Compatibility: an older or mixed-version backend project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to backend, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`api-design`, `database`, `authentication`, `testing`, `security`, `observability`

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

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
