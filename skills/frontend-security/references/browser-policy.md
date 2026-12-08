# Browser security policy

## When to load this reference

Load when choosing or rolling out CSP, Trusted Types, CSRF defence, CORS, cookie attributes or framing policy for a browser application.

## CSP

CSP limits which sources can execute script, load styles, frames and other resources, and can block inline execution and dynamic evaluation.

| Directive | Baseline | Why |
|---|---|---|
| `default-src` | `'self'` | Fallback for unspecified types |
| `script-src` | Nonce or hash plus exact hosts; no `unsafe-inline`, no `unsafe-eval` | Primary XSS mitigation at the policy layer |
| `style-src` | `'self'` plus nonce or hash where needed | Inline styles are a weaker but real sink |
| `img-src` | `'self'`, approved CDN and image hosts | Limits tracking and data exfiltration |
| `connect-src` | Exact API, analytics and websocket origins | Limits script-driven exfiltration |
| `frame-src` | Approved payment and identity frames | Controls embed sources |
| `frame-ancestors` | Explicit allowlist or `'none'` | Clickjacking defence; header only, ignored in meta |
| `object-src` | `'none'` | Legacy plugin surface |
| `base-uri` | `'none'` | Prevents base-tag hijacking |
| `form-action` | Exact origins or `'self'` | Limits form exfiltration |
| `upgrade-insecure-requests` | On after HTTPS audit | Avoids mixed content |

Rollout:

1. Inventory inline scripts, event attributes, `eval`, `new Function`, third-party loaders and dynamic style insertion.
2. Build a nonce or hash path. A nonce must be unpredictable and unique per response; do not cache nonce-bearing HTML at a shared edge.
3. Deploy report-only with a reporting endpoint that redacts payloads.
4. Fix violations or isolate the offending script. Do not add `unsafe-inline` to silence reports unless the exception is explicit, owned and time-limited.
5. Enforce per route, starting with the strictest pages, and keep a rollback.
6. Verify the effective header at the CDN or proxy; an edge rewrite can strip or weaken it.

Notes:

- A nonce plus `strict-dynamic` changes how host allowlists are treated in supporting browsers. Confirm behavior in the target browser matrix before relying on it.
- `frame-ancestors` cannot be set in a `<meta>` tag.
- CSP is not a substitute for correct output handling; it reduces impact when a sink is missed.
- Report-only is diagnostic. A policy that is never enforced is documentation, not a control.

## Trusted Types

Trusted Types turns dangerous DOM sinks into typed values produced by a policy. Where supported:

1. Start with `Content-Security-Policy-Report-Only: require-trusted-types-for 'script'; trusted-types <policy-names>`.
2. Create a small number of policies that perform real sanitization and validation.
3. Remove direct assignments to `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `script.src`, `srcdoc` and similar sinks.
4. Enforce, then verify both blocked and allowed paths.
5. Keep contextual escaping and sanitization as the primary control; Trusted Types is defence in depth and browser support varies.

Do not create a default policy that passes everything through. That converts a useful control into a silence.

## CSRF

CSRF defence depends on how the session is carried.

| Auth mode | Baseline | Additional control |
|---|---|---|
| Cookie session, same site | `SameSite=Lax` or `Strict`, `Secure`, `HttpOnly` | Token or Origin/Fetch Metadata check for state changes |
| Cookie session, cross-site flows | `SameSite=None; Secure`, scoped cookie | Synchronizer token or double-submit with server validation, plus Origin check |
| Bearer token in header | Not sent automatically by cross-site forms | Keep tokens out of URLs and storage accessible to scripts |
| Server actions or framework mutations | Framework CSRF mechanism if present | Verify it is enabled and covers every mutation route |

Rules:

- Apply defence to state-changing methods, including form posts and framework actions, not only `fetch`.
- Check `Origin` and, where appropriate, `Sec-Fetch-Site` on the server. A missing Origin is not automatically trusted.
- Do not rely on a custom header alone if CORS or a proxy can be misconfigured.
- Rotate or bind the token to the session; do not put it in a URL that leaks through referrers or logs.

## CORS

CORS is a browser read restriction, not authentication or authorization.

- Allowlist exact origins. `*` is invalid with credentials and is not an access control.
- Return `Vary: Origin` when the response varies by origin.
- Allow only the methods and headers the client uses.
- Do not reflect arbitrary origins, especially with credentials.
- Preflight is not an auth check; the actual request still needs server authorization.
- Cookies need `SameSite` and `Secure` decisions in addition to CORS.
- CDN caching can serve one origin's response to another if `Vary` is missing.

## Cookies and storage

| Attribute | Use | Caveat |
|---|---|---|
| `Secure` | Always over HTTPS | Required with `SameSite=None` |
| `HttpOnly` | Session cookies not needed by JavaScript | Does not protect against CSRF |
| `SameSite=Lax` | Default for many session flows | Some top-level cross-site POSTs are still sent |
| `SameSite=Strict` | Stronger CSRF posture | Breaks inbound links that expect a session |
| `SameSite=None` | Genuine cross-site embeds | Must be `Secure`; third-party cookie blocking applies |
| `Path` | Narrow scope | Not a security boundary between paths on the same origin |
| `Domain` | Share across subdomains | Widens exposure; prefer host-only |
| `__Host-` prefix | Host-only, secure cookie | Requires `Secure`, `Path=/`, no `Domain` |

Client storage:

- `localStorage` and `sessionStorage` are readable by any script on the origin, including injected ones. Do not store long-lived tokens, secrets or sensitive personal data.
- IndexedDB has the same origin exposure and persists longer. Treat it as untrusted input when read back.
- Storage is not encrypted by the browser. Client-side encryption with a shipped key is obfuscation.
- Clear sensitive state on logout, role change and account switch; consider other tabs.
- Storage partitioning changes cross-site access patterns; do not assume an embed shares storage with the top site.

## Frames and windows

- Use `sandbox` with the minimum tokens; omit `allow-scripts` and `allow-same-origin` together for untrusted content, because that combination can escape the sandbox.
- Allow only required permissions in `allow`.
- Validate `postMessage` by exact origin and message shape; never trust `event.origin` from a wildcard target.
- Use `rel="noopener noreferrer"` on external links opened in a new tab.
- Consider COOP and COEP when cross-origin isolation is required; they can break third-party embeds, so stage per route.
- `frame-ancestors` controls who may embed you; `X-Frame-Options` is a legacy fallback.

## Rollout and compatibility

| Change | Likely breakage | Preparation |
|---|---|---|
| Enforce CSP | Inline scripts, event handlers, third-party widgets, browser extensions | Report-only window, inventory, per-route enforcement |
| Enforce Trusted Types | Widgets assigning HTML strings, older browsers | Report-only, policy coverage, feature detection |
| Stricter cookies | Cross-site SSO, payment return flows, embeds | Test the real flow with the real cookie |
| CORS allowlist | Partner integrations, mobile webviews | Inventory callers, stage, monitor errors |
| Frame sandbox | Payment or identity widget needs a permission | Add only the required `allow` token |
| HSTS or HTTPS-only | HTTP subdomains and internal tools | Audit every subdomain first |

Verify the effective response, not just the source. Keep an owner, an enforcement date and a rollback for each restriction.

## Sources

- W3C, *Content Security Policy Level 3* Working Draft 27 October 2026: https://www.w3.org/TR/CSP3/
- W3C, *Trusted Types* Working Draft 7 October 2026: https://www.w3.org/TR/trusted-types/
- OWASP, *Content Security Policy Cheat Sheet* (living document, checked 2026-12-08): https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html
- OWASP, *Cross-Site Request Forgery Prevention Cheat Sheet* (living document, checked 2026-12-08): https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
- OWASP, *Clickjacking Defense Cheat Sheet* (living document, checked 2026-12-08): https://cheatsheetseries.owasp.org/cheatsheets/Clickjacking_Defense_Cheat_Sheet.html
- MDN, *Content Security Policy (CSP)* (last modified 2026-03-22) and *CORS* (living document, checked 2026-12-08): https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP
- IETF, *RFC 6265* cookie semantics (checked 2026-12-08): https://www.rfc-editor.org/rfc/rfc6265
