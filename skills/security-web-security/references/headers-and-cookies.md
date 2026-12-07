# Headers and cookies

## When to load this reference

Load this reference when you are choosing or reviewing CSP, HSTS, CORS, cookie attributes, framing protection or cross-origin isolation headers. It gives the baseline, the mechanism and the compatibility question for each control.

## Response header baseline

| Header | Baseline | Primary effect | Do not |
|---|---|---|---|
| `Content-Security-Policy` | Per-route policy with nonces or hashes; `object-src 'none'`, `base-uri 'none'`, explicit `frame-ancestors` | Restricts script, style, frame, image, connect and navigation sources. | Treat it as the primary XSS fix or leave `unsafe-inline` in enforcement. |
| `Strict-Transport-Security` | `max-age` sized to confidence; `includeSubDomains` only when every subdomain is HTTPS | Forces HTTPS for the host and optionally subdomains. | Enable preload before every subdomain is ready. |
| `Set-Cookie` | `Secure`, `HttpOnly` for session, deliberate `SameSite`, narrow `Path`, host-only unless shared | Scopes and protects the cookie. | Use `Domain` casually or put secrets in readable cookies. |
| `Access-Control-Allow-Origin` | Exact allowlisted origin and `Vary: Origin` | Permits a browser to read a cross-origin response. | Use `*` with credentials or reflect arbitrary origins. |
| `X-Content-Type-Options` | `nosniff` | Stops MIME sniffing of responses. | Assume it sanitizes HTML or SVG. |
| `Referrer-Policy` | `strict-origin-when-cross-origin` or stricter | Limits URL leakage in the `Referer` header. | Assume it replaces token hygiene. |
| `Permissions-Policy` | Disable unused features | Restricts camera, microphone, geolocation and similar APIs. | Expect it to be a security boundary for data access. |
| COOP / COEP / CORP | `same-origin` opener, `require-corp` only for isolation, `same-origin` resource policy for sensitive assets | Severs opener relationships and restricts embedding. | Enable globally before inventorying pop-ups and third-party assets. |

## Content Security Policy

Build the policy from the page's real resource graph, not from a copy-pasted template.

1. **Inventory.** List script, style, image, font, connect, frame, media and worker sources, including third parties, inline bootstraps and dynamically injected tags.
2. **Start report-only.** Send `Content-Security-Policy-Report-Only` with the intended policy and a report endpoint. Watch for blocked legitimate resources before enforcing.
3. **Prefer nonces or hashes for scripts.** A per-response nonce on each legitimate inline script is the usual path. Static inline scripts can use hashes. Do not cache HTML containing a nonce in a shared cache.
4. **Use `strict-dynamic` deliberately.** In CSP Level 3 browsers it lets a trusted script load further scripts and causes host allowlists and `'self'` in `script-src` to be ignored. Confirm the browser mix and the third-party loaders before relying on it.
5. **Close the easy holes and enforce route by route.** `object-src 'none'`, `base-uri 'none'`, explicit `frame-ancestors`, restricted `form-action`, and `upgrade-insecure-requests` where appropriate. A strict policy on the app shell and a documented looser policy on a legacy embed beats one weak global policy. Record every exception and its owner.
6. **Keep encoding primary.** CSP reduces impact; it does not make an HTML sink safe. A policy with `unsafe-inline` or a broad `script-src` is detectable but weak.

Common CSP failures: `frame-ancestors` in a meta tag (ignored), a nonce reused across responses, a report-only policy that never enforces, and a CDN that strips the header.

## HSTS rollout

- Start with a short `max-age`, confirm every subdomain and internal client works over HTTPS, then increase it.
- `includeSubDomains` applies to every subdomain, including abandoned, partner or internal-only hosts. Inventory them first.
- Preload removes the ability to fall back to HTTP and removal from browser lists is slow. Submit only after a long max-age, `includeSubDomains` and HTTPS everywhere; confirm current requirements with the preload project.
- HSTS does not fix mixed content or certificate errors, and it does not protect the first request in a fresh profile.

## Cookies

| Attribute | Rule | Compatibility note |
|---|---|---|
| `Secure` | Required for session cookies in production. | Cookies set on HTTP are rejected or ignored depending on the client. |
| `HttpOnly` | Set on session and other sensitive cookies. | Does not stop CSRF; script cannot read the value but can still send the request. |
| `SameSite=Lax` | Sensible default for many session cookies. | Top-level `GET` navigations still send it; some browser exceptions exist. |
| `SameSite=Strict` | Use when cross-site arrival does not need the session. | Breaks inbound links, SSO returns and embedded flows until the user navigates again. |
| `SameSite=None` | Only for deliberate cross-site use. | Requires `Secure`; third-party cookie blocking and privacy settings vary by browser. |
| `Path` | Narrowest path that needs the cookie. | `__Host-` requires `Path=/`. |
| `Domain` | Omit for host-only cookies. | A parent domain sends the cookie to every subdomain, including user-content hosts. |
| `__Host-` | Host-only, `Secure`, `Path=/`, no `Domain`. | Strongest scope signal where the browser enforces prefixes. |
| `__Secure-` | `Secure` required. | Weaker than `__Host-`; use when a domain scope is genuinely needed. |

Cookie review questions: which origins receive it, whether logout deletes the same scope, and whether the value is still meaningful if stolen.

## CORS

- CORS is a browser read permission, not authentication or authorization. The server still authorizes every request.
- Allowlist exact origins. `Access-Control-Allow-Origin: *` is invalid with `Access-Control-Allow-Credentials: true`, and reflecting any origin is equivalent to allowing everyone.
- Add `Vary: Origin` whenever the response depends on the request origin, or a shared cache can serve the wrong allow header.
- Allow only the methods and request headers the client needs. Preflight caching (`Access-Control-Max-Age`) should be deliberate.
- Do not treat a successful preflight as proof of identity. The actual request must still carry credentials and pass authorization.

## Framing and isolation

- Use CSP `frame-ancestors` to control who may frame the app. `X-Frame-Options: DENY` or `SAMEORIGIN` is a legacy fallback, not a replacement.
- `frame-ancestors` must be delivered as a header; it is ignored in a meta tag.
- For untrusted previews, serve from a separate origin and add `Content-Security-Policy: sandbox` or an iframe `sandbox` attribute with the minimum tokens.
- COOP and COEP are for cross-origin isolation (for example `SharedArrayBuffer`), not general hardening. Enabling them can break pop-ups, OAuth redirects and third-party embeds.

## Rollout compatibility

| Risk | Check before enforcing |
|---|---|
| Inline scripts | Inventory bootstraps, analytics, tag managers and legacy handlers; move to nonces or hashes. |
| Third-party frames | Payment, SSO, support chat and video embeds need explicit `frame-src` and cookie compatibility. |
| Multiple domains | Cookie scope and HSTS `includeSubDomains` must account for marketing, docs and user-content hosts. |
| Cached HTML | A nonce in a publicly cached page is reusable; separate cache policy or avoid nonces there. |
| Edge rewriting | CDN, reverse proxy, WAF and service worker can add, strip or duplicate headers. |

## Verification

- `curl -sS -D - -o /dev/null https://host/path` against staging and production; record the effective headers.
- Inspect `Set-Cookie` for name, prefix, `Secure`, `HttpOnly`, `SameSite`, `Path`, `Domain` and expiry; repeat after logout.
- Send preflight and actual requests from an allowed and a disallowed origin, with and without credentials.
- Load the page with the browser console and CSP report endpoint open; confirm no legitimate resource is blocked and no inline script is silently allowed.

## Sources

- OWASP, *Content Security Policy Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *HTTP Strict Transport Security Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Strict_Transport_Security_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *CORS Security Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/CORS_Security_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Clickjacking Defense Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Clickjacking_Defense_Cheat_Sheet.html — accessed 2026-12-07.
- IETF, *RFC 6265*, April 2011; *draft-ietf-httpbis-rfc6265bis-22* — accessed 2026-12-07.
- IETF, *RFC 6797*, November 2012 — accessed 2026-12-07.
- W3C, *Content Security Policy Level 3*, Working Draft 27 October 2026 — accessed 2026-12-07.
- MDN, *Set-Cookie* and *Content-Security-Policy* — living documentation; accessed 2026-12-07.
