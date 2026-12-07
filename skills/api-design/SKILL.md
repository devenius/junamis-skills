---
name: api-design
description: "Use for broad API contract work that crosses more than one style: choosing between REST, GraphQL, gRPC and webhooks, defining a contract strategy for several consumers, reviewing an API surface before implementation, or deciding which api-design capability applies. Entry point to the five api-design capabilities; inventories consumers and interaction shapes first, records explicit non-selection, and never implements the server."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: api-design
  category: product-integrations
  kind: domain
---

# API design

## Purpose and activation

Shape the contract between a provider and its consumers before code fixes the interface. The family owns the decisions that outlive one implementation: which interaction style fits each consumer, what identities and operations exist, how errors and pagination behave, how compatibility is promised and how the contract is verified.

The outcome is a contract decision record: one named style per interaction with a reason, an explicit non-selection line for every adjacent style, the cross-cutting rules (identity, errors, authorization, idempotency, versioning), the owning skill for each detail, and the evidence that will prove the contract holds.

Activate when:

- several consumers or interaction shapes exist and no single style obviously fits all of them;
- a team proposes GraphQL, gRPC or webhooks for a problem that may be a plain HTTP resource;
- a public or partner API needs a contract, compatibility promise and review before build;
- the same data must be exposed to a browser, a service and an event subscriber;
- an existing surface mixes styles and nobody can say which one owns a new capability;
- a contract review must distinguish design defects from server implementation defects.

Deactivate once the task resolves to one capability. Load that child directly; do not carry the family for a narrow contract change.

## When not to use

- **Server request mechanics.** Status-line behavior, headers, CORS, compression, streaming and idempotency enforcement belong to `backend-http-api`; this family decides what the contract says, not how the handler emits it.
- **Input validation and output shaping.** Schema strictness, coercion, mass assignment and error leakage belong to `backend-validation`.
- **Authorization policy and identity protocols.** Use `security` for the threat model and `authentication` (planned) / `authentication-authorization` (planned) for policy and protocol.
- **Business rules, transactions and domain errors.** Use `backend-business-logic` and `database-transactions` (planned); the API maps their outcomes, it does not own them.
- **A single known style.** Use `api-design-rest`, `api-design-graphql`, `api-design-grpc` or `api-design-webhooks` directly.
- **Compatibility and retirement only.** Use `api-design-versioning`.
- **Schema, query plans or storage.** Use `database`; an API response is not a schema.
- **A live incident.** Stabilize and roll back first with `reliability`; resume contract work after recovery.

## Project discovery

Record evidence, not a memory of "the API". Every style recommendation depends on the consumer set and the interaction, not on fashion.

| Area | Evidence to collect |
|---|---|
| Consumers | Every caller: first-party web, mobile, partner, internal service, event subscriber, CLI, third party with a published integration. Note which cannot change. |
| Interactions | Read, command, long-running job, stream, bulk transfer, event notification, bidirectional session. Group them; one API may need more than one style. |
| Existing surface | URLs, operations, schemas, error formats, pagination, auth schemes, version identifiers, OpenAPI/proto/schema files, SDKs. |
| Contract source of truth | Whether the schema is authored first, generated from code, or hand-maintained; who reviews it; whether it is published. |
| Versioning in the wild | Versions still served, consumer counts per version, deprecation notices already sent, support commitments. |
| Trust boundary | Authentication scheme, tenant model, object- and field-level authorization, rate limits, abuse controls, data classification. |
| Operational constraints | Latency budget, payload sizes, connection patterns, caching, offline or mobile clients, proxy and firewall behavior. |
| Tooling | Installed OpenAPI/protobuf/GraphQL versions, linters, codegen, schema registry, contract-test harness, mock servers. |
| Acceptance | The consumer scenario, error matrix, compatibility check and rollout evidence that prove the contract works. |

If the consumer set, a must-not-break client or the contract source of truth cannot be established, stop and report the gap. Style advice without consumers is guesswork.

## Workflow

1. **State the outcome.** One or two sentences: which consumer must be able to do what, and how success is observed.
2. **Inventory interactions.** List each distinct interaction and its consumer. Separate reads, commands, streaming, bulk transfer and event delivery; do not force them into one style.
3. **Classify each interaction.** Use the selection matrix below. Choose a style per interaction, not per company, and record why the alternatives lose.
4. **Fix the cross-cutting contract.** Decide identifiers, representation rules, error model, pagination, idempotency, authorization granularity, rate-limit signaling and compatibility policy once, then apply consistently.
5. **Record non-selection.** For every adjacent style, write one line: "not used because the consumer needs a request/response read with cacheable HTTP semantics" or "not used because events are asynchronous and delivery is provider-initiated".
6. **Assign owners.** Name the child that owns each detailed decision and the cross-domain skill that owns implementation, security, data or rollout.
7. **Sequence one vertical slice.** Include the error path, unauthorized path, retry or replay path and a compatibility check, not only the happy path.
8. **Verify and report.** Run contract lint and a consumer-level scenario. Report evidence, unresolved tradeoffs and what was not tested.

### Child selection

All five children are independently selectable; never require all of them.

| Child | Select when | Do not select when | Use instead |
|---|---|---|---|
| `api-design-rest` | Resources have stable identities, consumers need cacheable reads, plain HTTP semantics, OpenAPI, or broad client compatibility. | The consumer needs a flexible graph, field selection or one round trip across many related resources. | `api-design-graphql` |
| `api-design-graphql` | Clients need client-shaped selection over a graph, many related entities, or rapid product iteration with a typed schema. | The interaction is a simple resource read/write, a high-volume internal RPC, or a provider-initiated event. | `api-design-rest`, `api-design-grpc` |
| `api-design-grpc` | Service-to-service calls need a typed contract, low overhead, deadlines, streaming or strict schema evolution. | The caller is a browser or a partner that cannot run gRPC tooling. | `api-design-rest`, `api-design-graphql` |
| `api-design-webhooks` | The provider must notify consumers about events after the fact, with retries and replay protection. | The consumer needs a synchronous answer or must control cadence. | `api-design-rest`, `api-design-grpc` |
| `api-design-versioning` | Any surface has external consumers, a compatibility promise, a deprecation or a schema-evolution decision. | The API is private, unreleased and can change freely. | No versioning ceremony |

### Cross-domain composition

Add a cross-domain skill only for a concern the task actually has:

- `backend`, `backend-http-api`, `backend-validation` for server implementation, HTTP mechanics and boundary validation; the family does not implement.
- `backend-business-logic`, `database`, `database-transactions` (planned) for invariants, transactions and domain-error mapping.
- `security`, `authentication-authorization` (planned), `authentication-oauth-oidc` (planned) for trust boundaries and authorization design.
- `devops`, `devops-deployment` for rollout, gateways, canaries and rollback of a versioned surface.
- `reliability` for timeouts, retries, overload and failure behavior that the contract exposes.
- `testing` (planned) and `backend-testing` for test strategy; contract tests live with the contract.
- `performance` only when a measured latency or payload problem exists.

## Boundaries and sequencing

The family owns selection and cross-cutting contract decisions, not the inside of each style.

| Boundary | Decision the family records | Detailed owner |
|---|---|---|
| Interaction style | One style per interaction, with non-selection reasons. | Selected child |
| Resource or schema model | Whether the contract is resource-oriented, graph-oriented or message-oriented. | `api-design-rest`, `api-design-graphql`, `api-design-grpc` |
| Errors | One machine-readable model and status-mapping rule across styles. | `api-design-rest` for HTTP; each child for its own status model |
| Pagination and filtering | Cursor/offset, stable sort, limits, unknown-parameter behavior. | `api-design-rest`; GraphQL argues its own connection model |
| Event delivery | Provider-initiated events, signatures, retries, replay. | `api-design-webhooks` |
| Compatibility | What counts as breaking and how versions are retired. | `api-design-versioning` |
| Implementation | Framework, handlers, middleware and enforcement. | `backend-http-api`, `backend` |
| Trust | Authentication, authorization granularity, tenant isolation. | `security`, authentication skills |

Sequence the contract before the implementation: choose the interaction style, define the model and error semantics, decide compatibility, then let the backend skill choose the framework mechanics. Do not let an existing controller shape dictate the public contract.

## Correctness, security, performance and operability

- **Contract before transport.** A style choice is not a contract. Write identities, fields, errors and compatibility down; generated code and controller annotations are not a substitute for a reviewed schema.
- **One error model.** Consumers should not need a different parser per endpoint. RFC 9457 problem details is a sound default for HTTP; GraphQL and gRPC keep their own status models but must map to the same domain meaning.
- **Authorization is part of the contract.** Decide whether authorization is per operation, per object, per field or per tenant, and state what a forbidden caller sees. A hidden field in the UI is not a contract.
- **No internal leakage.** Responses and errors must not expose stack traces, SQL, internal hostnames, storage keys or another tenant's identifiers.
- **Bounded work.** Every list, upload, subscription and event has a documented limit. Unbounded reads and fan-out are contract defects, not tuning problems.
- **Idempotency where retries happen.** Commands, webhooks and payment-like operations need a documented retry and duplicate-suppression rule.
- **Compatibility is a feature.** Adding a required field, changing a type, reusing an enum value or changing error semantics breaks consumers even when the server still compiles.
- **Operability is visible in the contract.** Rate limits, retry hints, correlation IDs and deprecation dates let consumers behave; undocumented limits become incidents.
- **Measure at the consumer.** A schema that validates is not proof that a client can integrate. Exercise a real consumer path and a negative path.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Style by fashion | GraphQL chosen for a single resource read; gRPC chosen for a browser client | Return to the interaction inventory and select by consumer capability |
| One style for everything | Events forced into request/response; reads forced into RPC | Split by interaction; a provider may expose more than one style |
| Contract after code | Schema is generated from whatever the controller happens to do | Author or review the contract first; treat generated schema as a draft |
| Error drift | Each endpoint returns a different error shape | Define one problem model and a status-mapping table; test every error path |
| Authorization gap | Consumer can read another tenant's object by changing an ID | Make object-level authorization explicit; add negative tests per operation |
| Unbounded surface | Deep filters, huge pages, recursive graph or event fan-out | Set limits and depth/complexity budgets; reject or paginate |
| Compatibility surprise | A "minor" change breaks an old SDK | Classify the change against the compatibility policy before merge |
| Over-composition | Every child and cross-domain skill loaded for a small change | Justify each skill by an artifact or check; drop the rest |
| Unknown consumer | A must-not-break client was never inventoried | Stop; inventory consumers and telemetry before changing the contract |

The diagnostic catalogue with evidence and recovery lives in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's own contract checks and distinguish **passed**, **failed** and **not run**:

- **Schema validity:** the OpenAPI/protobuf/GraphQL schema parses and passes the repository linter.
- **Error matrix:** every documented failure returns the documented status/type/code; no raw exception escapes.
- **Authorization:** a caller without the object or field permission is denied on every operation, not only in the UI.
- **Pagination and limits:** the first page, last page, empty page, invalid cursor and over-limit request behave as documented.
- **Idempotency or replay:** a repeated command returns the same result; a replayed event has one effect.
- **Compatibility:** the project's diff or consumer test detects the change class before release.
- **Consumer path:** one real client scenario, including the failure path, is exercised against a built artifact or mock.

Complete when the interaction style and non-selection reasons are recorded, the cross-cutting rules are written, each detail has an owner, the negative paths are tested, and residual risk is listed. If no contract artifact exists, the task is not complete.

## Related first-party skills

Load only what the task needs. All five `api-design-*` children are ready in this batch.

- Children: `api-design-rest`, `api-design-graphql`, `api-design-grpc`, `api-design-webhooks`, `api-design-versioning` — select with the table above.
- `backend`, `backend-http-api`, `backend-validation` — server implementation, HTTP mechanics and boundary validation.
- `backend-architecture`, `software-architecture` — process, layering and service-boundary decisions around the API.
- `security` — threat modelling, object/field authorization and abuse controls.
- `database`, `reliability`, `devops`, `devops-deployment`, `performance` — data, failure behavior, rollout and measured performance.
- `testing` (planned), `backend-testing`, `observability` (planned) — test strategy, contract harness and telemetry; name the gap when a planned skill is unavailable.

## External recommendations

None. Contract design follows the IETF HTTP specifications, the OpenAPI and JSON Schema specifications, and first-party guidance; no external skill is required, bundled or implied. First-party fallback: this family, its references and the selected child.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-07.
- RFC 8594, *The Sunset HTTP Header Field*, May 2019. https://www.rfc-editor.org/rfc/rfc8594.html — accessed 2026-12-07.
- RFC 9745, *The Deprecation HTTP Response Header Field*, March 2025. https://www.rfc-editor.org/rfc/rfc9745.html — accessed 2026-12-07.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026. https://spec.openapis.org/oas/latest.html — accessed 2026-12-07.
- JSON Schema Organization, *JSON Schema Draft 2020-12*, 16 June 2022. https://json-schema.org/draft/2020-12 — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023*. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.

The dated register with per-claim page dates is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Implementation sequence](references/implementation.md) | Turning the interaction inventory into a decision record, owner brief and sequenced first slice |
| [Selection matrix](references/selection-matrix.md) | Choosing among the five capabilities, justifying a non-selection, or composing a mixed-style surface |
| [Contract decisions](references/contract-decisions.md) | Fixing cross-cutting rules for identity, errors, pagination, authorization, idempotency and compatibility |
| [Failure modes](references/failure-modes.md) | A contract symptom needs a cause, a recovery path and the evidence that proves the fix |
| [Sources](references/sources.md) | Checking the exact specification, version or date behind a claim, or recording dated evidence |
