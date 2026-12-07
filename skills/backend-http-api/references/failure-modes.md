# HTTP failure modes

## When to load this reference

Load when an implemented HTTP endpoint misbehaves: wrong status or headers, failed preflight, lost cookie, buffered stream, oversized request, broken pagination or duplicate retry. Use `implementation.md` to build the behaviour and `api-design-rest` to revisit the contract.

## Triage sequence

1. Reproduce with `curl -sS -D - -o /dev/null` or an HTTP test client; record status, headers and body bytes.
2. Identify the first layer that differs from the contract: client, CDN, proxy, framework, middleware, handler, serializer.
3. Check whether the request even reached the handler; proxy logs and access logs settle this.
4. Compare edge and application configuration for body limits, timeouts, compression, header rewriting and CORS.
5. Fix the smallest layer that owns the behaviour; do not paper over a proxy bug in the handler.
6. Add a regression test at the HTTP level, then re-check headers and body framing.

## Failure table

| Failure | Symptom | Detection | Recovery |
|---|---|---|---|
| Status misuse | Gateway treats failure as success | Contract test per status | Apply the status matrix; assert body code. |
| Body on `204`/`304` | Client hangs or next response corrupts | Inspect raw bytes and `Content-Length` | Suppress serializer; assert empty body. |
| Missing `Location` | Client cannot find created resource | Create request, follow header | Build public URL from trusted base; never internal host. |
| `HEAD` differs from `GET` | Monitoring or cache sees wrong length | Compare headers of both methods | Generate both from one serializer. |
| `Vary` missing | CDN serves wrong language, tenant or encoding | Repeat request with changed `Accept`/`Origin` | Add `Vary` for every response-changing header. |
| Authenticated data cached publicly | Cross-user data exposure | Cache HIT with two identities | `private`/`no-store`; purge the cache. |
| CORS wildcard with credentials | Browser blocks response | Preflight with credentials | Exact origin, `Vary: Origin`, no `*`. |
| Reflected origin | Any site can read authenticated data | Preflight from an unlisted origin | Allowlist origins; reject unknown. |
| Preflight mistaken for auth | Forbidden write succeeds after `OPTIONS` | Send actual request after allowed preflight | Authorize the real request. |
| Cookie not stored | Login loop or anonymous writes | Inspect `Set-Cookie` and storage | Check `Secure`, `SameSite`, `Domain`, `Path`, expiry. |
| Cookie sent cross-site | CSRF exposure | Cross-site form post | `SameSite`, CSRF token, origin check. |
| Compression side channel | Response size reveals a secret | Compare sizes with controlled input | Disable compression or mask secret responses. |
| Decompression bomb | Memory/CPU exhaustion before validation | Send highly compressed payload | Cap decompressed size; `413`; reject unknown encoding. |
| Unbounded body | Memory spike, timeout, restart | Oversized request through the real edge | Body/header/rate limits at proxy and app. |
| Proxy buffers a stream | SSE arrives in one chunk or times out | Time first byte and chunk arrival | Disable buffering; flush; raise idle timeout. |
| Stream failure after headers | Truncated body looks successful | Disconnect mid-stream; inspect logs | Abort connection; never append a success marker. |
| Wrong framing | Smuggling or truncated request | Send both `Content-Length` and `Transfer-Encoding` | Reject ambiguous framing at the edge. |
| Unstable pagination | Duplicate or missing rows | Page over equal sort values | Unique tie-breaker and stable cursor. |
| Forged or stale cursor | `500`, data leak or wrong page | Tamper with cursor; change filters | Sign, bind and validate; return `400`. |
| Idempotency race | Two retries both execute | Concurrent identical requests | Atomic claim with unique constraint; `409` in progress. |
| Key reused with new body | Wrong result replayed | Same key, different payload | Store fingerprint; return `422`. |
| `5xx` cached as replay | Retry hides an outage | Force a failure, retry same key | Never store `5xx` as a terminal replay. |
| Error leakage | Stack, SQL, host or account state exposed | Send invalid and unauthorized requests | Problem envelope; log detail server-side. |
| Deprecation without action | Clients keep using a dead endpoint | Inspect `Deprecation`/`Sunset` handling | Publish migration path and monitor old-version traffic. |

## Status and header diagnosis

- A `200` with `{ "success": false }` defeats gateways, retries and client libraries. Map the domain outcome to a real status before serializing.
- `400` for a missing field is usually `422`; `400` is for malformed syntax, a bad cursor or an unparsable body. Keep the choice consistent across endpoints.
- `401` without `WWW-Authenticate` is incomplete. `403` for a resource whose existence should be hidden should be `404` by policy, but never mix the two arbitrarily.
- `405` without `Allow` is incomplete; `OPTIONS` must return the same set.
- `304` with a body or without the `200` validators breaks caches. `201` without `Location` forces clients to guess.
- Multiple `Location` or `Content-Length` headers, or a `Content-Length` that disagrees with the bytes, indicate a proxy/handler double-write.
- A JSON error served as `text/html` or a stack trace served as `application/json` is a contract break even when the status is right.

## CORS and cookie diagnosis

- Reproduce the exact origin, method and headers in a preflight; check `Access-Control-Allow-Origin`, `Allow-Credentials`, `Allow-Headers`, `Allow-Methods` and `Max-Age`.
- A wildcard origin with credentials is always a browser failure; so is an allowlist that reflects any origin. Check `Vary: Origin` before blaming the browser cache.
- Cookies: confirm scheme, `Secure`, `SameSite`, `Domain`, `Path`, expiry and `__Host-` rules. Deleting a cookie with different attributes leaves the original in place.
- A cookie-authenticated write needs CSRF defence even when it works from a browser test client.

## Limits, compression and streaming

- Send oversized body and header requests through the real proxy, not directly to the app; otherwise the edge behaviour is unverified.
- Check whether the limit is on compressed or decompressed bytes; a small compressed body can exceed the memory budget after inflation.
- Confirm `Vary: Accept-Encoding`, the chosen encoding and the threshold. A response that changes with `Accept-Encoding` but omits `Vary` can poison caches.
- For streaming, measure time to first byte, chunk cadence, disconnect cleanup and behaviour when the upstream fails after headers. A stream that buffers in production usually means a proxy or framework buffer, not the handler.

## Idempotency diagnosis

Send the same key and body twice, then the same key with a changed byte, then two concurrent requests. Expect: one effect and a replay; `422` for the changed body; `409` or a bounded wait for the concurrent request. Inspect the unique constraint and transaction boundary, not only the handler branch.

## Safe defaults and rollback

- Prefer `private, no-store` over an accidental public cache for authenticated responses.
- Prefer rejecting an unknown origin, method or content type over reflecting it.
- Prefer `413` before parse over truncating or silently accepting a large body.
- Prefer failing the request over streaming a partial success after headers.
- When a fix changes cache, CORS, cookie or limit behaviour, roll it out behind the edge configuration and monitor status classes, cache hits and limit rejections.
- Never run destructive limit or pagination tests against production data; use an isolated environment with the same proxy configuration.

## Reporting template

Record: endpoint and method, observed status/headers/body, expected contract, layer at fault, command used, environment, regression test added, and anything not exercised. If the proxy configuration is unavailable, mark the edge behaviour unverified instead of claiming it works.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 9111, *HTTP Caching*, June 2022. https://www.rfc-editor.org/rfc/rfc9111.html — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-07.
- RFC 6265, *HTTP State Management Mechanism*, April 2011; WHATWG, *Fetch Standard*, CORS, living — accessed 2026-12-07.
- OWASP, *API Security Top 10*, 2023. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
- Gluck, Neal Harris and Angelo Prado, *BREACH: Reviving the CRIME Attack*, 2013 — accessed 2026-12-07.
