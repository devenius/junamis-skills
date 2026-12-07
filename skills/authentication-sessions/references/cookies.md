# Session cookies, prefixes and CSRF

## When to load this reference

Load when choosing cookie attributes or scope, deciding between `Lax`, `Strict` and `None`, applying a cookie prefix, deleting a session cookie correctly, or connecting cookie-authenticated writes to CSRF and CORS behaviour. HTTP status and header mechanics are in `backend-http-api`; this reference owns the session-specific choices.

## Attribute decision table

| Attribute | Set it to | Consequence of getting it wrong |
|---|---|---|
| `Secure` | Always in production. | The cookie can travel over plain HTTP and be intercepted. |
| `HttpOnly` | Session cookies; not needed for a CSRF cookie the JavaScript must read. | XSS can read the session and exfiltrate it. |
| `SameSite=Lax` | Default for most first-party web apps. | Top-level cross-site `POST` is blocked, but some navigation flows and browser exceptions remain. |
| `SameSite=Strict` | High-risk apps where inbound cross-site links may safely lose the session. | A link from email or another site arrives logged out. |
| `SameSite=None` | Only for a deliberate cross-site flow, with `Secure`. | The cookie is sent cross-site; CSRF exposure increases and some browsers reject it without `Secure`. |
| `Path=/` | Session cookie; required by `__Host-`. | The cookie is missing on some routes, or is broader than needed. |
| `Path=/app` | Only when the session is genuinely scoped to a subpath. | Login loops if the callback or API lives elsewhere. |
| `Domain` | Omit for host-only. | A parent-domain cookie is sent to every subdomain, including untrusted or user-content hosts. |
| `Max-Age` / `Expires` | Explicit value for remember-me; omit for a browser-session cookie. | A session cookie may persist through browser restore; a long `Max-Age` outlives the server limit. |
| `Partitioned` | Only for an intentional embedded/third-party context that supports it. | Cross-site cookies behave differently by browser and version. |

`HttpOnly` stops script access, not CSRF. `Secure` protects transport, not storage on a compromised client. Neither attribute replaces server-side expiry or revocation.

## Cookie prefixes

| Prefix | Requirement | Guarantee |
|---|---|---|
| `__Host-` | `Secure`, `Path=/`, no `Domain`. | The cookie is host-only and cannot be set by a subdomain. |
| `__Secure-` | `Secure`, set from a secure origin. | The cookie cannot be set over an insecure origin. |

Use `__Host-` for a session cookie on a single host. It prevents a compromised or attacker-controlled subdomain from overwriting the cookie. It does not prevent XSS on the same origin or CSRF.

Browser enforcement of prefixes and `SameSite` varies by version. Verify with the actual deployed browsers; a framework constant or a documentation claim is not evidence.

## Scope: domain and path

- Start host-only. Add `Domain` only when several explicitly trusted subdomains must share the session, and document the trust boundary of every subdomain.
- A cookie for `.example.com` reaches marketing pages, documentation, user-content subdomains, preview deployments and third-party integrations hosted on a subdomain. Isolate those hosts on a different registrable domain, or do not share the session.
- `Path` is not an authorization boundary. A script on the same origin can read a cookie for another path if it is not `HttpOnly`; a server must still authorize every request.
- Changing `Path` or `Domain` later creates a second cookie with the same name. Delete the old scope and test the transition.
- Deletion requires the same name, `Path` and `Domain` (and prefix) as creation. A logout that deletes only `/` leaves a live cookie at `/app`.

## SameSite and CSRF

`SameSite` is a browser default, not a complete CSRF control.

| Request shape | `Lax` | `Strict` | `None` |
|---|---|---|---|
| Top-level navigation `GET` | Sent | Not sent from a cross-site link | Sent |
| Cross-site `POST` / `PUT` / `DELETE` | Not sent | Not sent | Sent |
| Same-site iframe or fetch | Depends on site definition | Depends | Sent |
| Cross-site iframe or fetch | Not sent unless `None` | Not sent | Sent |

Defence in depth for cookie-authenticated writes:

1. Never use `GET` for a state change.
2. Set `SameSite` explicitly to the narrowest value the flow can tolerate.
3. Validate `Origin` (and `Referer` where needed) against the expected origin; reject missing or foreign values for state-changing requests.
4. Use Fetch Metadata headers such as `Sec-Fetch-Site` as an additional signal, not the only check.
5. Use a synchronizer token tied to the session, or a double-submit token with a signed or `__Host-` cookie. Avoid a token that is readable by unrelated scripts.
6. Do not treat CORS preflight as CSRF protection; CORS controls browser reads, and the request may still reach the server.
7. Keep CORS credentials deliberate: allowlist origins, reflect only an allowed origin, and set `Vary: Origin`.

Some browsers apply short-lived exceptions to `Lax` for newly set cookies or top-level `POST` navigations. Do not design around an exception; test the actual flow.

## Cross-origin and embedded clients

- A SPA on a different origin from the API needs `SameSite=None; Secure`, a correct CORS policy with credentials, and CSRF defence; this is a larger attack surface than a same-origin app.
- A native app should not rely on a web cookie jar. Use the platform's secure storage and the token flow in `authentication-mobile-auth`.
- An embedded iframe or third-party widget needs partitioned cookies or a token design that does not depend on third-party cookie access; browser policy changes frequently.
- A server-to-server caller has no browser cookie jar; use `authentication-service-auth`, not a session cookie.

## Testing cookies

```bash
# Inspect the exact Set-Cookie header for login and logout.
curl -sS -D - -o /dev/null https://app.example.test/login ...
```

Check:

- the cookie name and prefix;
- `Secure`, `HttpOnly`, `SameSite`, `Path`, `Domain`, `Max-Age`/`Expires`;
- that login and logout use the same scope;
- that a second request sends the cookie and the session resolves;
- that a cross-site `POST` is rejected by `SameSite` or the CSRF check;
- that a parent-domain or sibling-host request does not receive the cookie where it should not;
- that an expired or revoked cookie is rejected, not merely deleted from the browser.

Record the browser, framework and store versions; a cookie that behaves correctly in one browser can fail in an embedded or cross-site context.

## Sources

- IETF, *RFC 6265, HTTP State Management Mechanism*, April 2011, and `draft-ietf-httpbis-rfc6265bis` — cookie attributes, scope and prefixes; accessed 2026-12-07.
- OWASP, *Session Management Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html — cookie attributes and session scope; accessed 2026-12-07.
- OWASP, *Cross-Site Request Forgery Prevention Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html — token and origin checks; accessed 2026-12-07.
- MDN, *Using HTTP cookies*, *Set-Cookie* and *Cookie prefixes*, https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies — living documentation, accessed 2026-12-07.
- WHATWG, *Fetch Standard*, https://fetch.spec.whatwg.org/ — CORS, credentials and forbidden headers; living standard, accessed 2026-12-07.
- OWASP, *Application Security Verification Standard 5.0.0*, session-management chapter, 2025-05-30 — accessed 2026-12-07.
