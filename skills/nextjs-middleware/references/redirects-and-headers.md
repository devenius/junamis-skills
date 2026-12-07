# Redirects, rewrites and headers

## When to load this reference

Load when choosing where a redirect or rewrite belongs, selecting a status code, canonicalising a host or protocol, setting request/response headers, adding security headers, or placing a CSP nonce. It assumes the matcher is already designed; see `matcher-patterns.md` for that decision.

## Where the rule belongs

| Rule | Best home | Reason |
|---|---|---|
| `/old` → `/new` known at build time | `next.config` `redirects` | Declarative, checked before the filesystem, easy to review |
| `www` → apex, apex → `www` | `next.config` or proxy | Static host rule if the host is known; proxy if preview hosts must be exempt |
| HTTPS upgrade | Platform/CDN or proxy | The TLS terminator usually sees the real protocol first |
| Locale negotiation from `Accept-Language` or a cookie | Proxy | Needs per-request input |
| Large or changing redirect map | Proxy plus a fast store, or a route | Needs data not known at build time |
| `/legacy/*` → new route while keeping the URL | `next.config` rewrite or proxy rewrite | Masking, not a URL change |
| Tenant subdomain → tenant route | Proxy rewrite/redirect | Needs host parsing |
| Security headers on all responses | `next.config` `headers` or the CDN | One consistent owner |
| Per-request nonce CSP | Proxy | The nonce must be fresh per request |
| Body validation, audit write or JSON error | Route Handler / Server Function | Proxy does not parse bodies or own domain logic |

Next.js ordering matters: `next.config` headers, `next.config` redirects, proxy, `beforeFiles` rewrites, filesystem routes, `afterFiles` rewrites, dynamic routes, `fallback` rewrites. A CDN in front can pre-empt all of it.

## Status codes

| Code | Meaning | Method preserved? | Use |
|---|---|---|---|
| `301` | Moved Permanently | Not reliably; clients may switch to GET | Legacy compatibility only |
| `302` | Found (temporary) | Not reliably | Legacy compatibility only |
| `303` | See Other | Always changes to GET | Post/redirect/get after a mutation |
| `307` | Temporary Redirect | Yes | A temporary per-request redirect |
| `308` | Permanent Redirect | Yes | A permanent move that must preserve the method |

`next.config` maps `permanent: true` to `308` and `permanent: false` to `307`. Proxy can return any status. `redirect()` in a Server Component or Route Handler uses `307`; in a Server Action it uses `303` when JavaScript is unavailable. `permanentRedirect()` uses `308`. Pick deliberately; a permanent status is cached by clients and search engines.

## Path, query and method

- Preserve the path and query unless the rule deliberately drops them. A locale or trailing-slash rule that loses `?page=2` is a bug.
- A redirect to a new path should append the original query or explicitly reconstruct the intended one.
- A rewrite keeps the browser URL and serves another route; a redirect changes the URL. Do not use a redirect when the product requires the original URL to remain visible.
- A proxy rewrite of an RSC request must preserve the internal Flight headers; `NextResponse.rewrite` handles this, a hand-written `fetch` may not.
- A rewrite to an external origin is an egress decision: apply timeouts, an allowlist and header minimisation. Do not forward cookies or authorization to a third party by default.

## Host and protocol

A canonical-host rule needs the host the client used, not the internal container host.

- On a trusted load balancer, `X-Forwarded-Host` and `X-Forwarded-Proto` may be the only reliable signals. Only trust them when the edge overwrites them; a client can send them too.
- Do not force a production host on preview deployments. Detect the preview domain or an environment marker and skip canonicalisation.
- Choose one canonical direction (`www` → apex or apex → `www`) and test the opposite direction for a loop.
- Force HTTPS at the layer that terminates TLS; redirecting after termination can loop if the forwarded protocol is wrong.
- Preserve the path and query in the canonical redirect, and use a `308` only when the move is permanent.

## Header placement

| Need | Use | Note |
|---|---|---|
| Constant header on a path set | `next.config` `headers` | Last matching key wins; sources are case-insensitive |
| Header depends on request host/cookie | Proxy response headers | Set once, after deciding |
| Header for downstream Server Components/Route Handlers | `NextResponse.next({ request: { headers } })` | Not exposed to the client |
| Header for the browser | `response.headers.set(...)` or `NextResponse.next({ headers })` | `{ headers }` can override framework expectations; prefer explicit response headers |
| Correlation id | Proxy request header + response header | Generate server-side; never accept a client value as trusted |
| Session or authorization data for downstream | Avoid | Use the DAL; a header is not an authorization boundary |

Do not copy every incoming header. Build an allowlist, drop `authorization`, `cookie` and unknown `x-*` values unless they are required, and avoid large headers that trigger `431`.

## Security-header baseline

A reasonable starting point, owned by one layer:

| Header | Example | Purpose |
|---|---|---|
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains` | HTTPS-only after the first visit |
| `X-Content-Type-Options` | `nosniff` | Stop MIME sniffing |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Limit referrer leakage |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | Disable unused features |
| `Content-Security-Policy` | Policy-specific | Script/style/frame controls |
| `X-Frame-Options` | `SAMEORIGIN` | Legacy clickjacking defence; CSP `frame-ancestors` is preferred |

Do not add HSTS until every subdomain is HTTPS-ready, and do not set a weaker duplicate behind a stricter CDN rule. A security header is only useful if the final response actually carries it; assert it on a real response.

## CSP and nonces

- A static policy can live in `next.config` `headers`.
- A nonce must be unpredictable, unique per request and generated before rendering. Put it in the request `Content-Security-Policy` header and an `x-nonce` header, then read it in the Server Component.
- Nonce-based CSP requires dynamic rendering. Static pages have no request at build time, and current Next.js docs state that PPR is incompatible with nonce-based CSP.
- Development may need `'unsafe-eval'` for React debugging; do not carry that into production.
- SRI/hash-based CSP is version- and bundler-dependent; verify the installed version before promising it.

## Open redirects

A redirect target from `next`, `returnTo`, `from` or a query parameter is untrusted.

Accept only:

- a relative path starting with a single `/` and not `//`;
- or an absolute URL whose parsed origin is on an explicit allowlist.

Reject schemes, `//host`, backslashes, encoded separators, control characters and values that fail to parse. Test the encoded and mixed-case variants. For login redirects, keep a server-chosen fallback.

## Review checklist

- [ ] The rule is in the least surprising layer, with a reason if it is in proxy.
- [ ] Status code matches permanence and method-preservation needs.
- [ ] Path and query are preserved or intentionally rebuilt.
- [ ] Host/protocol detection uses trusted forwarded headers and exempts previews.
- [ ] Redirect and rewrite destinations cannot re-enter the same rule.
- [ ] Security headers have one owner and appear on the final response.
- [ ] CSP nonce, if used, is per request and the page is dynamic.
- [ ] No secret, cookie or authorization header is logged or forwarded unnecessarily.
- [ ] Open-redirect inputs are allowlisted and tested.

## Sources

- Next.js, "redirects", last updated 2026-12-04. https://nextjs.org/docs/app/api-reference/config/next-config-js/redirects — accessed 2026-12-07.
- Next.js, "rewrites", last updated 2026-12-04. https://nextjs.org/docs/app/api-reference/config/next-config-js/rewrites — accessed 2026-12-07.
- Next.js, "headers", last updated 2026-12-04. https://nextjs.org/docs/app/api-reference/config/next-config-js/headers — accessed 2026-12-07.
- Next.js, "NextResponse", last updated 2025-12-04. https://nextjs.org/docs/app/api-reference/functions/next-response — accessed 2026-12-07.
- Next.js, "How to handle redirects in Next.js", last updated 2026-11-23. https://nextjs.org/docs/app/guides/redirecting — accessed 2026-12-07.
- Next.js, "How to set a Content Security Policy (CSP)", last updated 2026-11-16. https://nextjs.org/docs/app/guides/content-security-policy — accessed 2026-12-07.
- OWASP, "Unvalidated Redirects and Forwards Cheat Sheet", living document. https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html — accessed 2026-12-07.
- MDN, "Redirections in HTTP" and "HTTP headers", living documentation. https://developer.mozilla.org/en-US/docs/Web/HTTP/Redirections — accessed 2026-12-07.
