# Browser and transport

## When to load this reference

Load when configuring CORS, CSRF, cookies, trusted hosts, proxy headers, security headers, body limits or rate limits for a FastAPI service, or when a browser client works locally and fails behind the real edge. Token and policy design are in [authentication](authentication.md) and [authorization guards](authorization-guards.md); front-end controls belong to `frontend-security`.

## CORS

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://app.example.com"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
    max_age=600,
)
```

| Setting | Behavior | Guidance |
|---|---|---|
| `allow_origins` | Exact origins allowed | List them; `["*"]` cannot be combined with credentials |
| `allow_origin_regex` | Pattern match | Anchor the pattern; a loose regex is a wildcard |
| `allow_credentials` | Permits cookies and credentialed requests | Requires explicit origins, methods and headers |
| `allow_methods` | Methods allowed cross-origin | Default is `["GET"]`; list what the API serves |
| `allow_headers` | Request headers allowed | Default is `[]`; simple headers are always allowed |
| `expose_headers` | Response headers readable by the browser | Expose `Location`, `ETag`, rate-limit hints only if needed |
| `max_age` | Preflight cache seconds | Default 600; longer reduces preflights but slows policy changes |

CORS is a browser read/write gate, not authentication and not CSRF protection. A request from a disallowed origin can still reach the server; the browser blocks the response. Server-side authorization must stand on its own.

## CSRF

CSRF matters when the browser automatically attaches a credential (cookie, HTTP auth) to a state-changing request. Bearer tokens held in JavaScript are not attached automatically, which removes classic CSRF but introduces XSS exposure.

| Defense | Use | Limitation |
|---|---|---|
| Synchronizer token | Session stores a random token; form/header echoes it | Requires session storage and per-request validation |
| Double-submit cookie | Random value in a cookie and a header/body field | Subdomain attacker can set cookies; bind or sign the value |
| `SameSite=Lax`/`Strict` | Blocks most cross-site sends | Not universal across clients; not a token check |
| Origin/Referer check | Reject unexpected origins | Proxies and privacy tools can omit the header |
| Strict JSON content type | FastAPI 0.132.0+ rejects JSON without a JSON `Content-Type`, blocking simple form CSRF against JSON endpoints | Does not protect form posts or misconfigured clients |

Use a token defense for cookie-authenticated writes, plus `SameSite` as defense in depth. Do not rely on CORS: a form post is not subject to CORS preflight.

## Cookies

| Attribute | Production value | Notes |
|---|---|---|
| `HttpOnly` | On | JavaScript cannot read the cookie |
| `Secure` | On | Requires HTTPS; set behind a trusted proxy only |
| `SameSite` | `Lax` or `Strict` | `None` requires `Secure` and enables cross-site sending |
| `Path` | Narrow | Avoid `/` when the session is only for `/app` |
| `Domain` | Omit | Host-only is safer than a parent domain |
| `Max-Age` | Short | Rotate and revoke; idle timeout is a session policy |

Set cookies on the response object; do not hand-build a `Set-Cookie` string. If the service is behind TLS termination, verify the proxy sets `X-Forwarded-Proto` and that Uvicorn trusts only that proxy before relying on `request.url.scheme`.

## Trusted hosts

```python
from fastapi.middleware.trustedhost import TrustedHostMiddleware

app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=["api.example.com", "*.example.com"],
)
```

- Reject unknown `Host` values with 400; this blocks host-header poisoning and cache confusion.
- `allowed_hosts=["*"]` disables the check. Do not use it in production.
- `www_redirect` defaults to `True` in the installed Starlette; set it deliberately when the API has no www host.
- IPv6 hosts use bracketed notation, for example `["[::1]"]`.
- The proxy must preserve the original `Host`; a proxy that rewrites it to an internal name makes the middleware useless or blocks valid traffic.

## Proxy headers

Uvicorn enables proxy-header handling by default but trusts only the addresses in `forwarded-allow-ips` (default `127.0.0.1` and `::1`). Behind a load balancer:

- Set `--forwarded-allow-ips` to the proxy addresses or network, never `*`, unless the network is fully trusted.
- Strip client-supplied `X-Forwarded-For`, `X-Forwarded-Proto` and `X-Forwarded-Host` at the edge.
- Use `root_path` only for a real path prefix; it changes generated URLs and OpenAPI servers.
- Rate limits and audit logs keyed on `request.client.host` depend on this trust chain. A spoofed header becomes a spoofed identity.

## Security headers

| Header | Value | Scope |
|---|---|---|
| `Strict-Transport-Security` | `max-age=...; includeSubDomains` | Only after HTTPS works for every subdomain |
| `X-Content-Type-Options` | `nosniff` | All responses |
| `Referrer-Policy` | `no-referrer` or `strict-origin-when-cross-origin` | All responses |
| `Content-Security-Policy` | Restrictive policy | HTML and docs; JSON APIs usually need little |
| `Permissions-Policy` | Disable unused features | HTML surfaces |
| `Cache-Control` | `no-store` on authenticated responses | Prevents shared caching of private data |
| `Cross-Origin-Opener-Policy` | `same-origin` | Browser apps that open windows |

Add headers in one middleware or at the edge, not in each handler. Verify the deployed response, because a proxy can strip or duplicate them.

## Rate limits and abuse

| Control | Key | Storage | Response |
|---|---|---|---|
| General API limit | Identity or IP | Shared store (for example Redis) | 429 plus `Retry-After` |
| Login limit | Username plus IP | Shared store, longer window | 429 or generic invalid-credentials |
| Expensive operation | Identity plus route | Shared store or queue | 429 or 202 with a job |
| Body size | Route | In-process limit | 413 |
| Connection concurrency | Worker | Server or proxy | 503 or queue |

- In-process counters multiply by worker and reset on deploy; use shared storage for any limit that matters.
- Trust the client IP only through the proxy chain described above.
- Do not reveal whether an account exists; a login limit response should be indistinguishable from a wrong password where the product requires it.
- Rate limits are not a substitute for authentication or authorization; they bound abuse, not access.

## Body limits

- `max_body_size` on the app, router or operation (FastAPI 0.164.0+) returns 413 when the read exceeds the limit.
- `form_limits` bounds field count, file count and part size; parser violations return 400.
- Middleware that reads the body applies the app-level limit before routing; set the app limit high enough for the largest legitimate upload and enforce smaller limits per operation.
- A body limit protects memory and parsing cost, not content safety; validation and authorization still apply.

## Docs and OpenAPI exposure

- `/docs`, `/redoc` and `/openapi.json` describe the entire surface, including internal operations.
- Disabling them (`docs_url=None`, `redoc_url=None`, `openapi_url=None`) reduces disclosure but is not access control.
- If docs must exist in production, protect them at the edge with the same identity and network policy as an admin surface.
- Do not put secrets, internal hostnames or tenant identifiers in descriptions or examples.

## Checklist

- [ ] CORS origins, methods and headers are explicit; no wildcard with credentials.
- [ ] Cookie-authenticated writes have a CSRF defense.
- [ ] Cookie flags match the storage and transport model.
- [ ] Unknown `Host` values are rejected.
- [ ] Proxy headers are trusted only from known addresses.
- [ ] Security headers are set once and verified on the deployed response.
- [ ] Rate limits use shared storage and a trusted client identity.
- [ ] Body and form limits match the largest legitimate request.
- [ ] Docs exposure is deliberate and protected.

## Sources

- FastAPI, *CORS* — `CORSMiddleware` parameters, wildcard and credentials restriction, preflight. https://fastapi.tiangolo.com/tutorial/cors/ — accessed 2026-12-08.
- FastAPI, *Strict Content-Type Checking* — CSRF rationale and the `strict_content_type` default. https://fastapi.tiangolo.com/advanced/strict-content-type/ — accessed 2026-12-08.
- FastAPI, *Request Body Limits* — `max_body_size`, `form_limits`, 413/400. https://fastapi.tiangolo.com/advanced/request-body-limits/ — accessed 2026-12-08.
- Starlette, *Middleware* — `TrustedHostMiddleware`, `HTTPSRedirectMiddleware`, CORS and body limits. https://starlette.dev/middleware/ — accessed 2026-12-08.
- Uvicorn, *Settings* — `--proxy-headers`, `--forwarded-allow-ips`. https://raw.githubusercontent.com/encode/uvicorn/master/docs/settings.md — accessed 2026-12-08.
- OWASP, *CSRF Prevention*, *CORS*, *Secure Headers* and *Logging* Cheat Sheets. https://cheatsheetseries.owasp.org/ — accessed 2026-12-08.
- RFC 6585, *Additional HTTP Status Codes*, April 2012 — 429 and `Retry-After`. https://www.rfc-editor.org/rfc/rfc6585.html — accessed 2026-12-08.
