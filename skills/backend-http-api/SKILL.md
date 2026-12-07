---
name: backend-http-api
description: "Implement and review server-side HTTP mechanics: method and status mapping, representation headers, content negotiation, CORS, cookies, compression, streaming, request limits, pagination mechanics, problem-details serialization and idempotency enforcement. Use when handlers return the wrong status or headers, CORS or cookies fail, responses buffer, payloads exceed limits, cursors skip rows, retries duplicate writes, or the implemented contract drifts from the API design. Contract design and resource modelling belong to api-design-rest."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: backend
  category: backend
  kind: capability
---

# Backend HTTP API implementation

## Purpose and activation

Make the server behave the way its HTTP contract says it does. Given resources and a contract chosen elsewhere, this skill owns the mechanics that clients actually observe: the method and status returned, the headers and validators, representation negotiation, CORS and cookie behaviour, compression and streaming, request limits, pagination and error-envelope serialization, and idempotency enforcement. The deliverable is a handler layer with an explicit response matrix, bounded inputs, replay-safe writes and HTTP-level tests.

Activate when:

- A handler returns `200` for creation, `500` for validation, or a body on `204` and `304`.
- `Location`, `ETag`, `Allow`, `Retry-After`, `Vary` or `Cache-Control` is missing or wrong.
- A browser preflight fails, credentials are dropped, or a cookie is not stored or sent.
- A response buffers a large export or event stream instead of streaming it.
- A reverse proxy and the application disagree about body size, timeouts or headers.
- Cursor pagination duplicates or skips rows, or a client can forge a cursor.
- A retried `POST` creates a duplicate because idempotency was never enforced.
- A framework-generated `404`, `405` or `413` uses a different body than the application error envelope.
- Compression, decompression or range handling creates a security or correctness problem.

The question belongs here when the contract is already chosen and the problem is **how the server emits or accepts HTTP**. If the task is choosing resources, operations, status policy, pagination style or versioning policy, use `api-design-rest` and `api-design-versioning`; this skill implements their decisions.

## When not to use

- **Resource naming, operation modelling, status policy, pagination strategy or error-schema design.** Use `api-design-rest`; this skill implements the selected contract.
- **Breaking-change policy, version identifiers and deprecation timelines.** Use `api-design-versioning`; this skill emits `Deprecation` and `Sunset` headers once the policy exists.
- **Request schema design, coercion, unknown-field policy and output allowlists.** Use `backend-validation`; this skill decides where limits run and serializes the response.
- **Transaction boundaries, idempotency-record ownership and domain error mapping.** Use `backend-business-logic`; this skill enforces the HTTP replay behaviour.
- **Timeouts, retry budgets, circuit breakers and graceful shutdown.** Use `backend-resilience`; this skill sets response-visible headers and streaming behaviour.
- **Process model, module boundaries and dependency direction.** Use `backend-architecture`.
- **Session design, CSRF policy and authorization rules.** Use `authentication` (planned), `authentication-sessions` (planned) and `security-web-security` (planned); this skill applies the cookie and CORS mechanics.
- **GraphQL, gRPC or webhook contract design.** Use the matching `api-design-*` skill; this skill covers HTTP/1.1 and HTTP/2 response mechanics.

## Project discovery

Record evidence before changing handlers.

| Area | Evidence to collect |
|---|---|
| Runtime and edge | Language and framework versions; HTTP server; reverse proxy, CDN and load balancer; which layer sets limits, timeouts, compression and CORS. |
| Route inventory | Every route and method, handler location, middleware chain, generated routes, health and admin endpoints. |
| Current contract | Documented statuses and headers, OpenAPI or equivalent, generated clients, deployed client versions that cannot change. |
| Representations | JSON serializer, date and money format, null policy, content types, versioning mechanism, field selection. |
| Validators and caching | `ETag`/`Last-Modified` support, `Cache-Control`, `Vary`, CDN rules, conditional-write support. |
| Identity and browser | Auth mechanism, cookie attributes, CORS origins, CSRF defence, whether credentials cross origins. |
| Limits | Proxy and application body/header limits, JSON depth, multipart limits, connection and request timeouts, rate limits. |
| Collections | Pagination style, sort keys and tie-breakers, page-size cap, filter allowlist, use of `COUNT(*)`. |
| Idempotency | Whether `Idempotency-Key` exists, its scope, storage, retention, response replay and conflict statuses. |
| Observability | Request IDs, access-log format, error reporting, metrics for status class, latency, limit rejections and replays. |
| Acceptance | The status/header matrix, duplicate-retry outcome, limit rejections, pagination invariants and streaming evidence that prove completion. |

## Workflow

1. **Trace one request end to end.** Client → CDN/proxy → framework → middleware → handler → serializer → response. Note which layer owns each limit, header and rewrite; duplicate ownership is a defect.
2. **Write the response matrix before code.** For each method and path record success status, body or no body, error statuses, `Location`, validators, cacheability, rate-limit behaviour and idempotency. Reuse the contract from `api-design-rest`; do not re-litigate it in the handler.
3. **Map methods to effects.** `GET`, `HEAD`, `OPTIONS` and `TRACE` are safe; `PUT` and `DELETE` are idempotent; `POST` and `PATCH` are not. Never put a state change in `GET`, and do not use `POST` for a read to avoid cache configuration.
4. **Make the representation explicit.** Set `Content-Type` with `charset=utf-8` where applicable, serialize timestamps as offset-aware RFC 3339, keep identifiers as strings, define null versus absent, and emit `application/problem+json` for errors.
5. **Set headers from the contract.** Add `Location` on `201`, `Allow` on `405`, `WWW-Authenticate` on `401`, `Retry-After` on `429`/`503`, validators and cache directives on cacheable reads, and `Vary` on every response that depends on a request header.
6. **Configure browser boundaries deliberately.** Allowlist origins; reflect an origin only when credentials are allowed; handle preflight without treating it as authorization; set cookie `Secure`, `HttpOnly`, `SameSite` and scope; add CSRF defence for cookie-authenticated writes.
7. **Choose buffering or streaming by size and latency.** Stream exports, logs and event feeds with backpressure and disconnect handling. Compress only suitable types, keep `Vary: Accept-Encoding`, and avoid compressing secrets mixed with attacker-controlled input.
8. **Enforce limits before parsing.** Set body, header, URI, multipart, depth, rate and timeout limits at the proxy and the application. Reject early with the correct status; a limit enforced only after a full parse is not a memory protection.
9. **Implement pagination mechanics.** Cap `limit`, use an opaque and validated cursor, order by a unique tie-breaker, bind the cursor to the filter and sort, and return `Link` or an equivalent next-page field.
10. **Enforce idempotency atomically.** Claim the key with a unique constraint, store a request fingerprint and the terminal response, replay on duplicate, reject a different payload, and answer `409` while the first request is in progress.
11. **Verify at the HTTP layer.** Exercise statuses, headers, preflight, cookies, conditional requests, limits, streaming, pagination boundaries and duplicate retries with `curl -i` or an HTTP test client. Record what was not exercised.

### Status implementation matrix

| Outcome | Status | Implementation detail |
|---|---|---|
| Resource created | `201 Created` | `Location` points at the new resource; body is the representation if returned. |
| Work accepted | `202 Accepted` | Return a status resource or documented polling location; do not imply completion. |
| Success with no body | `204 No Content` | No content and no body; do not rely on a serializer that writes `null`. |
| Partial content | `206 Partial Content` | Correct `Content-Range`; disable transforms that break ranges. |
| Not modified | `304 Not Modified` | No body; repeat the validators and cache headers a `200` would carry. |
| Malformed request | `400 Bad Request` | Parse failure, bad cursor or invalid syntax; do not use it for field-level validation. |
| Not authenticated | `401 Unauthorized` | Include `WWW-Authenticate`; do not reveal whether an account exists. |
| Authenticated but refused | `403 Forbidden` | Or `404` where the contract deliberately hides object existence. |
| Method not allowed | `405 Method Not Allowed` | Include `Allow`; `OPTIONS` must agree with it. |
| Not acceptable / unsupported | `406` / `415` | `406` for no acceptable response type; `415` for an unsupported request media type. |
| State conflict | `409 Conflict` | Concurrent edit, duplicate in-progress request or business-state conflict. |
| Too large | `413 Content Too Large` | Reject before parsing where the edge supports it. |
| Semantic validation failure | `422 Unprocessable Content` | Syntactically valid but invalid fields; keep the body in the problem envelope. |
| Precondition failed | `412` / `428` | `412` for a failed `If-Match`; `428` when the write requires a precondition. |
| Rate limited | `429 Too Many Requests` | Include `Retry-After`; document the limit headers actually emitted. |
| Server fault | `500` / `502` / `503` / `504` | Do not leak internals; use `Retry-After` only when retry is plausible. |

### Header matrix

| Header | Emit when | Common mistake |
|---|---|---|
| `Location` | `201`, `202`, redirects | Relative or internal-only URL; missing on create. |
| `Content-Type` | Every body | Missing charset; HTML error page for JSON API. |
| `Content-Length` / `Transfer-Encoding` | One of them, never both | Framing both; manual length on a stream. |
| `ETag` / `Last-Modified` | Cacheable or conditionally writable resource | Weak validator used for `If-Match`. |
| `Cache-Control` / `Vary` | Cacheable or identity-dependent response | Public caching of authenticated data; missing `Vary: Origin`/`Accept-Encoding`. |
| `Allow` | `405`, `OPTIONS` | List disagrees with implemented methods. |
| `Retry-After` | `429`, `503`, some `202` | Missing, or a date without a timezone. |
| `WWW-Authenticate` | `401` | Custom error body without the challenge. |
| `Access-Control-*` | Cross-origin response and preflight | Wildcard origin with credentials. |
| `Set-Cookie` | Session or preference cookie | Missing `Secure`/`HttpOnly`/`SameSite`; wrong scope. |
| `Content-Encoding` | Compressed response | Compression without `Vary`; compressing secrets. |
| `Content-Disposition` | Download or user content | Inline rendering of untrusted types. |
| `Deprecation` / `Sunset` / `Link` | Deprecated endpoint with an approved policy | Announcing a date with no migration path. |

## Correctness, security and operations

- **Correctness.** The status, body and headers must agree. `HEAD` returns the same headers as `GET` without a body. `204` and `304` carry no content. `If-None-Match` uses weak comparison; `If-Match` uses strong comparison. `304` repeats `ETag`, `Cache-Control` and `Vary`. A `201` `Location` must resolve to the created resource for the same caller. `Content-Length` must match the bytes actually sent; never frame a stream with both length and chunking.
- **Security.** CORS is a browser read/write permission, not authentication or authorization; the handler still authorizes every request. `Access-Control-Allow-Origin: *` is invalid with credentials and must not be combined with them. Echo an allowlisted origin, add `Vary: Origin`, and expose only the headers clients need. Use CSRF defence for cookie-authenticated writes; `SameSite` reduces but does not remove the need. Prefer `__Host-` cookies, `Secure`, `HttpOnly` and a narrow `Path`; never store secrets in cookies. Reject CRLF in header values. Do not compress responses that mix a secret with attacker-controlled input; compression side channels are real. Do not trust client `X-Forwarded-*` unless the proxy strips and sets them. Reject ambiguous request framing at the edge and let the server reject `Content-Length` plus `Transfer-Encoding`. Error bodies must not expose stack traces, SQL, hostnames or object existence beyond policy.
- **Performance.** Prefer `304` over resending an unchanged representation. Stream large bodies with backpressure instead of buffering; release resources on client disconnect. Compress text-like types at a sane level, skip already-compressed media, and measure before raising CPU cost. Cap page size and avoid unconditional `COUNT(*)` on large tables. Keep handler work off the acknowledgement path where the contract allows `202`. Set per-route timeouts and connection limits.
- **Operability.** Log request ID, route template, method, status, duration and safe identifiers; never log authorization headers, cookies or full bodies. Emit metrics by status class, route and limit-rejection reason. Keep proxy and application limits in one reviewed configuration; drift produces confusing `413` behaviour. Make deprecation headers and rate-limit headers part of the documented contract. Drain connections on deploy and close streams cleanly.
- **Version-dependent advice.** HTTP/2 and HTTP/3 framing, compression defaults, cookie-prefix enforcement, CORS behaviour, proxy header handling and framework serializer defaults vary by server, framework and CDN version. Confirm the deployed versions before naming a default or an API.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Status misuse | Gateway and client treat a failure as success | Apply the matrix; add one test per status path. |
| Body on `204`/`304` | Client or proxy hangs or corrupts the next response | Suppress the serializer; assert an empty body and correct framing. |
| Missing `Location` | Client cannot find the created resource | Build it from the canonical public base URL, not an internal host. |
| CORS wildcard with credentials | Browser rejects the response | Reflect an allowlisted origin and set `Vary: Origin`. |
| Preflight treated as auth | Unauthorized cross-origin write succeeds after preflight | Authorize the actual request; preflight is not a security check. |
| Cookie not sent | Login loop or lost session | Check `Secure`, `SameSite`, `Domain`, `Path`, expiry and scheme. |
| Cache leak | Another user or tenant sees a response | `private`/`no-store`, correct `Vary`, identity-scoped keys. |
| Compression side channel | Secret-dependent response size leaks | Disable compression for sensitive mixed content or add masking. |
| Decompression bomb | Memory or CPU exhaustion before validation | Bound decompressed size and reject unsupported encodings. |
| Unbounded body | Memory spike, timeout or process restart | Enforce body, header and rate limits at proxy and application. |
| Unstable pagination | Duplicate or skipped rows between pages | Unique tie-breaker, opaque cursor, and cursor validation. |
| Forged or stale cursor | Data leak or confusing `500` | Sign/encrypt, bind to filter and sort, return `400` on decode failure. |
| Idempotency race | Two concurrent retries both execute | Claim with a unique constraint; return `409` while in progress. |
| Replay of wrong payload | Same key returns another request's result | Store and compare a fingerprint; return `422` on mismatch. |
| Error leakage | Stack, SQL or internal ID in a response | Map exceptions to the problem envelope; log detail server-side. |
| Streaming failure after headers | Status already sent, client sees truncated body | Abort the connection and record the failure; do not append a fake success. |

If the proxy, CDN or framework cannot express a required limit or header, record the gap and choose the nearest safe behaviour. Do not claim a header is enforced when only the application sets it.

## Verification and completion criteria

- **Status matrix:** for each route assert success, validation, unauthenticated, forbidden, not found, conflict, precondition, rate limit and dependency failure. Assert the body code and `Content-Type`, not only the status.
- **Header inspection:** `curl -sS -D - -o /dev/null <url>` and confirm `Location`, `Content-Type`, `Cache-Control`, `Vary`, `ETag`, `Allow` and `Retry-After` where the contract requires them.
- **Conditional requests:** read with `If-None-Match`, expect `304` and no body; write with a stale `If-Match`, expect `412`; retry with the current validator, expect success.
- **CORS:** send a preflight with an allowed and a disallowed origin, with and without credentials; assert the exact allow origin, methods, headers and exposed headers. Send the actual request; authorization must still apply.
- **Cookies:** inspect `Set-Cookie` for `Secure`, `HttpOnly`, `SameSite`, `Path`, expiry and prefix rules; confirm the cookie is absent after logout and not sent cross-site where forbidden.
- **Idempotency:** send the same key and body twice; assert one effect and a replayed response. Send the same key with a different body; assert `422`. Send concurrently; assert one execution and `409` only while the original is still in progress, or a bounded wait followed by replay.
- **Pagination:** page through data with duplicate sort values; assert no duplicate or missing IDs. Tamper with the cursor and change filters; assert `400`. Request above the cap; assert the documented clamp or `400`.
- **Limits:** send oversized body, header and multipart payloads through the real edge; assert the correct status and that the application never parsed the body. Send a compressed body above the decompressed limit.
- **Streaming and compression:** confirm chunked delivery, early flush, heartbeats where needed, compression negotiation and correct framing: chunked transfer for unknown length, and no conflicting `Content-Length` and `Transfer-Encoding`. Disconnect mid-stream and assert resource cleanup.
- **Evidence:** record the command, environment, status matrix and anything not exercised. Never claim a check ran when it did not.

Complete when every route has a tested response matrix, browser boundaries are explicit, limits run before parsing, pagination is stable and tamper-resistant, retries are replay-safe, and streaming and error paths behave under failure.

## Related first-party skills

Load only what the task needs. Planned skills are marked `(planned)`; when one is unavailable, apply this skill's method and record the gap.

| Skill | Load when | Boundary |
|---|---|---|
| `api-design-rest` | Resource model, status policy, pagination style or error schema is still open | This skill implements the chosen contract. |
| `api-design-versioning` | Compatibility policy, version mechanism or deprecation timeline is unresolved | This skill emits the agreed headers. |
| `backend-validation` | Schema strictness, coercion, limits or output allowlists are the main question | This skill places limits and serializes responses. |
| `backend-business-logic` | Idempotency records, transactions or domain error mapping are unresolved | This skill owns HTTP replay behaviour. |
| `backend-architecture` | Handler placement, layering or module direction is the issue | This skill stays inside the request path. |
| `backend-resilience` | Timeouts, retries, circuit breaking or shutdown dominate | This skill sets response-visible behaviour. |
| `backend-performance` | Measured latency, throughput or payload size is the problem | This skill supplies HTTP-level levers. |
| `backend-testing` | An HTTP/contract test harness must be built | This skill names the scenarios. |
| `security` | CORS, cookies, framing, compression or leakage crosses a trust boundary | Security owns the control decision. |
| `security-web-security` (planned) | CSRF, browser policy or transport hardening dominates | This skill applies the mechanics. |
| `authentication-sessions` (planned) | Session lifetime, rotation or cookie policy is open | This skill sets cookie attributes only. |
| `observability` (planned), `observability-logging` (planned) | Request IDs, metrics or log redaction are missing | This skill names the signals. |
| `database` | Cursor ordering, tie-breakers or count cost depends on the store | This skill owns the HTTP cursor format. |
| `testing` (planned) | Test strategy or a new test level is missing | This skill names the HTTP cases. |

## External recommendations

None. HTTP behaviour follows the standards, the deployed server and the project's contract; no external skill is required or bundled. First-party fallback: this skill and its references, with `api-design-rest` for contract choices and `backend-validation` for input schemas.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022; RFC 9111, *HTTP Caching*, June 2022 — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023; RFC 6585, *Additional HTTP Status Codes*, April 2012 — accessed 2026-12-07.
- RFC 8288, *Web Linking*, October 2017; RFC 8594, *The Sunset HTTP Header Field*, May 2019; RFC 9745, *The Deprecation HTTP Response Header Field*, March 2025 — accessed 2026-12-07.
- RFC 6265, *HTTP State Management Mechanism*, April 2011; WHATWG, *Fetch Standard* (living standard, CORS) — accessed 2026-12-07.
- IETF HTTPAPI, *The Idempotency-Key HTTP Header Field*, draft-ietf-httpapi-idempotency-key-header-09, 2026-11-21 — draft, not a standard; accessed 2026-12-07.
- OWASP, *API Security Top 10*, 2023 edition; *ASVS 5.0.0*, published 2025-05-30 — accessed 2026-12-07.
- MDN, *Set-Cookie* and *CORS* reference pages (living documentation) — accessed 2026-12-07.
- Gluck, Neal Harris and Angelo Prado, *BREACH: Reviving the CRIME Attack*, 2013 — accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Implementation patterns](references/implementation.md) | Building the status/header matrix, negotiation, streaming, CORS, cookies, compression, limits, pagination and idempotency |
| [Failure modes](references/failure-modes.md) | Diagnosing wrong statuses, header drift, CORS/cookie failures, buffering, cursor bugs and duplicate retries |
| [Sources and version notes](references/sources.md) | Confirming which RFC, draft, framework or proxy behaviour applies and recording review evidence |
