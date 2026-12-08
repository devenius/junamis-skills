# Security and limits

## When to load this reference

Load when configuring proxy trust, CORS, security headers, CSRF, rate limiting, body and upload limits, timeouts, or TLS-related behavior for a Fastify service. Load before copying a configuration from another project; the correct controls depend on the topology.

## Start from the topology

Ask, and record the answers:

- Where does TLS terminate?
- Which hops are trusted, and can a client reach the Fastify process directly?
- Is authentication cookie-based, bearer-token-based, or both?
- Is the API same-origin, cross-origin for known partners, or public?
- Which endpoints accept uploads, and what is the largest legitimate payload?
- Is there a queue, worker or WebSocket path that bypasses the HTTP edge?
- Which controls are already provided by a gateway, service mesh or CDN?

A control configured twice can conflict; a control assumed to exist at another layer can be absent.

## Proxy trust

Fastify's `trustProxy` defaults to `false`. When enabled, `request.ip`, `request.ips`, `request.host` and `request.protocol` are derived from forwarding headers.

| Value | Meaning | Risk |
|---|---|---|
| `false` | Ignore forwarding headers | Behind a proxy, all clients look like the proxy |
| `true` | Trust every hop | A direct client can spoof `X-Forwarded-For`, `X-Forwarded-Proto` and `X-Forwarded-Host` |
| IP/CIDR string or array | Trust only those proxies | Preferred when the ranges are stable |
| Number of hops | Hop-count-only trust | Fastify 5 disables numeric hop-count trust because it cannot validate the immediate peer |
| Function | Validate address and hop | Most precise; must reject unexpected peers |

Rules:

- Enabling `trustProxy` does not make forwarded values trustworthy by itself. The immediate peer must be a proxy you control.
- Do not use `request.ip` for authorization or rate limiting unless the chain is validated.
- Multiple `X-Forwarded-Host` or `X-Forwarded-Proto` headers use the last value for host and protocol derivation; do not build security decisions on ambiguous input.
- Test from a direct connection and through the real proxy. A local test that bypasses the proxy proves nothing about production.

## CORS

- Allowlist explicit origins for credentialed requests. A wildcard origin cannot be combined with credentials.
- Reflect only origins that match an exact or reviewed pattern; do not echo arbitrary `Origin` values.
- Decide methods, allowed headers, exposed headers and preflight cache time deliberately.
- CORS is a browser control, not authentication. It does not stop a server-side client or a confused deputy.
- If the API is same-origin, CORS may not be needed at all. Adding it increases surface.

## Security headers

Configure headers at one layer and verify the result end to end. Typical controls:

- `Content-Security-Policy` for HTML responses; a JSON API usually needs a restrictive default rather than a page policy.
- `Strict-Transport-Security` only after HTTPS is confirmed for the host and subdomains.
- `X-Content-Type-Options: nosniff`.
- Frame protection via CSP `frame-ancestors` or the legacy header.
- `Referrer-Policy`.
- Permissions policy for browser features the product does not use.

A copied CSP that allows `unsafe-inline` or a broad script source may break the security property it was meant to add. Align it with the frontend skill and the actual asset origins.

## CSRF

CSRF matters when the browser automatically attaches credentials (cookies) to a state-changing request.

- Use a token-based mechanism, a strict `SameSite` cookie policy, or both, according to the authentication design.
- Do not add CSRF tokens to bearer-token APIs that are not cookie-authenticated; they add complexity without the same threat model.
- Ensure state-changing operations are not reachable by `GET`.
- Verify `Origin`/`Referer` where the framework or proxy supports it as defense in depth.
- Test a cross-origin form post against a cookie-authenticated endpoint.

## Rate limiting

- Use a shared store (Redis or the platform's equivalent) when more than one instance serves traffic. In-memory counters multiply the effective limit by replica count.
- Key on a value that cannot be spoofed: validated client IP behind a trusted proxy, API key, user ID or tenant. A raw header is attacker-controlled.
- Set different limits for authentication, write and read paths. A global limit is a blunt instrument.
- Return the documented status and retry hint; do not leak whether an account exists.
- Exempt health probes carefully, or they consume the limit or reveal the exemption.
- A rate limit is not a substitute for authentication or for bounding expensive work.

## Body and upload limits

- Fastify's default `bodyLimit` is 1 MiB. Do not remove it globally to accommodate one upload.
- Raise the limit per route and, for multipart, configure the multipart parser's own limits: file size, field count, field size and parts.
- Validate content type and extension, but do not trust either as proof of safety.
- Store uploads outside the application process, with a size cap, a generated name and a malware-scanning decision.
- Reject compressed bodies that expand beyond a bound if the parser supports compression.

## Timeouts

| Option | Layer | Notes |
|---|---|---|
| `connectionTimeout` | Socket inactivity | Default `0` (no timeout) in Fastify 5; set a value when exposed without a proxy |
| `keepAliveTimeout` | Idle HTTP/1 keep-alive | Default 72 s; align with the proxy's idle timeout |
| `requestTimeout` | Receiving the whole request | Default `0`; important against slow-body attacks |
| `handlerTimeout` | Application lifecycle | Sends 503 and aborts `request.signal`; cooperative, handler work may continue |
| `pluginTimeout` | Plugin loading | Default 10 s; a slow plugin fails startup |
| `http2SessionTimeout` | HTTP/2 session | Defaults differ from Node core; verify |

Set timeouts at the layer that owns them. A proxy read timeout shorter than the application timeout can return a gateway error while the handler keeps working.

## TLS and cookies

- Terminate TLS at the edge unless the process is deliberately the TLS endpoint.
- Derive `request.protocol` from a trusted proxy configuration before setting secure cookies or HSTS.
- Set cookies with `Secure`, `HttpOnly`, an appropriate `SameSite` value, a scoped `Path`, and a bounded lifetime.
- Do not put secrets in URLs, logs, error messages or client-readable storage.
- Rotate a credential that may have been logged or exposed; deleting the log line is not enough.

## Verification

- Direct request versus proxied request: compare `request.ip`, `protocol` and rate-limit keys.
- Cross-origin preflight from an allowed and a disallowed origin.
- Cookie-authenticated state change without a CSRF token.
- Oversized JSON body, oversized multipart file, too many multipart parts.
- Slow request body and a handler that exceeds `handlerTimeout`.
- Rate limit across two instances sharing the store.
- Header inspection on HTML, JSON and error responses.

Report the topology, the controls exercised and anything the environment could not test. A configuration review is not a penetration test.

## Sources

- Fastify, *Factory*: `trustProxy`, `bodyLimit`, timeouts, `http2SessionTimeout`, https://fastify.dev/docs/latest/Reference/Server/ — accessed 2026-12-08.
- Fastify, *Routes*: per-route `bodyLimit` and `handlerTimeout`, https://fastify.dev/docs/latest/Reference/Routes/ — accessed 2026-12-08.
- Node.js, *HTTP*: timeouts, headers and request handling, https://nodejs.org/api/http.html — accessed 2026-12-08.
- `@fastify/cors`, `@fastify/helmet`, `@fastify/rate-limit`, `@fastify/csrf-protection` READMEs, https://github.com/fastify — accessed 2026-12-08.
- OWASP, *Cross-Site Request Forgery Prevention Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html — accessed 2026-12-08.
