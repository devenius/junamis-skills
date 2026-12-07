# HTTP contracts for Route Handlers

## When to load this reference

Load when defining status codes, response bodies, headers, validation errors, conditional requests or idempotency for a Next.js endpoint. Load it before writing the handler so the contract exists first, and before changing an endpoint that external clients already depend on.

## 1. Write the contract as a table

For each endpoint, record the request, success response and every expected failure. Implementation follows the table; reviews check against it.

| Field | Example |
|---|---|
| Method and path | `POST /api/invoices` |
| Caller | Partner integration, API key |
| Request content type | `application/json` |
| Required fields | `customerId`, `currency`, `lineItems[]` |
| Success | `201`, `Location: /api/invoices/inv_123`, body `{ "id": "inv_123" }` |
| Validation | `400`, code `invalid_request`, field errors |
| Auth | `401` unauthenticated; `403` forbidden; `404` when existence must be hidden |
| Conflict | `409`, code `conflict` |
| Limits and dependency | `429` with `Retry-After`; `502`/`503` code `dependency_unavailable` |
| Idempotency | `Idempotency-Key` required for create |

If the endpoint has no documented contract, it has an accidental one. Write it down before the first client integrates.

## 2. Status codes

| Status | Use it for | Do not use it for |
|---|---|---|
| `200` | Successful read or update with a body | Resource creation (use `201`), or an error disguised as success |
| `201` | Resource created; include `Location` when a canonical URL exists | A synchronous job that has not created anything yet |
| `204` | Success with no body, including a delete or a no-op update | A response that needs a body |
| `400` | Malformed syntax, invalid JSON, schema validation failure | Missing authentication (`401`) or authorization (`403`) |
| `401` | No valid credentials, or an expired session | A logged-in user acting on a forbidden resource |
| `403` | Authenticated but not allowed, when revealing existence is acceptable | Unauthenticated requests |
| `404` | No such resource, or a resource the caller may not see | A server bug |
| `409` | State conflict, duplicate unique key, stale version | A generic server failure |
| `429` | Rate limit exceeded; include `Retry-After` | A permanent quota denial with no retry path |
| `500` | Unexpected server failure; no internal detail | Validation or authorization |
| `502`/`503` | An upstream response was invalid, or a dependency is unavailable/overloaded | A local bug or a permanent failure |

Pick one convention for validation (`400` or `422`) and one for not-found-versus-forbidden and keep it consistent.

## 3. Error envelope

Reuse the project's existing envelope. If there is none, a small stable shape is enough:

```json
{"error":{"code":"invalid_request","message":"The request could not be processed.","fields":{"lineItems[0].quantity":"Must be a positive integer."},"requestId":"req_01J..."}}
```

Rules:

- `code` is a stable machine-readable string; clients branch on it, not on `message`. `message` is safe for a human and contains no SQL, stack trace, file path or constraint name.
- `fields` optionally maps a field path to a safe message; `requestId` correlates with server logs.
- The same domain error produces the same status and code everywhere. Never return a raw exception, driver error or internal identifier.

For a Server Action, the return value is not an HTTP response. Return a discriminated result such as `{ ok: true, data } | { ok: false, code, fields }`, or throw for framework-handled control flow. Do not return a fake `{ status: 401 }` and expect the client to infer HTTP semantics.

## 4. Headers that are part of the contract

| Header | When | Notes |
|---|---|---|
| `Content-Type` | Every body | Match the actual representation; use `application/json; charset=utf-8` for JSON |
| `Location` | `201` creation, `3xx` redirect | Canonical URL of the created resource |
| `Cache-Control` | Cacheable responses | `private`/`no-store` for authenticated data; `public` only when safe |
| `ETag` | Stable resource representation | A validator, not an authorization mechanism |
| `If-Match` / `If-None-Match` | Conditional update or read | Return `412` or `304` as appropriate |
| `Vary` | Content negotiation | At minimum `Accept` when the same URL returns different types |
| `Retry-After` | `429`, `503` | Seconds or an HTTP date |
| `Allow` | `405`, `OPTIONS` | List the methods the route supports |

A CDN can serve a `Cache-Control: public` response without invoking the handler. Credential checks and rate limits do not run for a cache hit, so never mark authenticated or per-user data public.

## 5. Validation at the boundary

Validate `FormData`, JSON, query strings and route params into a narrow typed value.

- Parse once, at the top. Do not pass `unknown`, `any` or raw `FormData` into the domain layer.
- Reject unknown fields or strip them explicitly; silent acceptance enables mass assignment.
- Coerce and bound deliberately: a query string is always a string, `FormData.get()` may return a `File`, numbers need ranges, and identifiers must be valid before querying.
- Enforce limits: string length, array length, enum membership, body size.
- Share schemas with the client for UX if useful, but run them again on the server. The client copy is not a control.
- Derive server-owned fields: owner, role, price, status, timestamps and audit actors. Never accept them from the request.

A syntactically valid object can still be unauthorized. Validation checks shape; authorization checks permission.

## 6. Idempotency

Create operations and webhook deliveries are the usual duplication points.

| Mechanism | Use | Limit |
|---|---|---|
| `Idempotency-Key` header | Client-initiated creates and retries | Requires storage of key, request fingerprint and response |
| Unique constraint | Final guard against duplicate rows | Must map the violation to `409` or replay the original result |
| Provider event ID table | Webhook deduplication | Requires a unique index and a retention policy |

A robust idempotency record stores the key, the caller, a hash of the request, the status, the response body and a timestamp. On replay with the same key and same fingerprint, return the stored response. On replay with the same key but a different fingerprint, return `409`. Expire records after a documented window.

The unique constraint is still required. Two concurrent requests can both miss the idempotency lookup; the database is the final arbiter.

## 7. Conditional requests and concurrency

- `ETag` identifies a representation. Return it on reads; accept `If-None-Match` and return `304`. For updates, require `If-Match` when lost updates matter: a mismatch is `412`, and a missing precondition when required is `428`.
- Do not use an `ETag` as a secret or as authorization. It is visible to clients.
- For deletes, decide between idempotent `204` and `404` when the row is already gone, and document it.
- Optimistic concurrency uses a version column or a comparable value; use a timestamp only if its resolution and clock source are trustworthy.

## 8. Content negotiation and methods

- Use `Accept` to choose a representation only when the endpoint genuinely serves more than one; set `Vary: Accept` and test both paths with `curl`.
- `GET` and `HEAD` must not mutate. `HEAD` returns the same headers as `GET` without the body.
- If `OPTIONS` is not exported, Next.js adds it with `Allow` based on the exported methods. Keep `Allow` accurate if you export it.
- An unsupported method should produce `405`, not a `200` with an error body. Next.js does this for unexported methods.

## 9. Contract review checklist

- Every endpoint has a written request, success and failure matrix.
- Status codes follow one convention and the error envelope has a stable code, safe message and correlation ID.
- Validation rejects unknown fields, enforces bounds and derives server-owned values.
- Create endpoints have an idempotency strategy and a unique constraint.
- `Location`, `ETag`, `If-Match`, `Vary`, `Retry-After` and `Allow` are set where the contract needs them.
- No response leaks a stack trace, SQL, file path or full record, and external clients have a compatibility plan.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022, accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9110.html
- RFC 9111, *HTTP Caching*, June 2022, accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9111.html
- Next.js, *Route Handlers*, last updated 2026-12-03, accessed 2026-12-07: https://nextjs.org/docs/app/getting-started/route-handlers
- Next.js, *Backend for Frontend*, last updated 2026-12-04, accessed 2026-12-07: https://nextjs.org/docs/app/guides/backend-for-frontend
- Next.js, *fetch*, last updated 2026-08-18, accessed 2026-12-07: https://nextjs.org/docs/app/api-reference/functions/fetch
- MDN, *HTTP response status codes*, accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status
- IETF HTTPAPI, *The Idempotency-Key HTTP Header Field* (Internet-Draft), accessed 2026-12-07: https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/
