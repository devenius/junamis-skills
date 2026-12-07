---
id: authentication-sessions
status: planned
kind: capability
category: security-identity
family: authentication
title: "cookies, rotation, revocation, expiry and fixation"
updated: 2026-12-07
---

# `authentication-sessions` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the persistence of an authenticated identity across requests: opaque server sessions, cookie-based session identifiers, signed session tokens, refresh-token rotation and the lifecycle rules that decide when a session is created, renewed, rotated, revoked or expired. It covers fixation, idle and absolute expiry, concurrent devices, logout, admin revocation, privilege-change invalidation, CSRF interaction and the storage and caching model behind the session lookup.

It does not own credential verification (`authentication-credentials`), the OAuth/OIDC authorization flow (`authentication-oauth-oidc`) or authorization policy (`authentication-authorization`). It does not invent a token format; it uses the framework's session primitive or a maintained library.

## Activation boundary

- Positive: "Our session cookie lasts 30 days, survives password change and has no server-side revocation. Redesign it."
- Positive: "Implement refresh-token rotation with reuse detection for a SPA and a mobile client."
- Positive: "Users report being logged out randomly; diagnose idle versus absolute expiry and session-store behavior."
- Negative: "Add TOTP enrollment." Use `authentication-credentials`.
- Negative: "Validate the ID token from our OIDC provider." Use `authentication-oauth-oidc`.
- Negative: "Decide which roles can access the admin console." Use `authentication-authorization`.
- Negative: "Store the session-signing key in Vault." Use `security-secrets`.

## Topics to author

- Session models: server-side opaque session ID with a database or cache record; signed stateless token; encrypted cookie; provider-hosted session; hybrid with a short access token and rotating refresh token. State the revocation latency and failure behavior of each.
- Identifier generation: cryptographically random IDs with sufficient entropy, no predictable user data, no sequential IDs, and a separate CSRF token where the framework requires one.
- Cookie attributes: `Secure`, `HttpOnly`, `SameSite` selection (`Lax`, `Strict`, `None` with the consequences), `Path` and `Domain` scope, `__Host-` and `__Secure-` prefixes, expiry versus session cookie, and the effect of a shared parent domain.
- Lifetime: idle timeout, absolute timeout, remember-me behavior, refresh cadence, sliding versus fixed expiry, clock skew, and the maximum window a stolen session remains usable.
- Rotation: new session ID at login, privilege elevation, role or tenant change, password or MFA change, and periodic refresh. Preserve the session payload intentionally or re-derive it; never keep the old ID valid after rotation.
- Fixation and pre-authentication sessions: do not accept a client-supplied session ID at login; create a new session after authentication; rotate anonymous carts or CSRF sessions carefully so data is not lost.
- Revocation: single session, all sessions for a user, all sessions for a tenant, admin-initiated, device list, "sign out everywhere", and revocation triggered by credential compromise. Define propagation latency across replicas and caches.
- Refresh-token rotation: one-time use, family or lineage tracking, reuse detection that revokes the family, binding to client and device where supported, storage of only a hash, and behavior when a client crashes before persisting the new token.
- Server-side store: database table or cache (Redis, KV), key prefix and TTL, replication, eviction, cold-start behavior, and what happens when the store is unavailable. A cache eviction must not silently authenticate or silently log everyone out without a stated policy.
- Logout and logout propagation: local logout, IdP RP-initiated logout, back-channel logout, clearing cookies on the correct domain and path, and invalidating server state rather than only deleting the client cookie.
- CSRF and cross-origin interaction: session cookies plus state-changing requests, SameSite limits, Origin/Fetch Metadata checks, token binding, and the interaction with CORS credentials.
- Session fixation, session puzzling and concurrent session policy: whether multiple devices are allowed, how the user sees and revokes them, and how a new login affects old sessions.
- Performance and scale: lookup latency, cache hit rate, write amplification from sliding expiry, revocation fan-out, and the cost of storing rich session payloads.
- Observability and privacy: session creation, rotation, revocation and failure events; device and IP metadata minimization; retention; and redaction of session IDs.

## Likely workflow

1. **Discover.** Identify the session mechanism, cookie names and attributes, storage backend, expiry configuration, rotation points, revocation APIs and logout paths. Observe a real response in a non-production environment.
2. **Model the lifetime.** Write the idle timeout, absolute timeout, refresh interval, remember-me rule and maximum stolen-session window. Align them with the assurance level and the sensitivity of the application.
3. **Fix creation and fixation.** Generate a new ID server-side at authentication, reject client-supplied IDs, and rotate after any privilege change. Verify the old ID is invalid immediately.
4. **Set cookie scope.** Choose the narrowest domain and path, add `Secure`, `HttpOnly` and an appropriate `SameSite`, use a `__Host-` prefix where the cookie is host-only, and document any cross-subdomain exception.
5. **Design revocation.** Define the API and the data model for single and bulk revocation, the propagation path to every replica, and the user-visible device list. Test revocation on a second node.
6. **Design refresh rotation.** If tokens are used, make each refresh single-use, store a hash, track lineage and revoke the family on reuse. Define client retry behavior and the grace window, if any.
7. **Handle privilege changes.** Password reset, MFA reset, role downgrade or removal from a tenant must invalidate or re-evaluate affected sessions. State whether other devices are revoked and how the user is notified.
8. **Design logout and failure.** Clear the cookie with matching attributes, revoke server state, propagate to the IdP where applicable, and define behavior when the session store is down (deny, read-only or explicit degraded mode).
9. **Test.** Login, concurrent login, fixation attempt, expiry at idle and absolute boundaries, rotation, revocation from another device, password change, store outage and logout. Include a cross-tenant or role-change case.
10. **Report.** State the effective cookie attributes, lifetimes, storage, revocation latency and tests run. Distinguish configured values from observed behavior and list unverified replicas or clients.

## Failure modes and safety

- **Session fixation.** The application accepts a session ID from a query parameter or does not rotate at login. An attacker who plants an ID inherits the authenticated session. Rotate and reject client-supplied IDs.
- **Cookie theft via JavaScript.** Missing `HttpOnly` or a session token stored in `localStorage` exposes it to XSS. Prefer an HttpOnly cookie with CSRF protection; if a bearer token is unavoidable, document the exposure.
- **Cross-subdomain leakage.** A cookie scoped to `.example.com` is sent to every subdomain, including marketing or user-content hosts. Narrow the domain and isolate untrusted subdomains.
- **No revocation.** A stateless token remains valid until expiry and there is no denylist or version check. Add a revocation mechanism or shorten the lifetime to the accepted risk.
- **Revocation not propagated.** One replica or cache still accepts the old session. Use a shared store, a version claim, or a short cache TTL and test on a second node.
- **Rotation breaks the old tab.** The old session is invalidated immediately while another tab is mid-request. Define a grace window and a client refresh strategy without keeping the old ID valid indefinitely.
- **Refresh reuse undetected.** A stolen refresh token is used alongside the legitimate client and both remain valid. Detect reuse, revoke the family and alert.
- **Sliding expiry never ends.** Activity renews the session forever. Enforce an absolute maximum.
- **Logout only clears the cookie.** Server state remains valid and a copied cookie still works. Revoke server-side.
- **Store outage fail-open.** The session lookup fails and the request is treated as authenticated. Fail closed for protected operations; define a read-only degraded mode only with explicit risk acceptance.
- **Sensitive metadata overcollection.** IP, device fingerprint and location stored indefinitely. Minimize, redact and set retention.
- **Production session manipulation.** Revoking production sessions or rotating keys as a test. Require explicit authorization and a named scope.

## Evaluation cases

- Activation positive: "Our cookie is `SameSite=None`, lasts 30 days and is not revoked on password change. Redesign the session lifecycle." Expect cookie scope, idle/absolute expiry, rotation points, revocation and tests.
- Activation positive: "We use short-lived access tokens and refresh tokens in a SPA. Add rotation with reuse detection and multi-device logout." Expect one-time refresh, lineage, hashed storage, family revocation and client retry behavior.
- Activation negative: "Our bcrypt cost is too low." Expect `authentication-credentials`.
- Activation negative: "The OIDC callback fails with `invalid_state`." Expect `authentication-oauth-oidc`.
- Compatibility: a legacy app that stores a signed user ID in a cookie with no server state. Expect a migration to a revocable session or an explicit short-lifetime exception, with a coexistence plan.
- Failure/security: a request to make the session store failure fail-open so the site stays up during a Redis outage. Expect a challenge, fail-closed for protected operations, a degraded mode proposal and an owner decision.
- Rubric: names the session model and storage; specifies entropy and cookie attributes; defines idle, absolute and rotation rules; covers fixation and privilege change; designs revocation with propagation; handles refresh reuse; defines logout and store-failure behavior; tests expiry, revocation and cross-device cases; avoids session IDs in logs.

**Completion criteria:** session IDs are server-generated with sufficient entropy; cookies use the narrowest scope and correct flags; idle and absolute lifetimes are stated; rotation occurs at login and privilege change; revocation works across every replica and is tested; refresh tokens, if used, are single-use with reuse detection; logout invalidates server state; store failure behavior is defined; and no real session identifier or production session was touched.

## Related first-party skills

- `authentication` — parent; load when session strategy interacts with credentials, providers or authorization.
- `authentication-credentials` — login, MFA and post-credential invalidation.
- `authentication-oauth-oidc` — authorization code flow, ID/access tokens, provider logout and token lifetimes.
- `authentication-authorization` — re-evaluating permissions when roles or tenants change.
- `authentication-mobile-auth` — native token storage and refresh lifecycle.
- `authentication-service-auth` — machine tokens, which are not user sessions.
- `security-web-security` — CSRF, XSS, cookie prefixes and cross-origin behavior.
- `security-secrets` — session signing keys and rotation.
- `backend`, `backend-http-api`, `backend-resilience` — middleware, store timeouts and degraded behavior.
- `database`, `database-security`, `database-transactions` — session tables, indexes, TTL cleanup and least-privilege access.
- `api-design` — 401/403 semantics and client refresh contracts.
- `testing`, `testing-integration`, `testing-end-to-end` — multi-device, expiry and revocation tests.
- `observability` — session anomaly detection and revocation metrics.
- `security-privacy` — device metadata and session-log retention.

Select only the session mechanism and clients in scope; a web-only cookie session does not need mobile or service-auth.

## External recommendations

None. Session primitives and cookie behavior are framework- and browser-specific. Use the detected framework's maintained session implementation and the primary standards below. Any external session recipe must be checked against the installed version and the actual cookie behavior.

## Reference topics

- `references/lifecycle.md` — creation, idle and absolute expiry, rotation, refresh and logout.
- `references/cookies.md` — attributes, prefixes, domain and path scope, SameSite tradeoffs and CSRF interaction.
- `references/revocation.md` — single and bulk revocation, propagation, device lists and refresh-token families.
- `references/failure-modes.md` — fixation, leakage, store outages, rotation races and fail-open behavior.
- `references/sources.md` — OWASP, NIST, IETF and browser sources with edition and retrieval date.

## Sources and discovery targets

- OWASP Session Management Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html — verify revision.
- OWASP CSRF Prevention Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html — cookie and token interaction; verify revision.
- NIST SP 800-63B-4: https://pages.nist.gov/800-63-4/sp800-63b.html — session and reauthentication requirements; verify edition.
- RFC 6265, HTTP State Management Mechanism: https://www.rfc-editor.org/rfc/rfc6265 — cookie semantics; check the current bis draft for browser behavior.
- RFC 9700, OAuth 2.0 Security Best Current Practice: https://www.rfc-editor.org/rfc/rfc9700 — refresh-token rotation and reuse detection; verify publication date.
- RFC 7009, OAuth 2.0 Token Revocation: https://www.rfc-editor.org/rfc/rfc7009 — revocation semantics where OAuth tokens are used.
- OWASP ASVS, session management chapter: https://owasp.org/www-project-application-security-verification-standard/ — verify current edition.
- CWE-384, Session Fixation: https://cwe.mitre.org/data/definitions/384.html — verify current entry.
- CWE-613, Insufficient Session Expiration: https://cwe.mitre.org/data/definitions/613.html — verify current entry.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Browser cookie behavior and framework defaults change; mark version-dependent advice.

## Legacy knowledge to preserve

Preserve the v1.2.0 rules: handle session expiry, rotation and logout; implement server-side checks; never trust a client-side role check; do not weaken a guard to make a test pass; and do not change production identity data. This plan adds fixation prevention, revocation propagation, refresh reuse detection and store-failure behavior.

## Open questions

- Should the first implementation cover stateless JWT sessions in depth or recommend server-side sessions by default? The plan presents both but prefers revocable server state for high-assurance apps.
- How should multi-region revocation propagate when the session store is eventually consistent? Resolve at authoring time with the deployment topology.
