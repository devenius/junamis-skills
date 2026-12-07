# Compatibility and schema evolution

## When to load this reference

Load when writing a compatibility policy, classifying a specific change, choosing a version mechanism, or evolving an OpenAPI, GraphQL, protobuf or webhook schema. It turns "is this breaking?" into a recorded decision with a reason.

## 1. Write the promise first

A compatibility promise has four parts:

| Part | Question it answers | Example form |
|---|---|---|
| Scope | Which surfaces and consumers does it cover? | "Public REST API, partner SDKs and webhook consumers." |
| Allowed change | What may change without notice? | "Additive optional fields only; no removal or type change." |
| Notice | How much warning does a breaking change get? | "90 days, or per contract, whichever is longer." |
| Support window | How long does an old version stay available? | "12 months after the successor is generally available." |

Without all four, a version number is decoration. Publish the promise where consumers can find it, and link it from the API documentation.

## 2. Classify the change

Classify each changed element, not the release as a whole. A release can contain compatible and breaking changes; only the breaking ones trigger the process.

| Element change | Classification | Why |
|---|---|---|
| Add an optional response field | Compatible | Old consumers ignore unknown fields, if they are tolerant readers |
| Add an optional request field with a default | Compatible | Old servers ignore it; new servers must have a safe default |
| Add a new operation or type | Compatible | Nothing existing changes |
| Add a value to an open enum | Compatible with a tolerant-reader requirement | A closed client enum can fail |
| Add a value to a closed enum | Breaking | Old clients cannot represent it |
| Remove or rename a field | Breaking | Old readers lose data |
| Change a type, format or unit | Breaking | Old readers misinterpret it |
| Make an optional input required | Breaking | Old callers omit it |
| Change a default, sort order or page size | Breaking in effect | Observable behavior changes without a schema change |
| Change a status code or error type | Breaking | Old error handling branches differently |
| Tighten validation or lower a limit | Breaking | Previously accepted requests now fail |
| Deprecate without removal | Compatible with notice | Behavior is unchanged |

Record the evidence: the diff, the consumer that would observe the change and the chosen classification. "Probably fine" is not a classification.

## 3. Choose the mechanism

| Mechanism | Select when | Do not select when |
|---|---|---|
| None, additive only | A disciplined internal or early product API | A breaking change is genuinely required |
| URI path (`/v2`) | Routing and documentation simplicity matter; consumers can switch URLs | Identity stability or cache-key purity dominates |
| Media type | The URL must stay stable and content negotiation is supported | Browsers, CDNs or simple clients cannot set `Accept` |
| Custom header | Internal clients can be forced to send it | Public or cache-sensitive traffic |
| Query parameter | Quick experiments and manual testing | Cache keys, links and SDK defaults matter |
| Date-based | A change calendar with strong documentation | Consumers expect semantic versioning |

A surface may combine mechanisms only with a stated reason: for example, a URI major version plus additive evolution inside it. Do not run two mechanisms that select the same behavior.

## 4. REST and OpenAPI evolution

- Add optional response fields; do not remove or rename existing ones without a major version.
- Never reuse a removed field name with a new meaning.
- Keep request validation backward compatible: do not make an optional field required or narrow an accepted range in place.
- Preserve status codes, problem `type` URIs and error `code` values. A changed type is a changed contract.
- Preserve default sort, page size and filter semantics; if they must change, expose the new behavior under a new version or an explicit parameter.
- Use `deprecated: true` in OpenAPI and mark the replacement before retirement.
- Keep examples and generated clients in the compatibility check; a schema diff that ignores examples can still miss a unit change.

OpenAPI 3.0 and 3.1/3.2 use different schema dialects. A migration between dialects is itself a contract change; review it as one.

## 5. GraphQL evolution

- Add types and fields freely; removing a field or argument is breaking.
- Make a nullable field non-null only after every producer can guarantee a value; this is breaking for existing responses.
- Add an enum value only when clients tolerate unknown values; GraphQL clients often generate closed unions.
- Deprecate with `@deprecated(reason: "...")` and keep the field resolvable for the notice period.
- Changing a resolver's authorization or error behavior is a contract change even when the schema is identical.
- Watch query complexity and persisted-query hashes: a schema change can invalidate client documents.

## 6. Protobuf and gRPC evolution

| Rule | Reason |
|---|---|
| Never change or reuse a field number | Old readers decode the wrong wire type |
| Reserve removed numbers and names | Prevents accidental reuse |
| Add fields with new numbers and optional semantics | Old readers skip unknown fields |
| Do not change a field's wire type | Binary incompatibility |
| Do not rename a field used in JSON mapping without a plan | Some clients use the JSON name |
| Keep enum zero value meaningful and stable | It is the default for unknown handling |
| Add RPCs and messages freely; removing or changing a method is breaking | Generated stubs and callers depend on the signature |
| Change streaming shape only with a new method | Request/response streaming is part of the contract |

Run the protobuf compatibility checker against the previous release, not against a hand-written memory of it.

## 7. Webhook and event evolution

- Event payloads follow the same additive rules as REST responses.
- Add an event version or type name when the meaning changes; do not silently reinterpret an existing event.
- Keep event IDs stable and unique; a schema change must not change deduplication behavior.
- Preserve signature computation over the raw body; a serialization change can break verification even when the JSON is equivalent.
- Document ordering, retry and replay semantics as part of the contract, not as implementation detail.
- Give consumers a replay path for a migration window.

## 8. Support windows and version inventory

Maintain a table the team actually updates:

| Version | Released | Consumers | Status | Deprecation | Sunset | Owner |
|---|---|---|---|---|---|---|
| `v1` | 2025-03-01 | 14 keys, 2 SDKs | Supported | — | — | Payments |
| `v2` | 2026-09-15 | 3 keys, 1 SDK | Current | — | — | Payments |
| `v0` | 2024-06-01 | 0 active | Retired | 2025-01-10 | 2025-06-30 | Payments |

Cap the number of supported versions. A surface with five live versions and no owner is an inventory problem (OWASP API9), not a versioning strategy.

## 9. Decision record template

```text
Change: remove `customerName` from GET /v1/orders/{id}
Surface: public REST, OpenAPI 3.2.1
Consumers: 2 partner keys, 1 mobile SDK <= 4.2
Classification: breaking (field removal)
Evidence: usage query, SDK source, partner confirmation
Mechanism: v2 URI, additive within v2
Notice: 90 days from 2026-12-07
Migration: `customer.name`; guide link
Tests: schema diff, v1 consumer fixture, v2 contract test
Rollback: keep v1 route until 2027-06-30
```

Attach the record to the change. Future reviewers need the reason, not only the date.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 9745, *The Deprecation HTTP Response Header Field*, March 2025. https://www.rfc-editor.org/rfc/rfc9745.html — accessed 2026-12-07.
- RFC 8594, *The Sunset HTTP Header Field*, May 2019. https://www.rfc-editor.org/rfc/rfc8594.html — accessed 2026-12-07.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026. https://spec.openapis.org/oas/latest.html — accessed 2026-12-07.
- JSON Schema Organization, *JSON Schema Draft 2020-12*, 16 June 2022. https://json-schema.org/draft/2020-12 — accessed 2026-12-07.
- GraphQL Foundation, *GraphQL Specification* (deprecation and schema evolution). https://spec.graphql.org/ — accessed 2026-12-07.
- Protocol Buffers, *Language Guide (proto3)*, field numbers and reserved ranges. https://protobuf.dev/programming-guides/proto3/ — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023*, API9 Improper Inventory Management. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
