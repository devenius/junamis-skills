---
name: api-design-rest
description: "Use when designing or reviewing a REST API contract: modelling resources and operations, choosing HTTP methods and status codes, writing an RFC 9457 problem-details error contract, designing cursor or offset pagination and filtering, authoring OpenAPI, or checking that the implementation still matches the published contract. Covers HTTP semantics, collection design, contract compatibility and conformance evidence; it does not implement the server."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: api-design
  category: product-integrations
  kind: capability
---

# REST API design

## Purpose and activation

Design the HTTP contract a consumer can integrate against without reading the server. The deliverable is a reviewed resource and operation model, a status and error contract, collection rules, an OpenAPI description that matches the implementation, and the checks that keep them aligned.

Activate when:

- a new resource or endpoint needs a shape before implementation;
- an existing REST surface returns inconsistent statuses, envelopes or error bodies;
- lists need pagination, filtering or stable ordering and no rule exists;
- an OpenAPI document is generated from code but nobody trusts it;
- a partner or public consumer needs a stable contract and examples;
- a review must decide whether a failure is a contract defect or a handler bug;
- a controller exposes database rows or RPC verbs through HTTP.

The task belongs here when the question is **what the HTTP contract is**. It does not belong here when the question is how a framework emits it.

## When not to use

- **Handler, middleware and transport mechanics.** Use `backend-http-api`; this skill defines statuses, headers and bodies, not their framework implementation.
- **Validation technique and output shaping.** Use `backend-validation` for schema strictness, coercion, unknown fields and leakage.
- **Cross-style selection.** Use `api-design` when REST competes with GraphQL, gRPC or webhooks for the interaction.
- **Compatibility policy, deprecation and retirement.** Use `api-design-versioning`; this skill supplies the contract and its diffs.
- **GraphQL, gRPC or webhook contracts.** Use the matching `api-design-*` child.
- **Authorization policy or identity protocol.** Use `security` and the authentication skills; this skill records where authorization applies.
- **Business invariants, transactions and domain errors.** Use `backend-business-logic` and `database-transactions` (planned); this skill maps their outcomes to HTTP.
- **A live incident.** Stabilize first with `reliability`; resume contract work after recovery.

## Project discovery

Record the evidence that changes the contract. Do not assume a REST convention from a tutorial.

| Area | Evidence to collect |
|---|---|
| Consumers | Browser, mobile, partner, internal service, CLI. Note which clients cannot change and which parse errors strictly. |
| Existing surface | Paths, methods, statuses, envelopes, error format, pagination, auth, version prefix, SDKs. |
| Domain model | Entities, identities, ownership, lifecycle states, relationships, invariants, soft deletes. |
| Contract source | OpenAPI version and location, authored or generated, lint rules, codegen, published docs, examples. |
| Implementation | Framework and version, routing, serializers, ORM, error middleware, gateway or proxy behavior. |
| Collections | Expected cardinality, growth rate, sort needs, filter fields, page-size expectations, export path. |
| Concurrency | `ETag`/`If-Match` use, version columns, conflicting writes, idempotency keys. |
| Security | Auth scheme, tenant source, object/field permissions, rate limits, data classification. |
| Compatibility | Versions in the wild, consumer counts, published promise, deprecation history. |
| Acceptance | The status/body matrix, consumer scenario and schema-drift check that prove completion. |

If the consumer set, the contract source of truth or the OpenAPI version cannot be established where the advice depends on it, stop and report the missing evidence. A 3.0 document and a 3.2 document do not accept the same schema idioms.

## Workflow

1. **State the consumer outcome.** Which caller must complete which task, with which failure behavior.
2. **Model resources.** Name the nouns and their identities. A resource is a thing whose state can be addressed, not a function. Use a command subresource for a non-CRUD transition (`POST /orders/{id}/cancel`).
3. **Map operations.** Assign methods by safety and idempotency. Decide `PUT` versus `PATCH` versus `POST`, collection versus item, and which operations are conditional.
4. **Define representations.** Field names, types, nullability, enums, money, time, identifiers and whether a wrapper envelope exists. Exclude internal fields.
5. **Write the status and error matrix.** For each operation: success, validation, unauthenticated, forbidden or hidden, not found, conflict, precondition, rate limit and dependency failure.
6. **Design collections.** Choose cursor or offset, define sort with a unique tie-breaker, page-size bounds, filter grammar, unknown-parameter behavior and count semantics.
7. **Author OpenAPI.** Make the document the reviewed contract: operations, parameters, request/response schemas, examples, security schemes, problem responses and deprecation markers.
8. **Check implementation compatibility.** Diff the document against the running service or generated types; fail CI on drift. Name the version gate.
9. **Verify and report.** Run the schema lint, the status matrix and one consumer scenario, including a negative path.

### Method decision table

| Intent | Method and shape | Notes |
|---|---|---|
| Read a collection or item | `GET` | Safe; cacheable only with an explicit policy; no request body semantics |
| Create with server-assigned identity | `POST /collection` | Return `201` and `Location`; add idempotency for retries |
| Full replacement | `PUT /item/{id}` | Idempotent; decide whether omitted fields are cleared |
| Partial update | `PATCH /item/{id}` | Define the patch media type and merge semantics; not automatically idempotent |
| Remove | `DELETE /item/{id}` | Decide `204` versus `404` on repeat and document it |
| Non-CRUD transition | `POST /item/{id}/action` | Keeps the verb out of the resource path and the transition auditable |
| Long-running work | `POST` job resource, then `GET` status | Return `202` and a status URL; define cancellation |
| Bulk read or export | `GET` with cursor or signed URL | Bound the synchronous response; stream or hand off |

### Status decision table

| Status | Contract meaning | Avoid |
|---|---|---|
| `200` | Read or update with a body | Using it for creation |
| `201` | Resource created, with `Location` | A job that has not produced a resource |
| `202` | Accepted for asynchronous processing | Pretending the work is complete |
| `204` | Success with no body | A response that needs a body |
| `400` | Malformed syntax or unparseable body | Schema or field validation failure |
| `401` | No valid credentials | A logged-in user lacking permission |
| `403` | Authenticated but denied, when existence is not secret | Unauthenticated requests |
| `404` | Absent, or intentionally hidden | A server bug |
| `409` | State or uniqueness conflict | Generic failure |
| `412` / `428` | Failed precondition / precondition required | Using conflict for a lost update |
| `422` | Semantically invalid but syntactically valid | Malformed or unparseable syntax (use `400`) |
| `429` | Rate limited, with `Retry-After` | Permanent quota denial with no path |
| `500` / `502` / `503` | Unexpected failure / bad upstream / unavailable | Validation or authorization |

Use `400` only for malformed or unparseable syntax and `422` for schema or field validation, then apply that convention everywhere. Pick one not-found-versus-forbidden convention and apply it everywhere.

### Pagination decision table

| Choice | Use when | Required details |
|---|---|---|
| Cursor | Large, changing or chronological collections | Opaque cursor, sort key plus tie-breaker, expiry, invalid-cursor error |
| Offset/limit | Small stable sets and page-number UI | Maximum offset, stable sort, count semantics |
| Keyset | Exports and feeds | Allowed sort fields, direction, boundary behavior |
| No pagination | A hard-bounded collection | A documented maximum and a rejection beyond it |

## Correctness, security, performance and operability

- **HTTP semantics are the contract.** `GET` and `HEAD` do not mutate; unsafe methods can invalidate caches; `Location`, `ETag`, `If-Match`, `Vary`, `Allow` and `Retry-After` are meaningful only when set deliberately.
- **Problem details, not ad hoc errors.** Use `application/problem+json` with a stable absolute `type` URI, matching `status`, stable `title`, safe `detail` and additive extensions. Consumers branch on `type` or a code, never on prose.
- **No internal leakage.** A response must not expose stack traces, SQL, constraint names, storage keys, internal hosts or another tenant's data. Validation errors must not echo secrets.
- **Authorization is per object and field.** A path ID is not permission. Filter by tenant or owner in the read, decide whether forbidden is `403` or `404`, and test the serialized payload per role.
- **Bounded collections and payloads.** Define maximum page size, filter count, body size and export size. Unbounded reads are contract defects.
- **Concurrency is explicit.** Use `ETag`/`If-Match` or a version field where lost updates matter; return `412` on mismatch and `428` when a precondition is required.
- **Cacheability is a decision.** Authenticated or per-user responses are `private`/`no-store`; `public` can let a CDN bypass authorization. Do not mark a response cacheable by accident.
- **OpenAPI drift is a bug.** Generated documents that are never compared to the service become fiction. Use one source of truth and a CI diff.
- **Version-dependent advice.** OpenAPI 3.0, 3.1 and 3.2 differ in JSON Schema dialect and `nullable` handling; name the installed version before prescribing schema keywords.
- **Operability belongs in the contract.** Correlation IDs, rate-limit hints and deprecation headers let clients behave; undocumented limits become incidents.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| RPC verbs in paths | `/getOrder`, `/createOrder` instead of resources | Model the noun; move the verb to the method or a command subresource |
| Wrong method semantics | `GET` mutates; `POST` used for a full replacement | Re-map by safety and idempotency; keep backward compatibility or version |
| Status soup | `200` with `{error}`, `500` for validation | Adopt one status matrix and one problem type per condition |
| Error leakage | Stack trace, SQL or constraint name in the body | Log detail server-side; return stable type and safe message |
| Pagination drift | Duplicates or gaps while paging | Keyset cursor with a unique tie-breaker; test during writes |
| Unbounded list | Huge page or slow deep offset | Enforce maximum and cap offset; move exports to a job |
| Missing authorization | Caller changes an ID and reads another tenant | Filter by owner/tenant; add negative request tests |
| OpenAPI fiction | Document and service disagree | Generate, validate or diff in CI; one owner for the contract |
| Breaking "minor" change | Removed field or narrowed enum | Classify against the versioning policy before merge |
| Example rot | Docs show fields the API never returns | Generate examples from schema fixtures; validate them |
| Overloaded envelope | Every endpoint invents its own wrapper | Choose one representation rule and migrate deliberately |

The diagnostic catalogue with evidence and recovery lives in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's checks and distinguish **passed**, **failed** and **not run**:

- **Schema lint:** the OpenAPI document parses, passes the repository linter and has no unresolved `$ref`.
- **Status matrix:** every operation is exercised for success, `400`, `401`, `403`, `404`, `409`, `412`/`428`, `429` and `5xx` where applicable; assert the problem `type`, not only the status.
- **Method behavior:** `GET`/`HEAD` do not mutate; `Allow` and `405` are correct; `Location` points at the created resource.
- **Collections:** first page, last page, empty page, invalid cursor, over-limit and filter rejection behave as documented.
- **Authorization:** a wrong-owner and wrong-role caller are denied on read and write, and the serialized payload omits restricted fields.
- **Concurrency:** a stale `If-Match` returns `412`; a missing required precondition returns `428` where the contract requires one.
- **Drift:** the CI diff between schema and implementation is clean, or the documented generation step is reproducible.

Complete when the resource model, method mapping, status/error contract, collection rules and OpenAPI document agree; negative and unauthorized paths pass; the installed OpenAPI dialect is recorded; and residual risk is listed. A schema that validates but has no consumer-level exercise is not complete.

## Related first-party skills

Load only what the task needs.

| Skill | Load when | Boundary |
|---|---|---|
| `api-design` | REST competes with GraphQL, gRPC or webhooks | Style selection and cross-cutting rules |
| `api-design-versioning` | A change, deprecation or version mechanism is involved | Compatibility policy and rollout |
| `backend-http-api` | Handler, headers, content negotiation, CORS, compression or streaming mechanics | Server implementation |
| `backend-validation` | Schema strictness, coercion, unknown fields and output allowlists | Boundary validation |
| `backend-business-logic` | Invariants, transactions and domain-error mapping | Domain outcomes |
| `backend-testing` | Contract, integration and fault tests need a harness | Test implementation |
| `security` | Object/field authorization, abuse or data classification dominates | Security review |
| `database` | Filtering, sorting or pagination must map to indexes and queries | Storage design |
| `devops-deployment` | A versioned surface is rolled out or retired | Deployment and rollback |
| `testing` (planned), `observability` (planned) | Test strategy or telemetry is missing | Name the gap, do not invent |

## External recommendations

None. REST contract design follows RFC 9110, RFC 9457 and the OpenAPI Specification; no external skill is required, bundled or implied. First-party fallback: this skill, its references and `backend-http-api` for implementation.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 9111, *HTTP Caching*, June 2022. https://www.rfc-editor.org/rfc/rfc9111.html — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-07.
- RFC 6585, *Additional HTTP Status Codes*, April 2012. https://www.rfc-editor.org/rfc/rfc6585.html — accessed 2026-12-07.
- RFC 8288, *Web Linking*, October 2017. https://www.rfc-editor.org/rfc/rfc8288.html — accessed 2026-12-07.
- RFC 9745, *The Deprecation HTTP Response Header Field*, March 2025. https://www.rfc-editor.org/rfc/rfc9745.html — accessed 2026-12-07.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026. https://spec.openapis.org/oas/latest.html — accessed 2026-12-07.
- JSON Schema Organization, *JSON Schema Draft 2020-12*, 16 June 2022. https://json-schema.org/draft/2020-12 — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023*. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Modelling resources, mapping methods, writing representations and designing collections |
| [HTTP contract](references/http-contract.md) | Choosing statuses, writing problem details, headers, conditional requests and idempotency |
| [OpenAPI and compatibility](references/openapi-and-compatibility.md) | Authoring or reviewing OpenAPI, keeping it aligned with the service, and checking change compatibility |
| [Failure modes](references/failure-modes.md) | A REST symptom needs a cause, evidence and a recovery path |
| [Sources](references/sources.md) | Confirming the exact RFC, OpenAPI or JSON Schema version and date behind a claim |
