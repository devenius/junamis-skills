# Cookies and CSRF in Next.js

## When to load this reference

Load when setting or deleting a session cookie, choosing `SameSite`, supporting an embedded or cross-site login, adding CSRF protection to a cookie-authenticated mutation, or validating a post-login return URL. Do not load it for general HTTP cookie trivia or for credential hashing.

## Cookie mechanics in the App Router

`cookies()` is asynchronous in Next.js 15 and 16. Read it anywhere a Server Component or Server Function runs; call `set` and `delete` only where a response can still be written.

| Operation | Server Component | Server Function | Route Handler |
|---|---|---|---|
| `get`, `getAll`, `has` | Yes | Yes | Yes |
| `set` | No | Yes | Yes |
| `delete` | No | Yes | Yes |

`delete` only works for a cookie set by the same domain and protocol; a wildcard-domain cookie needs an exact subdomain match. HTTP cannot set cookies after streaming starts, which is why mutation happens in a Server Function or Route Handler, not during render.

In Next.js 16, synchronous `cookies()` access is gone. In Next.js 15 it remains as a deprecated compatibility path. In Next.js 14 and earlier it is synchronous. The Pages Router uses `req.cookies` and `res.setHeader('Set-Cookie', ...)` instead.

## Attribute baseline

| Attribute | Recommended default | What it does and does not do |
|---|---|---|
| `httpOnly` | On for session cookies | Blocks JavaScript reads; does not stop CSRF or a compromised server |
| `secure` | On in production | Sends only over HTTPS; required for `SameSite=None` and `__Host-` |
| `sameSite` | `lax` for ordinary apps | Blocks most cross-site POSTs; `strict` can break inbound links; `none` needs `secure` and a real cross-site requirement |
| `path` | `/` for a site-wide session | Limits which paths receive the cookie; not an authorization boundary |
| `maxAge` / `expires` | Match the session lifetime | An explicit lifetime is mandatory; a session cookie without one disappears on browser close but may still be valid server-side |
| `domain` | Omit when possible | A parent-domain cookie reaches every subdomain; omit it to keep the cookie host-only |
| `__Host-` prefix | Use where deployment allows | Requires `secure`, `path=/` and no `domain`; prevents a subdomain from overwriting the cookie |
| `__Secure-` prefix | Alternative | Requires `secure`, but permits a domain; weaker than `__Host-` |

Set the cookie on the server after successful authentication. Do not mirror the session into `localStorage`, a readable cookie or a client store. A role in a client-readable token is both a data leak and an invitation to authorize in the browser.

## CSRF: what Next.js already does

Server Actions:

- accept `POST` only;
- compare the `Origin` header with `Host` or `X-Forwarded-Host` and abort on a mismatch;
- encrypt closed-over values and generate non-deterministic action ids.

These are useful defaults, not a complete design:

- A Route Handler is an ordinary endpoint; it gets no automatic origin comparison.
- A reverse proxy or multi-host deployment may require `experimental.serverActions.allowedOrigins`; adding origins widens the trust boundary.
- `SameSite` depends on the browser and the flow. A cross-site embed, a payment redirect or an old client may need a different posture.
- GET must never change state, even when a token is present.

The OWASP guidance is to use a framework mechanism first, then at least one defence-in-depth control. For a cookie-authenticated app, choose from:

1. **`SameSite=lax` or `strict`** as the baseline, with a documented exception for cross-site flows.
2. **Origin/Referer or Fetch Metadata validation** on state-changing requests. Check `Sec-Fetch-Site` and fall back to `Origin` when the header is absent; treat a missing signal according to risk.
3. **A synchronizer token or signed double-submit token** when the framework has no built-in protection and the flow cannot rely on `SameSite`.
4. **A custom request header** for JSON/AJAX endpoints, which forces a CORS preflight, paired with a strict allowlist of origins.

Do not combine controls into a false sense of completeness. A token that is also stored in a readable cookie, or an origin check that trusts `X-Forwarded-Host` from an untrusted proxy, is not protection.

## Open redirects after login

A `next`, `returnTo` or `from` parameter is attacker-controlled. Accept it only after validation:

- prefer a relative path that starts with a single `/` and not `//`;
- reject absolute URLs, scheme-relative URLs, backslashes, encoded separators and control characters;
- if an external destination is required, compare the parsed origin against an explicit allowlist;
- keep the fallback destination server-chosen.

Test `//evil.example`, `https://evil.example`, `/\evil.example`, `%2F%2Fevil.example` and a valid internal path. A redirect that "works" in the happy path can still be an open redirect.

## Cookie review checklist

- [ ] Session cookie is server-set, `httpOnly`, `secure` in production and has an explicit lifetime.
- [ ] `sameSite` matches the actual flow; any `none` has a written cross-site reason and `secure`.
- [ ] `path` is no broader than necessary; `domain` is omitted unless subdomain sharing is required.
- [ ] A `__Host-` prefix is used when the deployment permits it.
- [ ] `Set-Cookie` is inspected on login, refresh, logout and error paths.
- [ ] Logout clears the cookie with matching attributes and also revokes the server session.
- [ ] Every cookie-authenticated mutation is POST (or another non-safe method) and has CSRF protection.
- [ ] Route Handlers that accept cookies validate origin/Fetch Metadata or use a token.
- [ ] Return URLs are validated against a relative path or allowlist.
- [ ] No session value, role claim or token appears in client props, logs or URLs.

## Sources

- Next.js, "cookies", last updated 2026-11-23. https://nextjs.org/docs/app/api-reference/functions/cookies — accessed 2026-12-07.
- Next.js, "How to implement authentication in Next.js" (cookie options), last updated 2026-12-03. https://nextjs.org/docs/app/guides/authentication — accessed 2026-12-07.
- Next.js, "How to think about data security in Next.js" (Server Action origin checks and allowed origins), last updated 2026-11-11. https://nextjs.org/docs/app/guides/data-security — accessed 2026-12-07.
- OWASP, "Cross-Site Request Forgery Prevention Cheat Sheet", living document. https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, "Unvalidated Redirects and Forwards Cheat Sheet", living document. https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html — accessed 2026-12-07.
- MDN, "Set-Cookie" and "Using HTTP cookies", living documentation. https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie — accessed 2026-12-07.
