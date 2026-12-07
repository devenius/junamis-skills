# HTTP implementation patterns

## When to load this reference

Load when implementing handler mechanics: statuses, headers, negotiation, validators, CORS, cookies, compression, streaming, limits, pagination or idempotency. Use `api-design-rest` when the contract is still being chosen.

## Status and header mapping

`POST` create returns `201` with a public `Location`; queued work returns `202` with a way to observe completion; `204` and `304` carry no content; `405` includes `Allow`; `406` and `415` distinguish unacceptable responses from unsupported request media; `412` is a failed `If-Match` and `428` a missing required precondition. Safe methods are `GET`, `HEAD`, `OPTIONS` and `TRACE`; `PUT` and `DELETE` are idempotent; `POST` and `PATCH` are not. Never change state in `GET`, and make `HEAD` mirror `GET` headers without a body.

| Header | Emit when | Common mistake |
|---|---|---|
| `Location` / `Content-Type` | Creation/redirect; every body | Internal hostname; missing charset or HTML error page |
| `ETag` / `Cache-Control` / `Vary` | Cacheable or identity-dependent | Weak validator for `If-Match`; public authenticated cache |
| `Allow` / `Retry-After` / `WWW-Authenticate` | `405`/`OPTIONS`; `429`/`503`; `401` | Missing or inconsistent with the implementation |
| `Access-Control-*` | Cross-origin response/preflight | Wildcard origin with credentials |
| `Set-Cookie` | Session or preference | Missing `Secure`/`HttpOnly`/`SameSite` |
| `Content-Encoding` / `Content-Disposition` | Compressed or downloaded content | No `Vary`; inline untrusted type |

Never send both `Content-Length` and `Transfer-Encoding`; build `Location` from the public base URL behind the proxy.

## Representation and negotiation

- Parse `Accept` quality values and choose the best supported type; `406` when none is acceptable. Unsupported request media type is `415`; malformed body is `400`; well-typed but invalid is `422`.
- Emit `application/json; charset=utf-8` and `application/problem+json` for errors; add `Vary: Accept` when the representation depends on `Accept`.
- Identifiers are strings; timestamps are RFC 3339 with an offset (prefer UTC `Z`); money is an integer minor unit plus an ISO 4217 code; never emit `NaN`/`Infinity`. Define null versus absent once.
- One serializer owns the representation. For sparse fieldsets, accept only allowlisted fields and never let `fields=` select secrets or internal columns.

## Validators and conditional requests

- A strong `ETag` changes with the bytes; use it for `If-Match` on writes. A weak `ETag` (`W/"..."`) asserts semantic equivalence and is for cache validation, not lost-update prevention.
- `If-None-Match` uses weak comparison; a match returns `304`, repeating `ETag`, `Cache-Control` and `Vary`, with no body. `If-Match` uses strong comparison; a mismatch returns `412`, and a missing required precondition returns `428`.
- Compare and write atomically: load the current version, check the validator, then write with an expected version. A read-check-write across two transactions still loses updates.

## CORS

- Same-origin needs no CORS headers. Public anonymous reads may use `*` with no credentials; cookie or `Authorization` requests require an exact allowlisted origin with `Access-Control-Allow-Credentials: true` and `Vary: Origin`.
- Handle `OPTIONS` without treating preflight as authorization; the actual request still authenticates and authorizes.
- Allowlist methods and headers, including `Idempotency-Key` and `If-Match`; do not echo `Access-Control-Request-Headers`. Expose `Location`, `ETag` or `Retry-After` when JavaScript must read them.
- CORS is not authorization or CSRF defence.

## Cookies

- `Secure` and `HttpOnly` for session cookies; `SameSite=Lax` or `Strict` by default. Use `SameSite=None` only for a documented cross-site flow, and then only with `Secure`.
- Narrow `Path`; omit `Domain` for host-only cookies. `__Host-` requires `Secure`, `Path=/` and no `Domain`; `__Secure-` requires `Secure`.
- Set `Max-Age` or `Expires`; delete with the same attributes and `Max-Age=0`. Keep cookies under roughly 4 KB and store no secrets.
- Rotate session identifiers on privilege change; add CSRF defence for cookie-authenticated writes. `SameSite` is defence in depth, not the whole control.

## Compression and streaming

- Compress text-like types above a threshold and skip already-compressed media; send `Vary: Accept-Encoding` and honour quality values. Do not compress a response mixing a secret with attacker-controlled input (BREACH).
- Bound request decompression, reject unsupported encodings with `415`, and do not compress range responses.
- Use chunked transfer for unknown-length exports, `text/event-stream` with `Cache-Control: no-store` for SSE, and NDJSON for line streams. Never send both `Content-Length` and `Transfer-Encoding`; use chunked transfer for unknown length, and set `Content-Length` only when the length is known.
- Apply backpressure, release resources on disconnect, and disable proxy buffering. After headers are sent a failure cannot become a `500`: abort the connection rather than appending a success marker.

## Request limits

- Enforce request-line, URI, header size/count and body size at proxy and server (`414`, `431`, `413`); enforce decompressed size, JSON depth, array length, key count and multipart parts at the edge or validation layer (`413`, `400`, `422`).
- Set request and idle timeouts at both layers (`408`, `504`) and rate limits in a shared store (`429` plus `Retry-After`). Set the edge limit at or below the application limit and reject before parsing; a limit applied after `JSON.parse` has already paid the memory cost.

## Pagination mechanics

- Cap page size; reject or clamp `0`, negative and above-cap values and document which. Order by a unique tie-breaker such as `(created_at, id)`; without it equal sort values repeat or vanish between pages.
- Make the cursor opaque: encode the sort key and tie-breaker, sign or encrypt it, and bind it to filter, sort and tenant. Decode and validate before querying; malformed, tampered or stale cursors return `400`, not `500`.
- Return `Link` headers (`rel="next"`, `rel="prev"`) or a documented next-page field. A signed cursor is `base64url(payload) + "." + hmacSha256(secret, payload)`; verify the MAC, then check filter hash and tenant.
- Treat `COUNT(*)` as optional; return `has_more` or an approximate count when totals are expensive.

## Idempotency enforcement

`Idempotency-Key` is an IETF draft, not a standard. Scope the key by principal and endpoint, fingerprint at least method, path and a canonical body, and keep a unique business constraint as the final defence.

| State | Condition | Response |
|---|---|---|
| New | No record for scope + key | Claim atomically, execute, store terminal response |
| Completed, same fingerprint | Request already succeeded | Replay stored status, headers and body |
| Completed, different fingerprint | Key reused with another payload | `422` problem body |
| In progress | Original request still running | `409` plus `Retry-After`; do not execute again |
| Failed before commit | No durable effect | Release or mark failed so a retry can proceed |

The claim row must be committed before the side effect runs. If the claim stays uncommitted in the same transaction as the effect, a concurrent request blocks on the unique index instead of receiving `409`; use a short claim transaction, then execute and store the terminal response, with a lease or expiry so a crashed claim can be retried. A bounded-wait fallback may replay the completed response instead of returning `409`; document which behaviour the implementation provides.

```text
-- claim transaction: commit before the effect
insert into idempotency (scope, key, fingerprint, state, expires_at)
values (:scope, :key, :fingerprint, 'in_progress', now() + interval '24 hours')
on conflict (scope, key) do nothing
returning id;

-- no row inserted: inspect the existing claim
existing = select ...;
if (existing.fingerprint != :fingerprint) return problem(422)
if (existing.state == 'in_progress' && !expired(existing)) return problem(409, retryAfter)
if (existing.state == 'completed') return replay(existing)

-- expired or failed claim: reclaim atomically before executing
reclaimed = update idempotency
  set state = 'in_progress', expires_at = now() + interval '24 hours'
  where scope = :scope and key = :key
    and (state = 'failed' or expires_at < now())
  returning id;
if (!reclaimed) return problem(409, retryAfter)  -- another retry won the race

try { result = executeOnce(); storeCompleted(key, fingerprint, result); return result }
catch (error) { markFailedOrRelease(key); throw error }
```

Store only what replay needs, encrypt sensitive responses, set retention and clean up expired rows. Never cache `5xx`; a crash after the side effect but before the record is stored still needs a business unique constraint. Validate key format; low-entropy keys enable guessing.

## Error envelope

Use RFC 9457 `application/problem+json` for application and framework errors.

```json
{ "type": "https://api.example.com/problems/validation", "title": "Request validation failed",
  "status": 422, "detail": "One or more fields are invalid.", "instance": "/v1/invoices",
  "code": "validation_failed", "trace_id": "01J...",
  "errors": [{ "pointer": "/customer_id", "code": "required", "detail": "customer_id is required" }] }
```

`type` identifies the problem class, `title` is stable, `detail` describes this occurrence, and `instance` identifies the request; extensions are allowed. Do not echo the request, secrets or internal identifiers; map framework `404`, `405`, `413` and `429` here.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022; RFC 9111, *HTTP Caching*, June 2022; RFC 9457, *Problem Details for HTTP APIs*, July 2023; RFC 6585, *Additional HTTP Status Codes*, April 2012 — accessed 2026-12-07.
- RFC 8288, *Web Linking*, October 2017; RFC 6265, *HTTP State Management Mechanism*, April 2011 — accessed 2026-12-07.
- WHATWG, *Fetch Standard*, CORS protocol, living standard. https://fetch.spec.whatwg.org/ — accessed 2026-12-07.
- IETF HTTPAPI, *Idempotency-Key HTTP Header Field*, draft-ietf-httpapi-idempotency-key-header-09, 2026-11-21 — draft, accessed 2026-12-07.
- OWASP, *API Security Top 10*, 2023; Gluck et al., *BREACH*, 2013 — accessed 2026-12-07.
