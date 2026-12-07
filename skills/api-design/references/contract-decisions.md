# Cross-cutting contract decisions

## When to load this reference

Load after the interaction style is selected and before writing endpoint or schema details. It fixes the rules every operation of the surface must follow: identity, representation, errors, pagination, authorization, idempotency, limits and compatibility.

## Decision order

Identity → operations → representation → errors → collection semantics → authorization → idempotency → limits → compatibility. Changing an earlier decision later is a breaking change; decide it once.

## 1. Identity and operations

| Question | Safe default | Alternative |
|---|---|---|
| What is the addressable thing? | A noun with a stable, opaque ID | Natural key only when it is immutable |
| Who owns the ID? | The server; never accept client-generated ownership | Client-generated UUID only with an idempotency key |
| How are subresources addressed? | Nested path when the child cannot exist without the parent | Top-level collection with a filter when it can |
| How is a non-CRUD action expressed? | A command subresource (`POST /orders/{id}/cancel`) | A state field update only when the transition is trivially reversible |
| What is the identifier stability promise? | IDs never change and are never reused | A separate human-readable reference for display |

IDs are not authorization. Every operation that accepts an ID must verify that the caller may act on that specific object.

## 2. Representation rules

- Choose one naming convention and one date/time format (RFC 3339 with an explicit offset) and apply them everywhere.
- Money is an integer minor unit plus a currency code, or a decimal string; never a binary float.
- Enums are closed only when the client can handle an unknown value; otherwise document the extension behavior.
- Nullable, absent and empty are three different states. Say which one means "not provided", "explicitly cleared" and "no value".
- Do not expose internal columns, join keys, storage paths, password hashes or audit actors the consumer does not need.
- Return a stable envelope or a bare resource consistently; do not switch per endpoint.

## 3. Error model

Use RFC 9457 `application/problem+json` as the default for HTTP APIs. The minimum useful object:

```json
{
  "type": "https://api.example.com/problems/insufficient-credit",
  "title": "Insufficient credit",
  "status": 403,
  "detail": "The account balance is below the order total.",
  "instance": "/problems/01J8Z6Q3R4",
  "code": "insufficient_credit",
  "fields": {"total": "Exceeds the available balance."}
}
```

| Rule | Reason |
|---|---|
| `type` is a stable absolute URI that resolves to documentation | Clients branch on the type, not on prose |
| `status` equals the HTTP status actually sent | Intermediaries and generic clients read the status line |
| `title` is stable per type; `detail` is occurrence-specific and safe | `detail` must not become a debugging channel |
| Extension members are additive and ignorable | Consumers must tolerate fields they do not know |
| Validation errors use a field pointer or path plus a safe message | One shape across every endpoint |
| No stack trace, SQL, constraint name, internal host or secret | Error responses are a common leak path |

One status-mapping table per surface. Typical choices: `400` malformed syntax, `401` unauthenticated, `403` authenticated but denied, `404` absent or intentionally hidden, `409` state or uniqueness conflict, `412` failed precondition, `422` semantic validation, `428` precondition required, `429` rate limited with `Retry-After`, `500` unexpected, `502`/`503` dependency failure.

## 4. Collections

| Decision | Choose when | Watch out for |
|---|---|---|
| Offset/limit | Small, stable datasets; UI page numbers | Duplicates and gaps when rows change; deep offsets get slow |
| Cursor | Large or changing datasets; feeds and exports | Cursor must encode sort key and tie-breaker, be opaque and tamper-evident |
| Keyset with explicit sort | Analytical or chronological reads | Document the allowed sort fields and default order |
| GraphQL connection | Graph clients need edges, cursors and counts together | Complexity grows with nested connections |

Always define: default and maximum page size, stable sort with a unique tie-breaker, behavior for an invalid or expired cursor, whether `total` is exact or an estimate, and which filters are indexed and allowed.

Filtering rules: whitelist fields, define operators, reject unknown parameters or document that they are ignored, bound `in` lists and date ranges, and never pass filter text into a query language.

## 5. Authorization granularity

| Granularity | Use when | Contract consequence |
|---|---|---|
| Operation | A role may or may not call the endpoint | `403` is enough; document the role |
| Object | The caller may act on this record only | Check ownership in the data read, not after it |
| Field | Some properties are restricted even on a visible object | Omit or null the field; do not rely on client hiding |
| Tenant | Data is partitioned by tenant | Tenant comes from the credential, never from a request field |

Decide the not-found-versus-forbidden policy per surface and keep it consistent. Returning `404` for an object the caller cannot see is a valid non-disclosure choice; returning `403` is valid when existence is not sensitive.

## 6. Idempotency and concurrency

- Commands that create or charge need an `Idempotency-Key` (an IETF draft, not a standard) or a natural unique constraint.
- Store key, caller, request fingerprint, response status/body and expiry. Same key and same fingerprint replays the stored response; same key with a different fingerprint is a conflict.
- The unique constraint is still required; two concurrent requests can miss the lookup.
- Optimistic concurrency uses `ETag`/`If-Match` (RFC 9110) or a version field. `412` means the precondition failed; `428` means the server requires one.
- Do not use an `ETag` as a secret or as authorization.

## 7. Limits and operational signals

Document request body size, header size, page size, filter count, graph depth/complexity, event fan-out, upload type and rate limits. Emit `Retry-After` on `429` and `503` where the client can retry. Return a correlation ID and log it; never put the internal trace in the contract.

## 8. Compatibility and version signaling

State what counts as breaking before the first release: removing or renaming a field, changing a type, making an optional field required, reusing an enum value, changing status codes, tightening validation, changing default sort or pagination. Additive optional fields are usually safe. Record the mechanism (URI, media type, header or query) and the deprecation policy in the contract, not only in a wiki.

## Contract review checklist

- [ ] Every operation has an identity rule, success shape and complete failure matrix.
- [ ] The error object uses one media type, one type URI scheme and one status mapping.
- [ ] Collection limits, sort, cursor and unknown-filter behavior are documented and tested.
- [ ] Authorization is specified per operation, object, field or tenant as needed.
- [ ] Retryable commands and webhook deliveries have an idempotency rule.
- [ ] The compatibility classification and version mechanism are written down.
- [ ] No representation or error leaks internal implementation detail.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-07.
- RFC 6585, *Additional HTTP Status Codes*, April 2012. https://www.rfc-editor.org/rfc/rfc6585.html — accessed 2026-12-07.
- RFC 8288, *Web Linking*, October 2017. https://www.rfc-editor.org/rfc/rfc8288.html — accessed 2026-12-07.
- IETF HTTPAPI, *The Idempotency-Key HTTP Header Field* (Internet-Draft). https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/ — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023*, API1, API3 and API4. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
