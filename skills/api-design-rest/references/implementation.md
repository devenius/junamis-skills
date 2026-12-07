# REST implementation guide

## When to load this reference

Load when the style is already REST and you must produce the actual resource model, operation map, representations and collection rules. Load it before writing OpenAPI so the document describes a considered design rather than the first controller draft.

## 1. Model resources, not endpoints

A resource is a thing whose state can be addressed and whose representation can be transferred. Start from the domain's nouns and lifecycle, not from screens or service methods.

| Domain fact | Resource shape | Avoid |
|---|---|---|
| An order with lines and a lifecycle | `/orders/{orderId}` with `/items` subresource | `/createOrder`, `/orders/updateStatus` |
| A user's membership in a team | `/teams/{teamId}/members/{userId}` | A boolean on the user that is team-specific |
| A long-running report | `/reports` plus `/reports/{id}` status resource | A request that blocks for minutes |
| A search across resources | `/search` or a filtered collection | A hidden `POST /query` with SQL-like input |
| A single global setting | `/settings/{key}` or a singleton `/settings` | `/getSettings` |

Nesting rule: nest when the child cannot exist without the parent and the parent scopes authorization. Use a top-level collection with a filter when the child has its own identity and lifecycle.

Identity rule: prefer an opaque, immutable, non-reused ID. A natural key is acceptable only when it can never change. Never let the client choose the owner or tenant.

## 2. Map operations by semantics

| Operation | Method | Success | Idempotent | Body |
|---|---|---|---|---|
| List | `GET /orders` | `200` page | Yes | No request body |
| Read | `GET /orders/{id}` | `200` | Yes | No |
| Create | `POST /orders` | `201` + `Location` | No, unless keyed | Representation |
| Replace | `PUT /orders/{id}` | `200` or `204` | Yes | Full representation |
| Partial update | `PATCH /orders/{id}` | `200` or `204` | Depends on patch type | Patch document |
| Delete | `DELETE /orders/{id}` | `204` | Yes | Optional |
| Transition | `POST /orders/{id}/cancel` | `200` or `202` | Depends; use a key | Command fields |
| Bulk | `POST /orders/bulk` or a job | `200` or `202` | Per item | Bounded list |

`PUT` semantics: decide whether omitted optional fields are cleared or preserved. Full replacement clears them; a merge-style `PUT` is ambiguous and should be documented or avoided. For `PATCH`, name the media type: JSON Merge Patch (RFC 7396), JSON Patch (RFC 6902) or a documented partial representation. Do not accept an arbitrary object and guess.

Non-CRUD transitions deserve a command subresource because they have their own authorization, preconditions, audit event and failure modes. A `status` field update hides all four.

## 3. Design representations

| Concern | Rule | Example |
|---|---|---|
| Naming | One convention across the surface | `createdAt`, not `created_at` in one place and `createdAt` elsewhere |
| Time | RFC 3339 with an explicit offset, UTC by default | `"2026-12-07T10:15:30Z"` |
| Money | Integer minor units plus ISO 4217 code, or decimal string | `{"amount": 1299, "currency": "EUR"}` |
| IDs | Strings in JSON even when stored as integers | Avoids JavaScript precision loss |
| Enums | Document closed versus open; clients tolerate unknown values | `"status": "shipped"` |
| Nullability | Null, absent and empty are distinct; document each | Absent means "not requested"; null means "no value" |
| Envelope | One rule for the surface | Bare resource or `{"data": ...}`; not both |
| Links | Use `Link` for relations, not ad hoc URL fields | `Link: </orders?cursor=...>; rel="next"` |

Never expose a database row directly. A serializer that mirrors columns leaks internal keys, soft-delete flags, audit actors and future schema changes. Shape a response DTO and test that internal fields are absent.

## 4. Collections and pagination

### Cursor design

A cursor should encode the last sort key and a unique tie-breaker, be opaque to clients, and reject tampering. Example contract: `GET /orders?status=open&sort=-createdAt,id&limit=50&cursor=...`.

- Default order must be deterministic. `createdAt` alone is not unique; append `id`.
- The cursor must remain valid across inserts and deletes according to a documented rule.
- An expired or invalid cursor returns `400` with a problem type, never page one.
- `limit` has a default and a maximum; values above the maximum are rejected or capped and the behavior is documented.
- `total` is either exact and labeled as such, or an estimate; it must not silently change meaning.

### Offset design

Use offset only for small, stable datasets or when page numbers are a product requirement. Cap the maximum offset, keep the sort stable, and accept that rows can duplicate or vanish while data changes. If the UI needs "page 400", a keyset cursor with a boundary is usually better than a deep offset.

### Filtering

- Whitelist filterable fields and operators; reject unknown parameters or state explicitly that they are ignored.
- Bound `in` lists, date ranges and free-text length.
- Do not pass filter text into SQL, a query language or a regex engine unescaped.
- Document whether filters combine with `AND` and how repeated parameters behave.
- Align allowed filters with indexes; an allowed filter with no index is an outage waiting for growth.

## 5. Conditional requests and concurrency

- Return `ETag` on item reads when the representation is stable enough to validate.
- Accept `If-None-Match` on reads and return `304` with no body.
- Require `If-Match` on updates where lost updates matter; return `412` on mismatch and `428` when the precondition is mandatory.
- A version field is an alternative to `ETag`, but it must be returned, accepted and checked in the same way.
- Never use an `ETag` as a secret or as authorization; it is visible metadata.

## 6. Error mapping from the domain

Map domain outcomes to HTTP once, in one place:

| Domain outcome | HTTP | Problem type example |
|---|---|---|
| Invalid input shape | `400` | `invalid-request` |
| Semantic rule violation | `422` | `validation-failed` |
| Missing or expired credential | `401` | `unauthenticated` |
| Authenticated but not permitted | `403` or `404` | `forbidden` |
| Object absent | `404` | `not-found` |
| Duplicate or state conflict | `409` | `conflict` |
| Stale version | `412` | `precondition-failed` |
| Rate limit | `429` | `rate-limited` |
| Dependency unavailable | `502`/`503` | `dependency-unavailable` |

The handler should not invent a status per catch block. Translate a typed domain error through this table and keep the mapping tested.

## 7. Implementation checklist

- [ ] Every path segment is a noun or a documented command subresource.
- [ ] Every operation has a method justified by safety and idempotency.
- [ ] Every response is a DTO, not an ORM entity.
- [ ] Every collection has ordering, page bounds and an invalid-cursor rule.
- [ ] Every mutating operation has a concurrency and retry rule.
- [ ] Every domain error maps to one status and one problem type.
- [ ] Every representation is expressible in the OpenAPI schema.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022, §9 (methods) and §13 (conditional requests). https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 7396, *JSON Merge Patch*, October 2014. https://www.rfc-editor.org/rfc/rfc7396.html — accessed 2026-12-07.
- RFC 6902, *JavaScript Object Notation (JSON) Patch*, April 2013. https://www.rfc-editor.org/rfc/rfc6902.html — accessed 2026-12-07.
- RFC 8288, *Web Linking*, October 2017. https://www.rfc-editor.org/rfc/rfc8288.html — accessed 2026-12-07.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026. https://spec.openapis.org/oas/latest.html — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023*, API1 and API3. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
