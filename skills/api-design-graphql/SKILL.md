---
name: api-design-graphql
description: "Use when designing or reviewing a GraphQL API contract: modelling the schema, defining resolver and error contracts, deciding object- and field-level authorization, fixing N+1 and batching behaviour, setting depth/complexity/breadth limits, choosing persisted or trusted documents, and setting an introspection policy. Covers schema and execution semantics from the GraphQL specification; it does not implement the server or own transport mechanics."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: api-design
  category: product-integrations
  kind: capability
---

# GraphQL API design

## Purpose and activation

Design the typed contract a GraphQL client can depend on: the schema, what each resolver promises, what authorization is enforced per object and field, how fan-out is bounded, how errors are shaped, and what the server exposes through introspection and persisted documents. The deliverable is a reviewed schema and an execution contract, not a running server.

Activate when:

- a new GraphQL type, field, mutation or input needs a shape before implementation;
- a client can request deeply nested or wide selections and no depth, breadth or cost limit exists;
- resolvers return database rows, transport objects or errors with internal detail;
- authorization is checked in one resolver and assumed everywhere else;
- a list resolver causes N+1 queries under real selections;
- a mobile or first-party client should send only trusted, pre-approved operations;
- a public or partner schema needs a documented introspection and error policy;
- a schema change needs a compatibility judgement before it reaches clients.

The task belongs here when the question is **what the GraphQL schema and execution contract are**. It does not belong here when the question is how a framework parses HTTP, how a database executes a query or how identity is authenticated.

## When not to use

- **Server implementation, HTTP parsing, batching runtime and transport.** Use `backend-http-api` and the project's GraphQL server documentation; this skill defines the contract and the invariants the server must enforce.
- **Choosing GraphQL over REST, gRPC or webhooks.** Use `api-design`.
- **Compatibility policy, deprecation dates and retirement.** Use `api-design-versioning`; this skill supplies the schema change and its diff.
- **REST resources, OpenAPI and problem details.** Use `api-design-rest`.
- **Protobuf, deadlines and gRPC status codes.** Use `api-design-grpc`.
- **Background jobs and at-least-once delivery.** Use `backend-background-work`; GraphQL subscriptions are not a queue.
- **Authorization policy, sessions and identity protocols.** Use `security` and authentication skills; this skill records where the check applies and what a denied result looks like.
- **Query plans, indexes and transaction isolation.** Use `database` and `backend-data-access`; a resolver is not a schema.
- **A live incident.** Stabilize and roll back with `reliability` before resuming schema work.

## Project discovery

Record evidence before recommending any schema or limit.

| Area | Evidence to collect |
|---|---|
| Spec and server | GraphQL specification edition the server targets; server library and version; support for `@oneOf`, `@defer`, subscriptions and incremental delivery. |
| Schema source | SDL authored first, code-first or generated; where the schema of truth lives; review and lint process. |
| Consumers | First-party web/mobile, partner, internal service; which clients cannot change and which send arbitrary documents. |
| Operations | Existing queries, mutations and subscriptions; hottest operations by cost; persisted-document or allowlist status. |
| Data and resolvers | Data sources behind fields, resolver conventions, context shape, loader/batch utilities, transaction boundaries. |
| Authorization | Principal shape, tenant model, object- and field-level rules, how forbidden and not-found are distinguished. |
| Limits and demand | Current depth, complexity, breadth, alias, batch and page-size limits; timeouts; rate limits; measured cost of hot operations. |
| Errors | Error classes, `extensions.code` convention, masking policy, logging and correlation IDs, partial-failure behaviour. |
| Introspection | Environment policy, GraphiQL availability, partner tooling that depends on schema discovery. |
| Compatibility | Clients in the wild, schema diff tooling, deprecation directives, rollout window. |
| Acceptance | The operation matrix, limit tests, authorization cases and schema-diff evidence that prove completion. |

If the schema source of truth, the consumer set or the authorization model is unknown, stop and report the gap. A GraphQL contract without its consumers and permission model is guesswork.

## Workflow

1. **State the consumer outcome.** Which caller must fetch or mutate what, through which operation, and what a partial or denied result should look like.
2. **Model the schema.** Use nouns with stable IDs, explicit nullability, input types for mutations, connection types for lists, and payload types for mutation results. Keep storage and transport shapes out of the public schema.
3. **Define the resolver contract.** Decide what each field returns, what it may read from context, which loaders it uses, and which errors it may raise. Resolvers return domain values or promises, never HTTP responses.
4. **Place authorization.** Record object-level, field-level and edge-level rules. Decide whether a denied read yields `null` with an error or a not-found error, and make the choice consistent.
5. **Fix the error model.** Separate request errors (parse, validation, operation selection) from execution errors (a field failed). Define `extensions.code`, `path`, masking and logging before writing handlers.
6. **Bound demand.** Set depth, breadth/alias, batch, page-size and cost budgets; apply them before execution; add query timeouts and per-client rate limits.
7. **Remove N+1 at the contract level.** Require request-scoped batching and caching for list and reference fields, with bounded batch sizes and per-tenant isolation.
8. **Choose document policy.** Use persisted or trusted documents for first-party clients; keep arbitrary documents only where a public consumer genuinely needs them, with stronger limits.
9. **Set introspection policy.** Disable or restrict introspection and GraphiQL for internal-only schemas; keep discoverability where an external contract promises it. Do not treat either as authorization.
10. **Verify and report.** Run schema lint, limit tests, both authorization outcomes, an N+1 scenario on a real selection and a schema diff. Distinguish passed, failed and not run.

### Schema decision table

| Design question | Preferred contract | Avoid |
|---|---|---|
| Object identity | Opaque global ID plus a `node(id:)` lookup when the contract needs one | Exposing primary keys or trusting an ID as permission |
| Nullability | Non-null only when the server can always produce a value; nullable for partial failure | Marking everything non-null, then failing the whole response |
| List result | Connection with cursors, `edges`, `pageInfo` and a bounded `first`/`last` | A bare unbounded list field |
| Mutation input | One `Input` object with required fields and documented defaults | A long positional argument list |
| Mutation result | Payload type with the affected object, user errors and a status field | Returning a raw object or a boolean |
| Enum | Closed where clients must handle every value; document unknown handling | Adding values silently to a closed client contract |
| Free-form data | A named scalar or typed input with validation | A universal `JSON` scalar for business fields |
| Deprecation | `@deprecated(reason:)` plus a migration path and dates | Removing a field without notice |

### Resolver and authorization table

| Concern | Contract rule |
|---|---|
| Resolver signature | `(parent, args, context, info)`; return a domain value or promise; no response objects or status codes |
| Context | Carries the authenticated principal, tenant, request-scoped loaders, correlation ID and a cancellation signal; never a global mutable singleton |
| Field authorization | Check on the field that reads the protected value, not only on the parent type or edge |
| Object authorization | Verify ownership or tenant on every ID argument and every node lookup; an ID is not permission |
| Denied result | Choose `null` plus a coded error, or a not-found error, per policy; do not reveal another tenant's existence |
| Batch loading | One loader per request and tenant; batch function receives keys and returns results in the same order; cap batch size |
| Errors | Raise a typed domain error; the server maps it to a GraphQL error with a safe message and stable `extensions.code` |

### Demand-control defaults

| Control | What to set | Evidence |
|---|---|---|
| Depth | A maximum nesting depth, with a smaller limit for nested lists | Rejection before execution on an over-depth document |
| Breadth and aliases | A maximum top-level fields and repeated aliases | Rejection of an aliased fan-out document |
| Batch | A maximum operations or queries per HTTP request | Rejection of an oversized batch |
| Page size | A maximum `first`/`last`, with a default | Rejection or clamping is documented and tested |
| Complexity | Field weights and a maximum cost per operation | Over-budget operation rejected and logged with its score |
| Timeout | An execution deadline and resolver cancellation | Long operation is cancelled and resources released |
| Rate limit | Per identity and per operation cost, not only per request | Throttling observed under a cost-heavy pattern |

## Correctness, security, performance and operability

### Correctness

- GraphQL guarantees execution only after parsing and validation; a well-formed request can still be invalid. Return request errors without a `data` entry and execution errors with `data` when execution produced a result.
- A non-null field that fails propagates null to its nearest nullable parent. Design nullability around the failure behaviour you want, not around the database.
- Mutation root fields execute serially in document order; query fields may resolve in parallel. Do not rely on sibling-query ordering.
- Field aliases and fragments can repeat work. Deduplicate by field identity and loader key, not by response key.
- Fragment cycles, duplicate operation names and unused variables are validation failures; do not reimplement validation in resolvers.
- Version-dependent: `@oneOf`, `@defer`/incremental delivery and the September 2026 edition additions may not exist in the installed server. Verify the edition and server support before using them.

### Security

- Authorization is per object and per field. The `node`/`nodes` fields, ID arguments and nested edges are common bypass points; every path to protected data needs a check.
- A hidden field in the UI or an omitted field in a persisted document is not authorization. The server must deny direct field selection.
- Introspection and error suggestions leak schema shape. Restrict both in production where the consumer does not need discovery, but do not present either as a sufficient control.
- Limit depth, breadth, aliases and batch size to stop cyclic and brute-force queries. Cost analysis catches expensive-but-shallow selections that a depth limit misses.
- Persisted or trusted documents reduce arbitrary-query risk for first-party clients, but a compromised client can still replay an approved operation; keep authorization and rate limits.
- Mask execution errors. Log the cause server-side; return a stable code and safe message. Never return stack traces, SQL, internal hosts or another tenant's identifiers.
- Batched loading must not cross tenants. A request-level cache keyed only by ID can return one tenant's row to another.

### Performance and operability

- N+1 is a contract defect: a list field that resolves a child per item multiplies queries by page size. Batch it or change the schema.
- DataLoader-style batching deduplicates within a request tick and caches per request. Do not cache across requests or share a loader instance between users.
- Bound list fields at the schema level; a client-supplied `first` is a request, not a guarantee.
- Cost limits, timeouts and rate limits are complementary. Depth limits do not price expensive scalar resolvers; rate limits do not stop one catastrophic query.
- Log operation name, a hash of the document, cost, duration and outcome. Avoid logging full variables or response bodies that contain personal data.
- Cache only what the contract marks as cacheable; authenticated responses must not be served publicly by a CDN.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| N+1 fan-out | Latency and query count grow with page size | Add a request-scoped loader with bounded batches; verify with a realistic selection |
| Over-deep query | One request stalls the server | Enforce depth and list-nesting limits before execution; add a timeout |
| Alias amplification | Many aliases of one expensive field in a shallow query | Limit top-level fields and aliases; add cost analysis |
| Missing field authorization | A caller reads a protected field through another path | Check on the field and node lookup; add a negative selection test |
| Tenant leak through loader | Cached row returned to the wrong tenant | Key loaders by tenant plus ID; never share loader state across requests |
| ID treated as permission | Changing an ID exposes another object | Verify ownership in the resolver; return not found or denied per policy |
| Error leakage | Stack trace or SQL in `errors[].message` | Mask in production; keep detail in logs with a correlation ID |
| Non-null cascade | One failed field nulls the whole response | Revisit nullability; return a coded error for nullable fields |
| Introspection assumption | Schema discovery is treated as security | Restrict introspection and enforce real authorization; document the policy |
| Unbounded batch | A batch of operations bypasses per-request limits | Cap operations per request and apply cost per operation |
| Schema drift | SDL and runtime schema disagree | Generate or diff in CI; one owner for the schema source |

## Verification and completion criteria

Run the project's checks and distinguish **passed**, **failed** and **not run**:

- **Schema lint and diff:** the SDL parses, passes the repository's GraphQL lint, and the diff classifies every change as compatible or breaking.
- **Request/response matrix:** parse error (`400`), validation error (`422`), unknown operation, variable coercion failure, and a successful partial response with `data` and `errors` behave as documented.
- **Authorization:** an unauthorized caller and a wrong-tenant caller are denied on direct field selection, node lookup and nested edges; the serialized payload omits protected fields.
- **Demand limits:** over-depth, over-breadth, over-cost, oversized page and oversized batch documents are rejected before execution; a legitimate document still passes.
- **N+1:** a realistic list-with-children selection issues a bounded number of data-source calls, measured in a test or trace.
- **Error model:** every error class maps to a stable `extensions.code`; no stack trace or internal identifier escapes.
- **Document policy:** a persisted/trusted document executes; an unknown document is rejected where the policy requires it.
- **Introspection:** the production policy is exercised; introspection is unavailable or authorized exactly as documented.

Complete when the schema is reviewed, resolver and authorization rules are written, demand limits are enforced and tested, N+1 is measured, the error model is stable, and the document and introspection policies are explicit. A schema that type-checks but has no negative or limit test is not complete.

## Related first-party skills

Load only what the task needs. All five `api-design-*` capabilities are ready in this batch.

| Skill | Load when | Boundary |
|---|---|---|
| `api-design` | GraphQL competes with REST, gRPC or webhooks | Style selection and cross-cutting contract |
| `api-design-versioning` | A field, type, enum or error change needs a policy | Compatibility, deprecation and retirement |
| `api-design-rest`, `api-design-grpc`, `api-design-webhooks` | A sibling style carries part of the surface | Their contracts, not this schema |
| `backend-http-api` | Transport, status codes, content negotiation or CORS must be implemented | Server mechanics |
| `backend-validation` | Input coercion, strictness and output shaping dominate | Boundary validation |
| `backend-data-access` | Resolver data access, pooling or transaction placement is unresolved | Data layer |
| `backend-testing` | Contract, integration or load tests need a harness | Test implementation |
| `security` | Threat modelling, abuse controls or data classification dominates | Security review |
| `database` | Field cost maps to indexes, joins or query plans | Storage design |
| `reliability` | Timeouts, overload or partial-failure behaviour is the question | Failure behavior |
| `testing` (planned), `observability` (planned) | Strategy or telemetry is missing | Name the gap; do not invent |

## External recommendations

None. GraphQL contract design follows the GraphQL specification, the GraphQL-over-HTTP draft and first-party guidance; no external skill is required, bundled or implied. First-party fallback: this skill, its references and `backend-http-api` for implementation.

## Sources

- GraphQL Specification Project, *GraphQL Specification, September 2026 Edition* (release 2026-11-12; type system, execution, response, introspection). https://spec.graphql.org/September2026/ — accessed 2026-12-07.
- GraphQL Specification Project, *GraphQL over HTTP* (current Working Draft; media types, status codes, GET/POST rules). https://graphql.github.io/graphql-over-http/draft/ — accessed 2026-12-07.
- GraphQL Foundation, *Security* (trusted documents, depth, breadth, complexity, introspection and error guidance). https://graphql.org/learn/security/ — accessed 2026-12-07.
- OWASP, *GraphQL Cheat Sheet* (injection, DoS limits, batching attacks, access control and secure defaults). https://cheatsheetseries.owasp.org/cheatsheets/GraphQL_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023* (object and property authorization). https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
- RFC 9110, *HTTP Semantics*, June 2022 (methods, statuses, content negotiation). https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.

The dated register with claim-to-source mapping is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Modelling the schema, writing resolver and authorization contracts, batching, limits, errors, persisted documents and introspection |
| [Failure modes](references/failure-modes.md) | A GraphQL symptom needs a cause, diagnostic evidence and a recovery path |
| [Sources](references/sources.md) | Confirming the specification edition, draft status, server version gate or date behind a claim |
