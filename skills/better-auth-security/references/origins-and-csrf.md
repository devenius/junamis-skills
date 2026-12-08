# Origins, cookies and CSRF

## When to load this reference

Load when defining `trustedOrigins`, reviewing a preview-deployment allowlist, debugging a callback rejected by origin checks, changing cookie scope, or making a native, embedded or cross-subdomain client work without disabling CSRF.

## The trust decision

An origin is a scheme, host and port. `https://app.example.com` and `https://app.example.com:8443` differ; `http` and `https` differ. Register the exact origins that serve the application and that receive auth callbacks. Environment, host and port are part of the value.

| Surface | What to decide |
|---|---|
| Production | Exact HTTPS origins only; no localhost, no wildcard. |
| Staging | Separate exact origins; never share a production auth secret or cookie. |
| Local development | Localhost origins allowed only in development config. |
| Preview deployments | Per-preview origin from a controlled lookup, or a dedicated preview auth instance. |
| Mobile / native | Custom scheme or claimed HTTPS link, restricted to the app. |
| Browser extension | Exact `chrome-extension://<id>` origin. |
| Admin or internal tool | Separate origin and, preferably, separate auth instance. |

## Wildcards

Better Auth supports wildcard patterns such as `*.example.com` and protocol-specific forms. A wildcard covers every matching host, including hosts the team does not operate. Preview platforms often create attacker-controllable subdomains, and a marketing or user-content host can become an auth origin. Prefer an explicit list or a function that resolves a known tenant origin from a trusted store.

If a function is used, it runs per request. Cache the lookup with a bounded TTL and return only origins the application actually serves. Never copy the request's `Origin` header into the result without a lookup.

## Proxy and base URL

`trustedProxyHeaders` derives the base URL from `X-Forwarded-Host` and `X-Forwarded-Proto` when no static `baseURL` is configured. Enable it only when a proxy overwrites those headers on every request. If clients can set them, they can change callback URLs, verification links and redirects.

Order of resolution described by the current docs: static `baseURL`, then environment variables, then forwarded headers when enabled, then the request origin. Pin `baseURL` when there is one canonical host; derive it only for a deliberate multi-domain deployment.

## CSRF controls Better Auth applies

- Prefers non-simple requests for state-changing operations, typically JSON or a custom header.
- Validates `Origin` against `trustedOrigins` when cookies are present.
- Uses Fetch Metadata for first-login CSRF on form-capable sign-in/sign-up routes, with an origin fallback.
- Uses `SameSite=Lax` session cookies by default.
- Does not mutate state on GET, except protocol callbacks that validate `state` and `nonce`.
- Rejects relative redirects that are protocol-relative, contain backslashes, control characters or encoded path separators.

These checks run in `auth.handler`. A direct `auth.api` call from your own route bypasses them, as well as the `trustedOrigins` validation of `callbackURL`, `errorCallbackURL`, `newUserCallbackURL` and `redirectTo`. If your route mutates state for a cookie-authenticated browser request, check the origin yourself. The current docs show `context.isTrustedOrigin(origin)` for this. Dynamic origins must be included in the check or the request forwarded to `auth.handler`.

## Disable options

| Option | Effect | Use |
|---|---|---|
| `advanced.disableCSRFCheck` | Disables origin validation, Fetch Metadata and cross-site navigation blocking. | Never in a browser-facing deployment. |
| `advanced.disableOriginCheck` | Disables URL validation and, for backward compatibility, CSRF protection. | Do not use as a redirect-only workaround. |

If a client cannot satisfy the checks, fix the request shape: send JSON, send a custom header, use same-origin credentials, or route through a server endpoint that performs the mutation. Do not disable the control globally for one client.

## Cookie posture

| Attribute | Guidance |
|---|---|
| `Secure` | Required in production; automatic when the base URL is HTTPS, but verify the observed header. |
| `HttpOnly` | Keep session cookies unreadable by script. |
| `SameSite` | `Lax` default; `None` requires `Secure` and a deliberate cross-site design. |
| `Domain` | Host-only by default. `crossSubDomainCookies` shares the session with every subdomain. |
| `Path` | Narrowest path that needs the cookie. |
| Prefix | `__Host-` requires `Secure`, `Path=/` and no `Domain`; browser enforcement varies. |
| Lifetime | Session cookie plus server-side idle/absolute limits, or explicit remember-me. |

Custom cookie names reduce fingerprinting but do not add security. A cookie prefix is not a substitute for an origin check.

## Preview deployments

1. Inventory the preview hostname pattern and who can create previews.
2. Prefer a dedicated preview auth instance with its own secret, database and callback.
3. If one instance serves previews, resolve the exact host from a deployment record and return it only for that deployment.
4. Expire preview trust when the deployment is deleted.
5. Test an unlisted preview host and a lookalike host; both must be rejected.

## Test cases

| Case | Expected |
|---|---|
| `Origin` absent on a non-browser server call | Follow the documented behavior; do not assume it is trusted. |
| Unlisted `https://evil.example` | Rejected before a session or code exchange. |
| `http://app.example.com` when only HTTPS is listed | Rejected. |
| `https://app.example.com.evil.test` | Rejected; no suffix matching. |
| `//evil.test` or `\evil.test` in `callbackURL` | Rejected. |
| Cross-site form POST to sign-in | Rejected or challenged by Fetch Metadata. |
| Same-origin fetch with JSON | Succeeds. |
| Subdomain without `crossSubDomainCookies` | Does not receive the session. |
| Preview origin removed from the record | Rejected on the next request. |

## Sources

- Better Auth, *Security*, https://www.better-auth.com/docs/reference/security — trusted origins, CSRF options, cookies, Fetch Metadata, proxy headers; accessed 2026-12-08.
- Better Auth, *Passkey* (origin and trusted-origin notes), https://www.better-auth.com/docs/plugins/passkey — accessed 2026-12-08.
- OWASP, *Cross-Site Request Forgery Prevention Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html — accessed 2026-12-08.
- MDN, *Set-Cookie* and *Using HTTP cookies*, living pages — accessed 2026-12-08.
