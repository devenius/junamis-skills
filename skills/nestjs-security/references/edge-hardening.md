# NestJS edge hardening: CORS, CSRF, proxy, cookies and rate limits

## When to load this reference

Load when configuring the HTTP edge of a NestJS service: browser origins, proxy trust, body and upload limits, cookies, CSRF, security headers or throttling. It covers the Nest and adapter configuration; the control decision belongs to `security` and `security-web-security` (planned).

## 1. Control ownership

| Control | Common owner | Nest configuration | Check |
|---|---|---|---|
| TLS termination, HSTS | Proxy/CDN | `useSecurityHeaders()` or Helmet | Header present on the public response |
| CORS | Nest or the gateway, not both | `app.enableCors({ origin: [...] })` | Preflight from allowed and denied origin |
| CSRF | Nest or dedicated middleware | `app.enableCsrfProtection()` or a token scheme | Cross-site write rejected |
| Body/header limits | Proxy and Nest | Body parser / Multer `limits` | Oversized request rejected before parse |
| Client IP | Proxy | `trust proxy` set to the known proxy | Spoofed `X-Forwarded-For` does not change the key |

Duplicate ownership is a defect: two layers setting different origins or limits behave unpredictably.

## 2. CORS

Enable CORS with an explicit `origin` array, `credentials: true` only when cookies or HTTP auth cross origins, and an explicit `methods` list. Never use `origin: true` or a bare `enableCors()` in production.

- Without an `origin` option, CORS answers `*`. That is not an allowlist; an intranet or IP-allowlisted API can then be read from any website.
- Never combine `origin: true` (reflect any origin) with `credentials: true`: any site could send authenticated requests and read the responses.
- List origins explicitly and send `Vary: Origin`. The CORS package does this for dynamic origins; verify it for a custom callback.
- CORS is a browser read permission, not authentication or CSRF protection; the handler still authorizes every request.

## 3. CSRF

Cookie-authenticated state-changing requests need CSRF defence. Bearer-token clients are not vulnerable in the same way because the browser does not attach the token automatically.

Current Nest (12.1+) provides `app.enableCsrfProtection()`. Call it right after `NestFactory.create()`. It accepts `trustedOrigins` (serialized origins for a cross-origin frontend) and `exclude` (exact path and method for webhooks or SAML callbacks). On older majors, use `csrf-csrf` on Express or `@fastify/csrf-protection` on Fastify, with the storage/session plugin registered first. Keep `SameSite` as defence in depth; it reduces but does not replace CSRF protection.

| Behaviour | Detail |
|---|---|
| Safe methods | `GET`, `HEAD`, `OPTIONS` always allowed; their handlers must not change state. |
| Decision input | `Sec-Fetch-Site` (`same-origin`/`none` allowed), otherwise `Origin` must match `Host`. |
| Rejection | `ForbiddenException` → `403`, processed by the global filter. |
| Limitations | CORS origins are not trusted automatically; old browsers fall back to `Origin`/`Host`; WebSocket upgrades are not checked. |

On older Nest versions use the platform middleware (`csrf-csrf` for Express, `@fastify/csrf-protection` for Fastify) with a storage/session plugin registered first. Keep `SameSite` as defence in depth; it reduces but does not replace CSRF protection.

## 4. Security headers

`useSecurityHeaders()` (Nest 12.1+) applies Helmet 8 defaults: CSP, HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer`, CORP/COOP and removes `X-Powered-By`. Call it before `init()`/`listen()`. Configure `strictTransportSecurity`, `referrerPolicy` and `contentSecurityPolicy` explicitly; roll CSP out with `reportOnly: true` before enforcing it.

- A JSON API usually needs a restrictive CSP mainly for documentation or error pages; a browser app needs a reviewed policy with nonces/hashes. `'unsafe-inline'` in `script-src` gives up most XSS protection.
- Swagger UI works with the default policy; GraphiQL and Apollo Sandbox need their CDN origins and inline scripts, preferably only outside production.
- A route can override a header with `@Header()`, for example `Cross-Origin-Resource-Policy: cross-origin` for a public image. With Fastify, register Helmet as a plugin (`@fastify/helmet`), not with `app.use()`.

## 5. Proxy trust

Use the Express/Node form `app.set('trust proxy', 'loopback')` or the Fastify `new FastifyAdapter({ trustProxy: 'loopback' })`. Use the proxy's address or CIDR, never `true`.

- `trust proxy: true` trusts any hop. A client can spoof `X-Forwarded-For`, change `request.ip`, and bypass IP rate limits or audit attribution.
- Fastify 5.12.1+ (installed by `@nestjs/platform-fastify` 12) ignores a numeric hop count: `trustProxy: 1` trusts no proxy, so every client appears as the proxy. Pass an address/range instead; the Node adapter behaves the same way.
- Express `req.ips` is ordered client-first; Fastify `request.ips` is closest-first. A tracker that takes `ips[0]` on Fastify gets the proxy, collapsing all clients into one bucket.
- Preserve `Host` at the proxy so the CSRF `Origin`/`Host` fallback works; `X-Forwarded-Host` is ignored by the built-in check.

## 6. Body and upload limits

| Limit | Layer | Nest mechanism |
|---|---|---|
| JSON/form body size | Proxy and Nest | Body-parser limits; adapter options |
| Multipart file size | Nest | Interceptor `limits.fileSize` rejects during receipt |
| File count/parts | Nest | `maxCount`, `limits.files`, `limits.parts` |
| Timeout | Proxy and Nest | Request timeout, server timeouts, interceptor deadline |

Set the proxy limit at or below the application limit and document both. A route that accepts uploads must set its own limit; in current Nest, route and module `limits` merge key by key, and a function-valued `limits` replaces the module default entirely.

## 7. Cookies

| Attribute | Rule |
|---|---|
| `Secure` | Required outside localhost; HSTS alone does not protect the first request. |
| `HttpOnly` | Session and refresh cookies; never readable by JavaScript. |
| `SameSite` | `Lax` or `Strict` for session cookies; `None` requires `Secure` and a real cross-site need. |
| Scope and lifetime | Narrow `Path`; omit `Domain` unless subdomains must share; `__Host-` for host-only secure cookies; short session lifetime, refresh rotation in `authentication-sessions`. |

Clear a cookie with the same attributes; a mismatch leaves it in place. Never put a bearer token in `localStorage` for a browser app when an `HttpOnly` cookie is viable; never put tokens in URLs, query strings or logs.

## 8. Rate limiting

Configure named sets with `ThrottlerModule.forRoot`, for example 5 requests per second and 100 per 15 minutes, and pass a shared `storage`.

- `@nestjs/throttler` v5 takes `ttl` in milliseconds and named sets; `@Throttle`/`@SkipThrottle` take objects keyed by name. v4 used seconds and positional arguments.
- The built-in storage is in-memory per process. With more than one replica, limits multiply; use a shared atomic store (for example Redis).
- Key by a non-spoofable value: authenticated user id, API key, or a correctly resolved client IP. Do not key only on a header the client controls.
- Apply stricter limits to login, password reset, token exchange, OTP verification and expensive search/export endpoints. A global limit alone is not credential-stuffing protection.
- Current throttlers group IPv6 addresses by a subnet prefix (default 64) so rotating within a subnet does not evade the limit. Verify the installed major and custom tracker.
- Return `429` through the global envelope with `Retry-After`; document the emitted rate-limit headers. Exempt health/readiness probes deliberately.

## 9. Verification

- **CORS and CSRF:** preflight from allowed and denied origins with and without credentials; then send a cross-site `POST` with a valid session cookie and a foreign `Origin`, expecting `403`.
- **Headers, proxy and limits:** inspect a normal, `404`, error and rejected-CSRF response; spoof `X-Forwarded-For`; send oversized body, header and multipart payloads through the real edge and assert `413`/`431` with no handler execution.
- **Throttle and cookies:** exceed the limit across two replicas and assert one shared counter and a `429` with `Retry-After`; inspect every `Set-Cookie` attribute and confirm deletion clears it.

## Sources

- NestJS, *CORS*, *CSRF protection*, *Security headers*, *Rate limiting* — https://docs.nestjs.com/security/cors, https://docs.nestjs.com/security/csrf, https://docs.nestjs.com/security/helmet, https://docs.nestjs.com/security/rate-limiting — accessed 2026-12-07.
- NestJS, *File upload and streaming* — https://docs.nestjs.com/http/file-upload — accessed 2026-12-07.
- `@nestjs/throttler` documentation and changelog — https://github.com/nestjs/throttler — accessed 2026-12-07.
- OWASP, *CSRF Prevention*, *HTTP Security Response Headers*, *Session Management* and *Content Security Policy* cheat sheets — accessed 2026-12-07.
- RFC 6265, *HTTP State Management Mechanism*, April 2011; RFC 9110, *HTTP Semantics*, June 2022; W3C *Fetch Metadata Request Headers* (Working Draft) — accessed 2026-12-07.
