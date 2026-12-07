# HTTP contract for REST APIs

## When to load this reference

Load when defining status codes, response bodies, problem details, headers, conditional requests or idempotency for a REST surface. Load it before implementation so the contract exists first, and before changing an endpoint external consumers already use.

## 1. Write the contract as a matrix

For each operation, record the request, success response and every expected failure. Reviews then check against the matrix instead of taste.

| Field | Example |
|---|---|
| Method and path | `POST /v1/orders` |
| Caller | Partner with an API key, or first-party session |
| Request type | `application/json` |
| Required fields | `customerId`, `currency`, `items[]` |
| Success | `201`, `Location: /v1/orders/ord_123`, body `{ "id": "ord_123" }` |
| Validation | `400`, type `https://api.example.com/problems/invalid-request` |
| Semantic failure | `422`, type `.../validation-failed`, field errors |
| Auth | `401` unauthenticated; `403` forbidden; `404` when existence is hidden |
| Conflict | `409`, type `.../conflict` |
| Precondition | `412` failed `If-Match`; `428` when required |
| Limits | `429` with `Retry-After`; `503` for dependency overload |
| Idempotency | `Idempotency-Key` required for create |

If the endpoint has no written matrix, it has an accidental contract.

## 2. Status selection

| Status | Use for | Do not use for |
|---|---|---|
| `200` | Read or update with a body | Creation; an error disguised as success |
| `201` | Creation with a `Location` | A job that has created nothing yet |
| `202` | Accepted asynchronous work | Work that already completed |
| `204` | Success without a body | A response that needs a body |
| `400` | Malformed syntax or invalid JSON (schema failures use `422`) | Missing credentials or permission |
| `401` | No valid credentials, expired session | A logged-in user acting on a forbidden object |
| `403` | Authenticated but denied, existence not secret | Unauthenticated requests |
| `404` | No such resource, or hidden from this caller | A server bug |
| `409` | Uniqueness or state conflict | Generic failure |
| `412` | Precondition failed | A missing precondition (`428`) |
| `422` | Semantically invalid request | Malformed syntax (`400`) |
| `429` | Rate limit, include `Retry-After` | Permanent quota denial with no path |
| `500` | Unexpected server failure, no internal detail | Validation or authorization |
| `502`/`503` | Invalid upstream response / unavailable or overloaded | A local bug |

Use `400` for malformed or unparseable syntax and `422` for schema or field validation. Choose one non-disclosure convention (`403` versus `404` for objects the caller cannot see) and record both in the contract.

## 3. Problem details

RFC 9457 defines a machine-readable error object with `type`, `title`, `status`, `detail` and `instance`, plus extension members. Use `application/problem+json`.

```http
HTTP/1.1 422 Unprocessable Content
Content-Type: application/problem+json

{
  "type": "https://api.example.com/problems/validation-failed",
  "title": "Request validation failed",
  "status": 422,
  "detail": "One or more fields are invalid.",
  "instance": "/problems/01J8Z6Q3R4",
  "code": "validation_failed",
  "errors": [
    {"pointer": "#/items/0/quantity", "detail": "Must be a positive integer."}
  ],
  "requestId": "req_01J8Z6Q3R4"
}
```

Rules:

- `type` is a stable absolute URI under your control, ideally resolving to human documentation. `about:blank` means "no semantics beyond the status".
- `status` must equal the actual status line; generic HTTP software ignores the body.
- `title` is stable per type and localizable; `detail` is occurrence-specific and safe to show.
- `code` is an optional stable token for clients that prefer not to resolve a URI; keep it consistent with `type`.
- Extension members are additive; consumers must ignore unknown ones.
- `requestId` or `instance` correlates with logs; never expose the internal trace.
- The body must not contain a stack trace, SQL, constraint name, file path, hostname or secret.

Do not return `200 { "success": false }` for a failure. Do not return a different envelope per endpoint. If an existing API uses another format, map to it consistently rather than running two error models.

## 4. Headers that are part of the contract

| Header | When | Notes |
|---|---|---|
| `Content-Type` | Every body | `application/json; charset=utf-8` or `application/problem+json` |
| `Location` | `201`, `202`, `3xx` | Canonical URL of the created resource or job status |
| `Cache-Control` | Cacheable responses | `private`/`no-store` for authenticated data; `public` only when safe |
| `ETag` | Stable item representation | A validator, not an authorization token |
| `If-Match` / `If-None-Match` | Conditional update or read | `412` on mismatch; `304` on a matching read |
| `Vary` | Negotiated representation | At minimum `Accept` when the URL serves more than one type |
| `Retry-After` | `429`, `503` | Seconds or an HTTP date |
| `Allow` | `405`, `OPTIONS` | Methods the resource supports |
| `Link` | Pagination or related resources | `rel="next"`, `"prev"`, `"deprecation"`, `"sunset"` |
| `Deprecation` / `Sunset` | Retirement | Structured date / HTTP-date; see `api-design-versioning` |

A shared cache can serve a `Cache-Control: public` response without invoking the origin. Authorization and rate limits do not run on a cache hit, so never mark authenticated or per-user data public.

## 5. Conditional requests

- `GET` item: return `ETag`; on `If-None-Match` match, return `304` with no body.
- `PUT`/`PATCH`/`DELETE` with lost-update risk: require `If-Match`; mismatch is `412`; a required-but-missing precondition is `428`.
- `If-Modified-Since` is a fallback, not a substitute for an entity tag.
- A weak `ETag` is not suitable for `If-Match` byte-range semantics; use a strong validator.
- Document whether delete is idempotent (`204` on repeat) or reports `404`.

## 6. Idempotency

Create operations and retried commands are the usual duplication points.

| Mechanism | Use | Limit |
|---|---|---|
| `Idempotency-Key` header (IETF draft) | Client-initiated creates and retries | Requires storing key, fingerprint, response and expiry |
| Unique constraint | Final guard against duplicate rows | Map the violation to `409` or replay the original result |
| Natural key | A truly immutable business key | Rare; most natural keys can change |

Store key, caller, request fingerprint hash, status, response body and timestamp. Same key plus same fingerprint replays the stored response; same key plus a different fingerprint returns `422 Unprocessable Content`. Reserve `409` for a concurrent request that is still in progress. Expire after a documented window. Keep the unique constraint: two concurrent requests can both miss the lookup.

## 7. Content negotiation and methods

- Use `Accept` only when the endpoint genuinely serves more than one representation; set `Vary: Accept` and test both paths.
- `GET` and `HEAD` must not mutate. `HEAD` returns the same headers as `GET` without the body.
- An unsupported method returns `405` with `Allow`, not `200` and an error body.
- Define the behavior for an empty JSON body, unknown `Content-Type` and a body on `DELETE`.
- Prefer one media type per resource unless versioning or format compatibility requires another.

## 8. Contract review checklist

- [ ] Every operation has a request, success and failure matrix.
- [ ] Statuses follow one convention; the problem object has a stable type, matching status and safe detail.
- [ ] `Location`, `ETag`, `If-Match`, `Vary`, `Retry-After`, `Allow` and pagination `Link` are set where required.
- [ ] Authorization is checked per object and field, not only per route.
- [ ] Create and retry paths have an idempotency strategy and a unique constraint.
- [ ] No response leaks internal implementation detail.
- [ ] The contract names its OpenAPI version and change policy.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 9111, *HTTP Caching*, June 2022. https://www.rfc-editor.org/rfc/rfc9111.html — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-07.
- RFC 6585, *Additional HTTP Status Codes*, April 2012. https://www.rfc-editor.org/rfc/rfc6585.html — accessed 2026-12-07.
- RFC 8288, *Web Linking*, October 2017. https://www.rfc-editor.org/rfc/rfc8288.html — accessed 2026-12-07.
- IETF HTTPAPI, *The Idempotency-Key HTTP Header Field* (Internet-Draft). https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/ — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023*, API1 and API3. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
