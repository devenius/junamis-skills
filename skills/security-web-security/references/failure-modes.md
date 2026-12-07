# Web security failure modes

## When to load this reference

Load this reference when a web control is bypassed, a header does not appear in production, or hardening broke a client.

## Failure table

| Failure | Symptom | Recovery |
|---|---|---|
| Client-side-only validation | The form rejects a payload, but a direct request with the same body succeeds. | Enforce on the server; test the request without the UI. |
| Wrong-context encoding | HTML-escaped data in a JavaScript string, URL or attribute still executes or navigates. | Encode for the actual sink; remove the concatenation. |
| Store-time escaping | Data is escaped on write, then rendered in three contexts or double-encoded. | Store raw, encode at each output, and migrate existing rows with a tested plan. |
| Denylist sanitizer | Removing `<script>` leaves `onerror`, `srcdoc`, `javascript:` or an SVG payload. | Allowlist tags, attributes and schemes; use a maintained sanitizer. |
| Permissive rich text | The sanitizer allows `style`, `svg`, `iframe` or event handlers "for formatting". | Remove them, isolate the render origin, and re-test every allowed element. |
| DOM XSS | Server-rendered HTML is clean, but client code assigns a URL fragment to `innerHTML`. | Trace DOM sinks; use text nodes or a sanitizer; add CSP as depth. |
| `SameSite` assumed sufficient | A state-changing `GET`, a top-level navigation or a browser exception still sends the cookie. | Add a token and Origin or Fetch Metadata checks for writes. |
| Double-submit without binding | An attacker can set or predict the cookie value. | Sign or bind the token to the session; do not accept a bare duplicated value. |
| SSRF hostname blocklist | Decimal, octal, IPv6-mapped, userinfo and redirect forms reach internal services. | Resolve and pin addresses, allowlist destinations, validate every redirect, enforce egress. |
| DNS rebinding | A name resolves public during validation and private during connection. | Connect to the validated address; re-check the peer; block at the network layer. |
| Redirect chain bypass | The first host is allowed, the redirect target is not. | Disable or manually validate every hop with the same rules. |
| Open redirect | `returnUrl` accepts `//evil.example`, `/\evil.example` or an absolute URL. | Allowlist relative paths or exact hosts; reject scheme-relative and backslash forms. |
| SQL string building | A value is concatenated into a query, or an identifier is bound as a parameter. | Bind values, allowlist identifiers and sort directions. |
| NoSQL operator injection | A JSON body with `$ne` or `$where` changes the query. | Reject operator keys and dotted paths; use typed query objects. |
| Shell interpolation | A filename or argument reaches `sh -c` and metacharacters execute. | Use an argument array, no shell, a fixed executable and argument allowlists. |
| Template injection | A "custom format" feature evaluates user syntax as code. | Do not compile untrusted templates; use data-only substitution or a sandbox. |
| Path traversal | Encoded `..`, double encoding, null bytes or an archive entry escapes the base directory. | Decode once, normalize, resolve, verify the base prefix, reject symlinks. |
| Unsafe upload serving | An HTML or SVG upload executes on the application origin. | Separate origin, attachment disposition, `nosniff`, sanitize or re-encode, sandbox previews. |
| Archive bomb | A small upload expands to gigabytes or thousands of entries. | Cap entries, total and per-entry size, ratio, nesting and time before extraction. |
| Insecure deserialization | Untrusted YAML, pickle or native object data executes code. | Data-only formats, schema validation, safe loader, no native object graphs. |
| XXE | An XML parser resolves an external entity or reads a local file. | Disable DTDs and external entities; cap expansion. |
| Report-only CSP forever | Reports accumulate, but no policy is enforced. | Set an enforcement date, remove inline sources, track exceptions with owners. |
| CSP nonce reused | A cached page shares a nonce, or a static nonce is embedded in the bundle. | Generate per response; do not cache HTML containing a nonce in a shared cache. |
| Header stripped at the edge | Source sets CSP/HSTS; the deployed response lacks it or has a weaker value. | Inspect the effective response at the CDN or proxy; fix the rewrite or move the header. |
| CORS wildcard with credentials | Browser rejects the response, or the team reflects any origin to "fix" it. | Allowlist exact origins and `Vary: Origin`; keep authorization server-side. |
| Caching authenticated data | A CDN or shared cache serves one user's response to another. | `private`/`no-store`, correct `Vary`, identity-scoped cache keys, verify at the edge. |
| Framing protection missing | A sensitive action is clickjackable inside an attacker frame. | `frame-ancestors` as a header; legacy `X-Frame-Options` only as fallback. |
| Hardening breaks clients | Payments, SSO, embedded widgets or legacy browsers fail after rollout. | Stage, measure reports, allowlist explicitly, document rollback and exceptions. |
| Scope escalation | A header review becomes active exploitation of a shared environment. | Stop; require written authorization and an isolated target. |
| Unsafe evidence | Tokens, cookies, personal data or live payloads appear in a ticket or report. | Redact, rotate exposed credentials, keep the minimum proof. |

## Bypass patterns to test

| Control | Payloads and conditions |
|---|---|
| HTML encoding | `<img src=x onerror=...>`, quotes in attributes, backticks, template syntax, malformed nesting, Unicode normalization. |
| URL allowlist | `//host`, `\\host`, `https://allowed@evil`, `%2f%2f`, `%5c`, `javascript:`, `data:`, mixed case schemes, trailing dot, encoded host. |
| SQL parameterization | Quote, comment marker, boolean tautology, stacked statement, identifier and `ORDER BY` injection, wildcard abuse. |
| Shell | `;`, `|`, `&`, `$()`, backticks, newline, leading `-`, Unicode whitespace, argument injection. |
| Path traversal | `../`, `..%2f`, `%252e%252e%252f`, null byte, absolute path, symlink, archive entry name. |
| SSRF | Loopback, private, link-local, metadata, decimal/octal/hex IPv4, IPv6-mapped, userinfo, redirect chain, rebinding. |
| CSRF | Cross-origin form, `text/plain` body, simple request, top-level `GET`, login flow, WebSocket handshake. |

Run these in a non-production environment with synthetic data. Do not send destructive or high-volume payloads to production or a shared staging service.

## Edge and deployment checks

Configuration in source is not the deployed control. Check all of these:

1. The response from the public hostname and every alias or preview domain, not only the application port.
2. CDN, reverse proxy, WAF and service-worker behavior: add, strip, rewrite, duplicate or cache.
3. Redirects from HTTP to HTTPS and apex to `www`, error pages, API responses and static assets.
4. Multiple environments and the actual `Set-Cookie` for login, refresh, logout and cross-site flows.

## Compatibility and rollout

- Inventory inline scripts, dynamic evaluation, third-party tags, payment frames, SSO returns and embedded widgets before enforcing CSP or `SameSite=Strict`.
- Use report-only and staging, then canary by route or cohort.
- Give every exception an owner, a reason and an expiry; prefer a narrow host or route exception over a global relaxation.
- Keep rollback ready and measure the allowed path as carefully as the denied path. A change that breaks checkout will be reverted.

## Evidence and reporting

When reporting a gap, include the sink, the source, the control that should apply, the observed behavior and the environment. Redact secrets, cookies, personal data and live payloads; rotate any exposed credential.

Distinguish:

- **Verified:** you observed the behavior with a named request and response in a named environment.
- **Inferred:** the code path suggests it, but you did not execute it.
- **Unverified:** the environment, browser or edge could not be tested.

Never claim a scanner, browser test or exploit ran when it did not.

## Sources

- OWASP, *Cross Site Scripting Prevention Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Cross-Site Request Forgery Prevention Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Server Side Request Forgery Prevention Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Content Security Policy Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html — accessed 2026-12-07.
- MITRE, *CWE-79*, *CWE-89*, *CWE-352* and *CWE-918* — current entries; accessed 2026-12-07.
