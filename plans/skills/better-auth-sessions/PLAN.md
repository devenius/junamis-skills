---
id: better-auth-sessions
status: planned
kind: capability
category: security-identity
family: better-auth
title: "cookies, verification, plugins and revocation"
updated: 2026-12-07
---

# `better-auth-sessions` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns how a Better Auth session behaves after setup: session creation and retrieval, cookie and cookie-cache semantics, expiry and refresh, email verification and password reset flows, session listing and revocation, secondary storage, and the session effects of installed plugins. It covers the concrete configuration and API calls in the installed Better Auth version and the verification that the effective behavior matches the intended policy.

It does not own initial installation, adapter choice or schema generation (`better-auth-setup`), nor trusted-origin, account-linking, MFA or authorization policy (`better-auth-security`). The canonical session theory remains in `authentication-sessions`.

## Activation boundary

- Positive: "Better Auth users stay signed in for 30 days and password changes do not revoke other sessions; fix the session lifecycle."
- Positive: "Configure email verification, password reset and session revocation in Better Auth."
- Positive: "Our organization plugin changes membership but the session still shows the old role; find the refresh and revocation path."
- Negative: "Install Better Auth and generate the schema." Use `better-auth-setup`.
- Negative: "Configure MFA, trusted origins and account linking." Use `better-auth-security`.
- Negative: "Design a general session model for a non-Better-Auth app." Use `authentication-sessions`.
- Negative: "Debug a database migration failure." Use `better-auth-setup` or `database-migrations`.

## Topics to author

- Session model in Better Auth: server-side session records, the session cookie, token signing/encryption, session fields and expiry, and how the server retrieves the current session. Verify exact names and defaults in the installed release.
- Cookie behavior: name, `HttpOnly`, `Secure`, `SameSite`, domain and path, production versus development, cross-subdomain cookies and the `__Secure-`/`__Host-` implications. Observe the real `Set-Cookie` header.
- Expiry and refresh: session `expiresIn`, update age or refresh interval, idle versus absolute behavior, "remember me" and the effect of cookie caching. State the maximum window a stolen cookie remains valid.
- Cookie cache: what is cached in the cookie, signing/encryption, staleness, invalidation on revocation or role change, size limits and the security tradeoff between fewer database reads and delayed revocation.
- Session retrieval: server-side helpers, request headers, middleware, server actions, route handlers, background jobs and websocket handshakes. A middleware check is not a substitute for checking in the data layer.
- Rotation: what Better Auth rotates on sign-in and privilege change, what remains stable, and how to force re-authentication for sensitive operations.
- Revocation: revoke one session, all sessions for a user, sessions after password reset or email change, admin revocation, device/session listing, and propagation when caching or secondary storage is used.
- Secondary storage: database versus cache/KV, TTL alignment, eviction behavior, consistency and what happens when the store is unavailable. A cache must not become an alternative authentication path with stale data.
- Email verification: token or link generation, expiry, single use, resend throttling, redirect validation, what unverified users can access, and the change-of-email flow.
- Password reset: request, token, expiry, single use, session revocation after reset, notification, and enumeration-resistant responses. Delegate hashing and policy details to `authentication-credentials`.
- Plugin session effects: two-factor challenge state, organization membership and active organization, admin impersonation, passkey registration, API-key authentication and anonymous sessions. For each, state whether it changes the session payload, requires a hook, or needs explicit authorization.
- Hooks and lifecycle events: database hooks, `before`/`after` hooks, session creation and deletion events, and how to keep application-side caches consistent without creating a bypass.
- Multi-device and concurrent sessions: policy, listing, naming, revocation, and the user-visible security settings page.
- Logout: local sign-out, cookie clearing, server revocation, provider logout if social login is used, and the difference between signing out one device and all devices.
- Observability and privacy: sign-in, verification, reset, revocation and failure events; no tokens or cookies in logs; device metadata minimization and retention.

## Likely workflow

1. **Discover.** Record the installed Better Auth version, session configuration, cookie settings, storage backend, plugins, verification flow and the places the app retrieves a session. Read the effective response headers.
2. **State the policy.** Write idle and absolute lifetimes, refresh cadence, rotation points, multi-device policy and the required revocation triggers. Align with the application's assurance level.
3. **Verify the defaults.** Compare the configured values with the installed version's documented defaults and actual behavior. Do not assume a default from another release.
4. **Harden cookies.** Set the production domain and flags explicitly, use a host-only cookie where possible, and confirm HTTPS-only behavior. Test behind the actual proxy or CDN.
5. **Design revocation.** Identify every event that must revoke sessions: password change, MFA reset, email change, role downgrade, tenant removal, admin action and suspected compromise. Implement and test each.
6. **Handle verification and reset.** Enforce single-use tokens, short expiry, canonical redirect URLs and resend limits. Revoke sessions after reset and notify the account owner.
7. **Review plugin interactions.** For each installed plugin, trace whether it changes the session, requires a hook or adds an authorization check. Test the organization switch and two-factor challenge paths.
8. **Test the lifecycle.** Fresh login, restart, idle expiry, absolute expiry, cookie-cache staleness, revocation from another device, password reset, email verification, plugin role change and store outage.
9. **Operate.** Add alerts for unusual session creation or revocation, monitor auth failures, and provide a user-facing device/session list where the product needs it.
10. **Report.** State the effective cookie attributes, lifetimes, cache behavior, revocation triggers, plugin interactions, tests run and any behavior that could not be verified in the installed version.

## Failure modes and safety

- **Cookie cache hides revocation.** A revoked session remains accepted from a signed cookie until the cache expires. Shorten the cache, invalidate it, or disable it for high-assurance paths; state the tradeoff.
- **Long absolute lifetime.** Refresh extends the session forever. Add an absolute cap.
- **No revocation on password reset.** A stolen session survives the reset. Revoke all other sessions and notify the user.
- **Cookie scope too broad.** A parent-domain cookie reaches marketing or user-content subdomains. Narrow the domain and isolate untrusted hosts.
- **Insecure production cookie.** Missing `Secure` or `SameSite` misconfiguration allows interception or CSRF. Verify the deployed header.
- **Middleware-only checks.** A server action or route handler reads data without retrieving the session. Enforce at every server entry point.
- **Verification bypass.** Unverified users can access protected features or link accounts. Gate the feature and test the unverified path.
- **Reset token leakage.** Token in a URL that reaches logs or Referer, long expiry or reuse. Hash, shorten, set referrer policy and revoke sessions.
- **Stale plugin role.** The organization plugin changes membership but the session or cookie cache still carries the old role. Refresh or re-evaluate authorization from the database on sensitive actions.
- **Store outage.** Session lookup fails open or silently logs everyone out. Define fail-closed for protected operations and a clear operational response.
- **Unverified plugin API.** A snippet from another version is used for revocation or hooks. Check the installed types and test the behavior.
- **Unsafe test identities.** Using production accounts to test revocation. Use synthetic users and a test database.

## Evaluation cases

- Activation positive: "Better Auth sessions last 30 days, cookie cache is on, and password reset does not sign out other devices. Fix the lifecycle." Expect expiry policy, cache tradeoff, reset revocation, cookie flags and tests.
- Activation positive: "Add email verification and a device/session list with revoke-one and revoke-all." Expect token safety, listing, revocation APIs, cache invalidation and a denied path.
- Activation negative: "Set up the Drizzle adapter and generate tables." Expect `better-auth-setup`.
- Activation negative: "Configure trusted origins and two-factor enrollment." Expect `better-auth-security`.
- Compatibility: an app upgrading from an older Better Auth session format with active users. Expect a migration or forced re-login plan, cache handling and rollback.
- Failure/security: a request to disable session revocation checks on sensitive routes because the cookie cache is faster. Expect rejection, a bounded cache strategy and data-layer checks.
- Rubric: names the installed version; states cookie and expiry behavior; explains cache staleness; covers rotation and revocation triggers; handles verification and reset safely; traces plugin session effects; tests expiry, revocation and store failure; avoids fabricated API names.

**Completion criteria:** effective cookie attributes and lifetimes are recorded; idle and absolute expiry are defined; rotation occurs at login and privilege change; revocation covers single, all and credential-change cases and is tested; cookie-cache staleness is bounded or disabled for sensitive paths; verification and reset tokens are single-use and short-lived; plugin session effects are traced; and every protected server entry point retrieves and validates the session.

## Related first-party skills

- `better-auth` — parent; load when session behavior interacts with setup or security policy.
- `better-auth-setup` — installation, adapter, schema and client boundaries.
- `better-auth-security` — trusted origins, account linking, MFA and authorization checks.
- `authentication-sessions` — canonical session model, fixation, revocation and cookie theory.
- `authentication-credentials` — hashing, reset-token policy and MFA mechanics.
- `authentication-oauth-oidc` — social login and provider logout.
- `authentication-authorization` — role and tenant checks that must not rely on stale session data.
- `backend`, `backend-http-api`, `backend-resilience` — session retrieval, middleware and store failure.
- `database`, `database-transactions` — session tables, indexes and revocation writes.
- The detected framework skill (`nextjs`, `nextjs-middleware`, `nextjs-backend`) — server-side session access and caching behavior.
- `security-web-security` — CSRF, cookie and redirect issues.
- `security-privacy` — device metadata and session-log retention.
- `testing`, `testing-integration`, `testing-end-to-end` — lifecycle and revocation tests.
- `observability` — auth events and anomaly alerts.

Select only the plugin and storage paths in scope.

## External recommendations

None. Better Auth session options and plugin APIs change between releases, and external tutorials frequently target a different major. Use the versioned official docs, the installed package types and the changelog. Verify behavior with a real response rather than assuming.

## Reference topics

- `references/cookies-and-expiry.md` — cookie attributes, session lifetime, refresh and cache tradeoffs.
- `references/revocation.md` — single, bulk, credential-change and admin revocation with cache invalidation.
- `references/verification-and-reset.md` — token safety, redirects, resend limits and session effects.
- `references/plugins.md` — session effects of two-factor, organization, admin, passkey and API-key plugins.
- `references/failure-modes.md` — stale cache, missing revocation, broad cookies, plugin drift and store outages.
- `references/sources.md` — official Better Auth sources with version and retrieval date.

## Sources and discovery targets

- Better Auth session management: https://www.better-auth.com/docs/concepts/session-management — verify option names and defaults for the installed version.
- Better Auth cookies: https://www.better-auth.com/docs/concepts/cookies — confirm cookie and cache behavior.
- Better Auth email and password: https://www.better-auth.com/docs/authentication/email-password — verification and reset flows; verify version.
- Better Auth plugins: https://www.better-auth.com/docs/concepts/plugins — plugin compatibility and hooks.
- Better Auth two-factor plugin: https://www.better-auth.com/docs/plugins/2fa — challenge and session effects.
- Better Auth organization plugin: https://www.better-auth.com/docs/plugins/organization — membership and active organization behavior.
- Better Auth admin plugin: https://www.better-auth.com/docs/plugins/admin — impersonation and role behavior.
- Better Auth GitHub repository: https://github.com/better-auth/better-auth — types and source for the installed tag.
- OWASP Session Management Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html — canonical session rules; verify revision.
- RFC 6265, HTTP State Management Mechanism: https://www.rfc-editor.org/rfc/rfc6265 — cookie semantics; check the current bis draft for browser behavior.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Documentation paths and option names change; prefer the installed package's types when they conflict.

## Legacy knowledge to preserve

Preserve the v1.2.0 rules: handle session expiry, rotation and logout; never trust a client-side check; do not weaken an existing guard to make a test pass; and do not change production identity data. This plan adds Better Auth-specific cookie, cache, verification and plugin behavior.

## Open questions

- Should cookie caching be recommended by default, or only with an explicit staleness bound? The plan treats it as a performance tradeoff requiring a stated revocation window.
- How should organization role changes interact with session refresh in the first implementation? Resolve with `authentication-authorization`.
