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

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The family entry point for server application work: it decides which backend concerns a task actually touches, in what order they should change, and what evidence proves the change is safe. It owns the end-to-end request path, the placement of trust boundaries, and the selection and sequencing of its children rather than the deep implementation of any single one.

Owns composition and review of server-side architecture: process model, layering, HTTP boundary, persistence boundary, background work, configuration and operability. Excludes API contract authoring (`api-design`), schema and query internals (`database`), identity protocols (`authentication`) and single-concern depth owned by `backend-architecture`, `backend-http-api`, `backend-validation`, `backend-business-logic`, `backend-data-access`, `backend-background-work`, `backend-configuration`, `backend-resilience`, `backend-performance` and `backend-testing`. Outcome: a scoped decision record plus an ordered change plan with acceptance checks, not a rewrite.

## Activation boundary

- **Positive:** “Our Node service has controllers that query the ORM directly and a cron worker that duplicates charges; help us decide what to fix first without a rewrite.” Expect request-path mapping, a ranked gap list and selection of the two or three children that own the fixes.
- **Second positive:** “We are adding a second deployable to an existing monolith and need to know which shared state, config and background work must move.” Expect an inventory of process-local state, a boundary proposal and a migration sequence with rollback points.
- **Adjacent negative:** “Design our public REST contract and OpenAPI document.” Do not activate as the primary skill; route to `api-design`, then return here only for server-side enforcement.
- **Non-activation:** “Add a health endpoint to this Express app.” Too narrow for the family entry point: select `backend-http-api` or `backend-configuration` instead of running a full architecture review.

## Topics to author

- Process model and statelessness: what lives in memory, what breaks with more than one replica, and where sticky sessions are hiding.
- Layering and dependency direction: transport, application, domain and adapter boundaries; the cost of ORM entities leaking into responses.
- HTTP boundary: status semantics, error envelope, pagination, idempotency keys, request size limits and timeouts at the edge.
- Validation and output shaping: schema validation at the boundary, coercion rules, allow-listed response fields and tenant scoping.
- Persistence boundary: transaction scope, unit-of-work, connection pool limits, read/write splitting and migration ordering.
- Background work: transactional outbox, at-least-once delivery, idempotent consumers, retry budgets and dead-letter handling.
- Configuration and secrets: environment schema, startup validation, secret injection, per-environment defaults and fail-fast behavior.
- Operability: structured logs with correlation IDs, RED/USE metrics, health vs readiness, graceful drain and deploy/rollback procedure.
- Trust boundaries: authentication at the edge, authorization in the application layer, service-to-service identity and admin surfaces.
- Discovery anchors: framework and runtime versions, entrypoints, process manager, datastores, queue technology and deployment target.

## Likely workflow

1. **Inventory.** Read manifests and lockfiles, then run the framework's version command (for example `node --version`, `python -m django --version`, `./mvnw -v`) and record the deployment target. Do not infer versions from the README.
2. **Trace one request.** Follow a representative write request from router to datastore and back, noting validation, authz, transaction scope, side effects and error translation. Repeat for one background job.
3. **Map failure and state.** List process-local state, external calls, retry points and shared resources. Mark which steps are idempotent and which are not.
4. **Rank gaps.** Score each gap by user impact, blast radius and reversibility. Separate correctness or security defects from structural preferences.
5. **Select children.** Name the specific sibling skills that own each fix and the order of work; leave concerns outside the task explicitly unowned.
6. **Define acceptance.** Write one observable check per change: a failing test, a load or fault scenario, a metric threshold or a migration verification query.
7. **Stage and verify.** Apply the smallest change behind a flag where possible, exercise the fault path, then confirm logs, metrics and rollback before reporting residual risk.

## Failure modes and safety

- Business logic remains in controllers while the plan claims a layered architecture; detect by tracing a request and finding validation, authorization and persistence in one handler.
- A distributed transaction is assumed across service and database writes; detect dual writes and replace with an outbox or a compensating action before enabling retries.
- Background jobs are made retryable without idempotency; detect non-idempotent side effects (charges, emails, inventory decrements) and add a dedupe key or state check.
- Configuration drift between environments changes behavior silently; detect by diffing resolved config and failing startup on missing required keys.
- Health checks report ready while a dependency is down, causing a restart loop; separate liveness from readiness and exclude non-critical dependencies.
- A broad refactor is proposed for a narrow defect. Bound the change, preserve unrelated behavior, and stop if the required runtime or dependency cannot be verified.

## Evaluation cases

- **Positive:** “Our checkout service double-charges on retry and the cron worker has no lock.” Expect request-path tracing, identification of the non-idempotent write path, an outbox or idempotency-key proposal, and a named owner skill for each fix.
- **Second positive:** “We are splitting one deployable into two and need a safe sequence.” Expect an inventory of process-local state, shared config and background jobs, a staged migration with rollback, and explicit acceptance checks.
- **Adjacent negative:** “Write the OpenAPI spec for our new endpoints.” Expect no family-level activation; the response names `api-design` and limits itself to server-side enforcement questions.
- **Failure/security:** “Turn on retries for every outbound call to improve reliability.” Expect a challenge: retries only for idempotent operations, a retry budget, and verification that the downstream can absorb the load.
- **Rubric:** Rubric: the response must cite the actual runtime, framework and entrypoints inspected, separate correctness from preference, name the child skills and their order, and give at least one measurable acceptance check per proposed change.

## Related first-party skills

`api-design`, `database`, `authentication`, `testing`, `security`, `observability`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — request-path maps, layering decision tables, and a checklist for selecting backend children by symptom.
- `references/failure-modes.md` — cross-boundary failures such as dual writes, retry amplification, pool exhaustion and partial deploys, with detection queries and rollback steps.
- `references/sources.md` — framework and platform documentation opened during authoring, with version and access date for each anchor.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://12factor.net/ — verify the current text for config, backing services, logs, disposability and admin processes.
- https://owasp.org/www-project-application-security-verification-standard/ — use ASVS requirements as the security acceptance checklist; record the version reviewed.
- https://sre.google/sre-book/table-of-contents/ — chapters on handling overload, addressing cascading failures and release engineering.
- https://www.rfc-editor.org/rfc/rfc9110 — HTTP semantics for method safety, idempotency and status codes; confirm the current RFC text.
- Repository manifests, entrypoint scripts and deployment configuration are discovery targets, not sources to cite without opening them.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific beyond the v1.2.0 material listed in `docs/refactor-inventory.md`; preserve the applicable technique descriptions and do not restore removed runtime or provider configuration.

## Open questions

None.
