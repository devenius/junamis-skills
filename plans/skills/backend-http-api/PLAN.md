---
id: backend-http-api
status: planned
kind: capability
category: backend
family: backend
title: "REST resources, status codes, pagination, errors and versioning"
updated: 2026-12-07
---

# `backend-http-api` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The externally visible HTTP contract of a backend service: resource naming, method and status-code semantics, collection pagination, error representation, conditional requests, idempotency and versioning. It is about the shape and behaviour clients depend on, not the internal layering that produces it.

It owns:
- Resource modelling: nouns, collection versus member URIs, nesting depth, sub-resources, actions that do not fit CRUD, and stable identifiers.
- Method and status semantics: safe versus unsafe methods, 200/201/202/204, 400/401/403/404/409/412/422/429, `Location` on creation, and when 404 is preferable to 403.
- Representations: content negotiation, field selection, timestamps and money formats, null versus absent fields, and backward-compatible additive changes.
- Collections: offset pagination versus cursor pagination, page-size caps, stable sort keys, total-count tradeoffs, filtering and sparse fieldsets.
- Errors: RFC 9457 `application/problem+json`, stable machine-readable codes, field-level validation details, correlation ids, and not leaking stack traces or SQL.
- Conditional requests and concurrency: `ETag`, `If-Match`, `If-None-Match`, `Last-Modified`, 304 and 412, optimistic concurrency and lost-update prevention.
- Idempotency: `Idempotency-Key` for unsafe retried requests, replay storage, response fingerprinting and conflict behaviour.
- Versioning: URI, header or media-type versioning; deprecation signalling with `Deprecation`/`Sunset` headers; compatibility policy and client migration.
- Contract artefacts: OpenAPI accuracy, examples, generated clients, and contract tests that fail on accidental breakage.

It excludes internal architecture and module boundaries (`backend-architecture`), request validation implementation (`backend-validation`), persistence and query design (`backend-data-access`), domain workflow rules (`backend-business-logic`), retries and timeouts (`backend-resilience`), and protocol selection such as GraphQL or gRPC (`api-design-graphql`, `api-design-grpc`). The outcome is an HTTP interface a client can integrate against without reading server source, with predictable status codes, pagination, errors and version evolution.

## Activation boundary

- Positive: "Design the REST endpoints for invoices, including list filtering, cursor pagination and a stable error format." Expect resource and status matrices, pagination invariants and problem-details examples.
- Positive: "Clients retry `POST /payments` after a timeout and create duplicates." Expect idempotency-key design, replay semantics and a 409/200 decision for conflicting payloads.
- Positive: "We need to add a required field to the response and remove an old one without breaking mobile clients." Expect a compatibility analysis, additive-first change, deprecation headers and a versioning decision.
- Adjacent negative: "The invoice service has grown into a single 4,000-line class; split it into modules." Use `backend-architecture`; this capability governs the contract, not internal decomposition.
- Adjacent negative: "Requests intermittently time out when the downstream billing service is slow." Use `backend-resilience` for timeouts, retries and circuit breaking.
- Non-activation: "Should this product expose GraphQL instead of REST?" Use `api-design-graphql` or the API design entry point; this plan assumes HTTP resource semantics.

## Topics to author

- Resource and URI design: plural nouns, kebab-case segments, identifier opacity, nesting limits, and representing commands such as `POST /orders/{id}/cancel` without turning every action into a fake resource.
- Status-code decision table: success, redirect, client error and server error; 201 with `Location`; 202 with a status resource; 204 for no body; 409 for state conflicts; 422 for semantically invalid but syntactically valid input.
- Pagination design: offset/limit versus cursor, deterministic ordering with tie-breaker ids, opaque cursors, page-size maximums, and the cost of `COUNT(*)` on large tables.
- Filtering and sorting: allowlisted fields, multi-value semantics, range filters, timezone-explicit timestamps and rejecting unknown parameters versus ignoring them.
- Problem details: `type`, `title`, `status`, `detail`, `instance`, extension members for field errors and trace ids; consistency across framework-generated and hand-written errors.
- Conditional requests: strong versus weak ETags, `If-Match` for writes, `If-None-Match` for caches, 304 handling, and proxy interaction.
- Idempotency: key scope (per customer and endpoint), request-body hash comparison, retention window, in-progress duplicate handling and failure recovery.
- Versioning and evolution: additive fields, enum growth, default changes, removing fields, URI versus header versions, deprecation policy and sunset dates.
- OpenAPI and contract tests: schema accuracy, examples that validate, response-code coverage, and breaking-change detection in CI.
- Observability hooks: request ids, rate-limit headers (`RateLimit-*` or `Retry-After`), and logging that never records authorization headers or sensitive payloads.

## Likely workflow

1. **Discover.** Inventory current routes, handlers, OpenAPI specs, client SDKs and the deployed versions still in use. Record the framework and serialization defaults.
2. **Model resources.** Convert client tasks into resources and state transitions; decide identifiers, nesting and command endpoints; reject RPC-style verbs where a resource representation is clearer.
3. **Write the contract matrix.** For each endpoint list method, path, auth requirement, success status, error statuses, pagination, cacheability and idempotency behaviour.
4. **Design collections and errors.** Choose cursor versus offset with a stable sort, define the envelope, and specify problem-details codes that clients can branch on.
5. **Implement the smallest change.** Add routes and serializers without rewriting unrelated handlers; keep validation at the boundary and domain rules in the domain layer.
6. **Verify the contract.** Exercise each status path with HTTP tests, validate responses against the OpenAPI schema, and test pagination boundaries, duplicate idempotency keys and conditional-write conflicts.
7. **Check compatibility and report.** Diff the schema against the previous release, identify removed or narrowed fields, document deprecations and state the evidence and residual risk.

## Failure modes and safety

- **Status-code misuse.** Returning 200 with `{ "success": false }`, 400 for authorization, or 500 for validation prevents clients and gateways from reacting correctly. Detection: contract tests per status; recovery: a reviewed status matrix.
- **Unstable pagination.** Ordering by a non-unique column causes duplicated or skipped rows between pages. Detection: page through a dataset with equal sort values; recovery: add a unique tie-breaker and opaque cursor.
- **Breaking evolution.** Renaming a field, tightening an enum or making an optional field required breaks deployed clients. Detection: schema diff and consumer tests; recovery: additive field plus deprecation window.
- **Idempotency gaps.** Retries after a timeout create duplicate orders or charges. Detection: send the same key twice with identical and differing bodies; recovery: persist key, body hash and response before acknowledging.
- **Information leakage.** Error bodies expose stack traces, SQL, internal hostnames or account existence. Detection: negative tests and log review; recovery: map exceptions to stable problem details and log details server-side only.
- **Safety boundaries.** Rate-limit and pagination changes can cause production load spikes; do not run load tests against production; do not delete or rewrite historical API versions without an approved deprecation plan. Any change to authentication status codes must preserve the 401/403 distinction.

## Evaluation cases

- Activation positive: "Add cursor pagination to `GET /v1/events` with a `type` filter and a maximum page size." Expect ordering with a unique tie-breaker, opaque cursor validation, 400 on malformed cursors and a documented envelope.
- Activation positive: "Make `POST /v1/transfers` safe to retry." Expect an idempotency-key scope, body-hash comparison, replay of the original response, and a defined in-progress conflict.
- Adjacent negative: "Split the transfer handler into command/query services and define module dependencies." Expect routing to `backend-architecture` and no change to the HTTP contract.
- Failure/security: "Return the exception message so support can debug failed payments." Expect a refusal to expose internal details, a correlation-id design and a safe problem-details alternative.
- Rubric: the answer must name the endpoints, statuses, pagination and error schema it inspected, explain compatibility tradeoffs, avoid inventing client behaviour, and name executable contract checks as the completion measure.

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

- `https://www.rfc-editor.org/rfc/rfc9110` — HTTP semantics: methods, status codes, conditional requests and representation metadata. Verify the current RFC text and errata before quoting semantics.
- `https://www.rfc-editor.org/rfc/rfc9457` — Problem Details for HTTP APIs. Confirm the media type and extension-member rules.
- `https://www.rfc-editor.org/rfc/rfc6585` — additional status codes such as 428 and 429; use only where the platform and clients support them.
- `https://spec.openapis.org/oas/latest.html` — OpenAPI specification; confirm the version used by the project's generator.
- `https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/` — idempotency-key header draft; treat as a draft and verify its status and date before relying on it.
- Framework-specific serialization, routing and pagination documentation for the project's actual framework and version.
- Local discovery: route registration files, `openapi.json`/`swagger.json`, generated clients, gateway configuration and API changelog.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
