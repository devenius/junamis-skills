---
name: authentication-sessions
description: "Design and operate authenticated sessions: choose server-side, signed or hybrid storage, set idle and absolute expiry, rotate at login and privilege change, scope cookies with Secure, HttpOnly, SameSite and prefixes, revoke across devices and replicas, detect refresh-token reuse, and fail closed when the session store is unavailable. Use when sessions last too long, survive password change, cannot be revoked, or log users out unexpectedly."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: authentication
  category: security-identity
  kind: capability
---

# Authentication sessions

## Purpose and activation

Own how an authenticated identity persists across requests: creation, storage, expiry, rotation, revocation, logout and the cookies or tokens that carry it. The deliverable is a named session model, explicit idle and absolute lifetimes, a fixation-safe creation path, rotation triggers, a revocation mechanism that reaches every replica, refresh reuse detection where tokens are used, and a stated failure behaviour when the store is down.

Activate this skill when:

- a session cookie lasts for weeks, survives a password change, or has no server-side revocation;
- refresh-token rotation, reuse detection, device lists or "sign out everywhere" must be added;
- users are logged out randomly, or a stolen session remains valid longer than the accepted window;
- cookies, `SameSite`, prefixes, domain scope or CSRF interaction need review;
- session fixation, concurrent sessions, remember-me or privilege-change invalidation is unresolved;
- the session store is a cache that can be evicted or can fail during a deploy.

## When not to use

- **Password hashing, password reset, MFA, TOTP or passkeys.** Use `authentication-credentials`; this skill consumes the successful authentication result.
- **The authorization-code flow, PKCE, state/nonce, ID-token validation or provider logout protocol.** Use `authentication-oauth-oidc`; this skill handles the local session that results.
- **Roles, permissions, tenant policy or object-level checks.** Use `authentication-authorization`.
- **Native secure storage, Keychain/Keystore and mobile refresh lifecycle.** Use `authentication-mobile-auth`.
- **Machine tokens, API keys and service identity.** Use `authentication-service-auth`; those are not user sessions.
- **Signing-key storage and rotation.** Use `security-secrets`; this skill names the key lifecycle, not the vault.
- **Browser hardening depth beyond session cookies.** Use `security-web-security`; `backend-http-api` covers the HTTP mechanics.
- **Changing production identity data or revoking real users to test.** Require explicit authorization and a named scope.

## Project discovery

Record evidence before naming a library or a lifetime. Observe a real `Set-Cookie` response in a non-production environment.

| Area | Evidence to collect |
|---|---|
| Mechanism | Framework session primitive, maintained library or custom code; version; where creation, lookup, refresh and delete live. |
| Storage | Database table, Redis/KV, signed cookie, encrypted cookie or provider session; replication, eviction and cold-start behaviour. |
| Cookie policy | Exact name, `Secure`, `HttpOnly`, `SameSite`, `Path`, `Domain`, `Max-Age`/`Expires` and prefix. |
| Lifetimes | Idle timeout, absolute timeout, remember-me rule, refresh cadence, clock-skew allowance and cleanup job. |
| Rotation | Triggers at login, privilege change, password/MFA change, role or tenant change, and periodic refresh. |
| Revocation | Single, per-user, per-tenant and admin paths; propagation to replicas and caches; device list. |
| Tokens | Access/refresh model, storage, one-time use, lineage, reuse detection and client retry behaviour. |
| Clients | Browser, SPA, native, server-rendered, embedded or cross-site; which can store cookies or only bearer tokens. |
| Logout | Local, RP-initiated, back-channel, cookie clearing on the right domain/path and server-state invalidation. |
| Failure | Behaviour when the store times out, is evicted, is read-only or is restored from backup. |
| Observability | Session create/rotate/revoke/failure events, device metadata, retention and redaction. |

## Workflow

1. **Observe the current session.** Capture the cookie or token, the response headers, the store record and the logout path. Distinguish configured values from behaviour you actually saw.
2. **Choose the model.** Use the table below. Prefer revocable server state for high-assurance or high-impact applications; a stateless token is a deliberate trade-off, not a default.
3. **Write the lifetime.** State idle timeout, absolute timeout, remember-me rule, refresh interval and the maximum window a stolen session stays usable. Align them with the assurance level and data sensitivity.
4. **Create safely.** Generate a new random identifier server-side at authentication. Reject any client-supplied session ID, rotate anonymous carts or CSRF state carefully, and never accept an identifier from a query parameter at login.
5. **Scope the cookie.** Apply `Secure`, `HttpOnly`, a deliberate `SameSite`, the narrowest `Path` and `Domain`, an explicit lifetime, and `__Host-` where the cookie is host-only.
6. **Rotate at every privilege boundary.** Issue a new identifier at login, step-up, password or MFA change, role or tenant change, and periodic refresh. Invalidate the old identifier immediately, or define a short grace window with a reason.
7. **Design revocation.** Provide single-session, all-sessions-for-user and tenant/admin revocation, a user-visible device list, and a propagation path to every replica, cache and token verifier.
8. **Design refresh rotation.** Make each refresh token single-use, store only a hash, track the family or lineage, revoke the family on reuse, bind to client/device where supported, and define the client retry and crash-before-persist behaviour.
9. **Close CSRF and logout.** Do not rely on `SameSite` alone for state-changing requests. Add origin or Fetch Metadata checks and a synchronizer token where the framework needs one. Clear the cookie with matching attributes and revoke server state, then propagate to the provider where applicable.
10. **Test and report.** Exercise login, fixation, idle and absolute expiry, rotation, cross-device revocation, password change, refresh reuse, store outage and logout. State the effective values, revocation latency and anything not verified.

### Session model selection

| Model | Revocation latency | State and cost | Choose when |
|---|---|---|---|
| Server-side opaque ID (database/cache) | Immediate to a short cache TTL. | Store lookup per request; cleanup job; shared store required. | High-assurance apps, admin tools, sensitive data, multi-device revocation. |
| Signed stateless token | None until expiry, unless a denylist or version check exists. | No lookup; key management and short lifetime. | Low-risk, short-lived access where revocation is not required. |
| Encrypted cookie | None until expiry unless the server keeps a version or record. | Crypto per request; size limits; key rotation. | Small payloads where the server can still enforce a version. |
| Provider-hosted session | Provider-defined; often immediate at the provider. | Vendor dependency, redirects and logout protocol. | The identity provider is the system of record and its logout is integrated. |
| Short access + rotating refresh | Access token expires quickly; refresh revocation is immediate. | Two token types, rotation, lineage and reuse detection. | SPAs and native clients that cannot use a shared cookie store. |

## Cookie and transport rules

| Attribute | Rule |
|---|---|
| `Secure` | Required in production; the cookie must only travel over HTTPS. |
| `HttpOnly` | Set for session cookies so script cannot read them; it does not prevent CSRF. |
| `SameSite` | `Lax` is a common default; `Strict` can break inbound links; `None` requires `Secure` and a deliberate cross-site design. |
| `Path` | Narrowest path that needs the session; `__Host-` requires `Path=/`. |
| `Domain` | Omit for host-only cookies; a parent domain sends the cookie to every subdomain, including untrusted ones. |
| Lifetime | Prefer a browser-session cookie plus server-side idle/absolute limits, or an explicit `Max-Age`/`Expires` when remember-me is intended. |
| Prefix | `__Host-` requires `Secure`, `Path=/` and no `Domain`; `__Secure-` requires `Secure`. Browser enforcement varies by version. |

## Correctness, security and operations

**Correctness.** A session is valid only when the identifier exists, the record is unexpired, the subject still exists and the revocation/version check passes. Distinguish idle expiry from absolute expiry and test both boundaries. Logout must delete the same cookie scope it created and invalidate server state. Rotation must not leave the old identifier usable. A refresh race must not log out a legitimate client or leave two valid refresh tokens.

**Security.** Use a cryptographically secure random identifier with enough entropy that guessing is infeasible; do not encode user data in it. Prevent fixation by rejecting client-supplied IDs and rotating after authentication. Prefer an `HttpOnly` cookie with CSRF defence over a token in `localStorage`. Fail closed when the store is unavailable or the lookup errors. Never let a cache eviction silently authenticate a request or silently log everyone out without a stated policy. Keep session IDs out of logs, URLs, referrers and error output.

**Performance.** A per-request store lookup is a latency and availability dependency. Measure it, use a connection pool and a short timeout, and cache only with a revocation-aware key and a bounded TTL. Sliding expiry causes a write per request; batch or throttle it. Revocation fan-out and refresh-family storage grow with devices; plan retention and cleanup. Rich session payloads increase write size and leak risk.

**Operability.** Emit events for creation, rotation, revocation, reuse detection and store failure without logging the identifier. Alert on sudden revocation spikes, refresh reuse and store error rates. Define a degraded mode only with explicit risk acceptance: for example, read-only public traffic may continue while protected operations fail closed. Test revocation and store failure on a second node, not only locally.

**Version-dependent advice.** Cookie prefixes, `SameSite` defaults, partitioned-cookie behaviour and framework session defaults change by browser and major version. Confirm the deployed clients and framework before naming a default; test the actual `Set-Cookie` response.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Session fixation | A planted ID becomes authenticated after login. | Reject client-supplied IDs, rotate at login, invalidate the anonymous session. |
| Cookie theft via JavaScript | A token in `localStorage` or a cookie without `HttpOnly` is exposed by XSS. | Move to an `HttpOnly` cookie with CSRF defence; shorten lifetime; revoke affected sessions. |
| Cross-subdomain leakage | A cookie on `.example.com` reaches marketing or user-content hosts. | Narrow the domain, isolate untrusted subdomains, use `__Host-`. |
| No revocation | A stateless token remains valid until expiry. | Add a record, version check or denylist, or shorten the lifetime to the accepted risk. |
| Revocation not propagated | A second replica still accepts the old session. | Use a shared store or version claim; invalidate caches; test on another node. |
| Rotation breaks the old tab | A concurrent request uses an ID that was just rotated. | Define a short grace window and a client refresh strategy; do not keep the old ID valid indefinitely. |
| Refresh reuse undetected | A stolen refresh token and the legitimate client both work. | Detect reuse, revoke the whole family and alert. |
| Sliding expiry never ends | Activity renews the session forever. | Enforce an absolute maximum. |
| Logout only clears the cookie | A copied cookie still works. | Revoke server state and clear the cookie with matching attributes. |
| Store outage fails open | Lookup failure is treated as authenticated. | Fail closed for protected operations; define any degraded mode with an owner. |
| Sensitive metadata overcollection | IP, fingerprint and location retained indefinitely. | Minimize, redact and set a retention period. |
| Production manipulation | Real users are revoked or keys rotated as a test. | Require explicit authorization and a named test scope. |

## Verification and completion criteria

- **Login and fixation:** a pre-set session ID is not adopted; a new ID is issued; the old ID is rejected.
- **Expiry:** idle and absolute boundaries are tested with a controlled clock; the response is unauthenticated, not a stale authenticated page.
- **Rotation:** login, step-up, password change, MFA reset, role change and tenant change invalidate the previous identifier.
- **Revocation:** single session, all sessions and admin/tenant revocation take effect on a second replica within the stated bound.
- **Refresh:** the same refresh token used twice triggers family revocation; a crash before persisting the new token has a defined client behaviour.
- **Cookies:** inspect `Set-Cookie` for name, prefix, `Secure`, `HttpOnly`, `SameSite`, `Path`, `Domain` and expiry; confirm deletion matches.
- **Logout:** the cookie is gone, server state is invalid, and provider logout is attempted where the flow requires it.
- **Store failure:** simulate timeout, eviction and read-only modes; protected requests fail closed and the alert fires.
- **Privacy:** logs and error output contain no session identifier, token or unnecessary device metadata.

Complete when the model, storage, lifetimes, cookie scope, rotation triggers, revocation propagation, refresh reuse handling, logout and store-failure behaviour are written down and tested; no real production session was touched; and unverified replicas or clients are listed.

## Related first-party skills

- `authentication` — parent; load when the session strategy interacts with credentials, providers or authorization.
- `authentication-credentials` — login, MFA, password reset and the post-credential invalidation points.
- `authentication-oauth-oidc` — authorization code, ID/access tokens, provider logout and token lifetimes.
- `authentication-authorization` — re-evaluating permissions when roles or tenants change.
- `authentication-mobile-auth` — native storage and the mobile refresh lifecycle.
- `authentication-service-auth` — machine tokens, which are not user sessions.
- `backend`, `backend-http-api`, `backend-resilience` — middleware, cookie mechanics, store timeouts and degraded behaviour.
- `security` — threat framing and fail-closed decisions; `security-web-security` for CSRF, XSS and cookie-depth; `security-secrets` for signing keys.
- `database` — session tables, indexes, TTL cleanup and least-privilege access; `database-security`, `database-transactions` for store design.
- `api-design` — `401`/`403` semantics and the client refresh contract.
- `testing`, `testing-integration`, `testing-end-to-end` — multi-device, expiry and revocation tests.
- `observability` — session anomaly detection and revocation metrics; `security-privacy` for metadata retention.

## External recommendations

None for this capability. Session primitives and cookie behaviour are framework- and browser-specific; use the detected framework's maintained session implementation and the primary sources below. If the parent `authentication` skill selected Supabase as the platform, follow its conditional `supabase-platform` recommendation and re-check the current licence and scope; it is not a session design by itself. Any external session recipe must be checked against the installed version and observed cookie behaviour.

## Sources

- OWASP, *Session Management Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html — living document; accessed 2026-12-07.
- OWASP, *Cross-Site Request Forgery Prevention Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Application Security Verification Standard 5.0.0*, published 2025-05-30, session-management chapter — accessed 2026-12-07.
- NIST, *SP 800-63B-4, Digital Identity Guidelines: Authentication and Authenticator Management*, July 2025 — session and reauthentication requirements; accessed 2026-12-07.
- IETF, *RFC 6265, HTTP State Management Mechanism*, April 2011, and the in-progress `draft-ietf-httpbis-rfc6265bis` — accessed 2026-12-07.
- IETF, *RFC 9700, Best Current Practice for OAuth 2.0 Security*, January 2025 — refresh rotation and reuse detection; accessed 2026-12-07.
- IETF, *RFC 7009, OAuth 2.0 Token Revocation*, August 2013 — accessed 2026-12-07.
- MITRE, *CWE-384: Session Fixation* and *CWE-613: Insufficient Session Expiration*, current entries — accessed 2026-12-07.
- MDN, *Using HTTP cookies*, *Set-Cookie* and cookie-prefix documentation, living pages — accessed 2026-12-07.

Standards are reference targets for this revision; confirm the current edition and the deployed browser, framework and store versions before quoting a requirement as authoritative.

## Reference map

| File | Load when |
|---|---|
| [Session lifecycle](references/lifecycle.md) | Creating sessions, defining idle/absolute expiry, rotation, refresh, logout and concurrent-session rules |
| [Cookies and prefixes](references/cookies.md) | Choosing attributes, prefixes, domain/path scope, SameSite and the CSRF interaction |
| [Multi-domain SSO](references/multi-domain-sso.md) | Sharing a session across subdomains or domains, or configuring Authelia session cookies and Redis |
| [Revocation and refresh families](references/revocation.md) | Designing single/bulk revocation, propagation, device lists, refresh lineage and reuse detection |
| [Failure modes](references/failure-modes.md) | Diagnosing fixation, leakage, rotation races, store outages or fail-open behaviour |
| [Sources and version notes](references/sources.md) | Confirming which OWASP, NIST, IETF or browser source supports a claim and recording review evidence |
