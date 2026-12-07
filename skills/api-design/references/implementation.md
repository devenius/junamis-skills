# Implementing the contract decision

## When to load this reference

Load after the interaction inventory exists and before implementation starts. It turns the family's selection into a durable decision record, a sequenced slice and an owner handoff. It does not describe server code; the backend skills own that.

## 1. Produce the decision record

Write one record for the surface, not one per endpoint. A reviewer should be able to answer "why this style?" and "what may change?" without reading the code.

```text
Surface: partner order API
Consumers: partner A (server-to-server), partner B (batch), web app (first-party)
Interactions:
  - order read/write        -> REST (api-design-rest)
  - shipment event          -> webhooks (api-design-webhooks)
  - analytics service call  -> not selected now; gRPC if latency budget requires
Non-selection:
  - GraphQL: no client-shaped graph or field-selection requirement
  - gRPC for partners: no tooling or HTTP/2 guarantee
Cross-cutting:
  - identity: opaque order ID, server-assigned
  - errors: RFC 9457 problem+json, stable type URIs
  - pagination: cursor over (createdAt, id), max 100
  - authorization: object + tenant; 404 for hidden objects
  - idempotency: Idempotency-Key on create and payment commands
  - compatibility: additive only inside v1; breaking changes need v2
Owners: backend-http-api (handlers), backend-validation (input), security (authz)
Acceptance: status matrix, tenant-negative test, replay test, schema diff
```

A decision record with no non-selection lines is incomplete. A record with no owners is a wish.

## 2. Sequence the work

| Step | Artifact | Done when |
|---|---|---|
| 1. Inventory | Consumer and interaction table | Every must-not-break consumer is named |
| 2. Select | Style per interaction plus non-selection | Each choice has a consumer-based reason |
| 3. Fix cross-cutting rules | Identity, errors, pagination, auth, idempotency, compatibility | One rule per concern, no per-endpoint variants |
| 4. Model the first slice | Resource/schema, operations, request and response shapes | The slice exercises a real consumer outcome |
| 5. Write the contract | OpenAPI/proto/schema plus examples | The schema parses and covers the failure paths |
| 6. Hand off | Owner list and acceptance checks | Each detail has one owner and one check |
| 7. Build | Implementation in the owning skills | Contract tests pass against the real artifact |
| 8. Review | Decision record plus evidence | A reviewer can reproduce the checks |

Sequence the contract before the handlers. If implementation starts first, the controller shape becomes the contract by accident.

## 3. Choose the first vertical slice

Select a slice that crosses the risky boundaries rather than the easiest endpoint:

- one read with authorization and pagination;
- one create with idempotency and a conflict path;
- one failure path that exercises the error model;
- one event or callback if the surface includes them.

For each slice, write the request, success response, every expected failure, the authorization rule and the evidence that proves it. A slice that only covers `200` does not validate the contract.

## 4. Apply the cross-cutting rules

- **One identifier scheme.** Do not mix opaque IDs with natural keys across resources.
- **One error model.** Map domain outcomes to the chosen model once; do not let each handler invent a status.
- **One collection convention.** Cursor or offset, one sort rule, one maximum and one invalid-input behavior.
- **One authorization placement.** The policy decision belongs at the application edge (`backend-architecture`); object and tenant checks in the data read enforce it as defense in depth, and field restrictions stay at serialization.
- **One compatibility policy.** The surface may add optional fields; anything else requires the versioning process.
- **One source of truth.** The schema is authoritative or generated-and-diffed; never both hand-edited and generated.

## 5. Handoff contract

Give the implementation owner a short, testable brief:

| Item | Example |
|---|---|
| Contract artifact | `openapi.yaml` at a named path and version |
| Operations in scope | `GET /orders`, `POST /orders`, `GET /orders/{id}` |
| Error mapping | Domain error → status → problem type |
| Authorization | Principal source, object rule, hidden-object behavior |
| Limits | Page size, body size, filter count, rate limit |
| Compatibility | Allowed changes and the mechanism for breaking ones |
| Checks | Schema lint, status matrix, tenant-negative, replay, drift |
| Out of scope | GraphQL, webhooks, bulk export, version retirement |

The brief is complete when the implementer can write the handler without asking what the contract means.

## 6. Review gates

| Gate | Question | Evidence |
|---|---|---|
| Style | Does each interaction have a style and a non-selection reason? | Decision record |
| Model | Are identities and operations resource-oriented or intentionally message-oriented? | Schema and path list |
| Errors | Is there one error model and a status matrix? | Problem types and tests |
| Authorization | Is object/field/tenant authorization specified? | Policy table and negative test |
| Collections | Are ordering, bounds and invalid input defined? | Contract and pagination test |
| Compatibility | Is the change class and mechanism recorded? | Versioning record |
| Drift | Does the artifact match the implementation? | Lint and diff output |

Reject a review that only checks the happy path or only reads the schema.

## 7. Common implementation traps

- Building the OpenAPI document from annotations and calling it design; the first controller becomes the contract.
- Adding a version prefix before a breaking change exists, then never documenting what the versions mean.
- Sharing one error envelope across REST and gRPC because "consistency", while losing each protocol's status semantics.
- Letting the gateway rewrite statuses or strip headers that the contract promises.
- Treating a mock server as verification; mocks encode the same assumptions as the design.
- Publishing examples copied from production, including real identifiers or secrets.

## 8. Completion

The family's work is complete when the decision record, contract artifact, owner brief and acceptance checks exist, one vertical slice has been exercised against a real artifact, and the residual risks are listed. If a consumer, owner or contract artifact is missing, report the gap rather than filling it with an assumption.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-07.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026. https://spec.openapis.org/oas/latest.html — accessed 2026-12-07.
- JSON Schema Organization, *JSON Schema Draft 2020-12*, 16 June 2022. https://json-schema.org/draft/2020-12 — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023*. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
