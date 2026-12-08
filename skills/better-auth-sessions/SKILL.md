---
name: better-auth-sessions
description: "Control how a Better Auth session behaves after setup: the server-side session record and cookie, idle and absolute expiry, freshness, cookie caching and its revocation window, secondary storage, email verification and password reset effects, single and bulk revocation, multi-device sessions, and the session changes introduced by installed plugins. Use when sessions last too long, survive a password change, are stale after a role change, or cannot be revoked."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: better-auth
  category: security-identity
  kind: capability
---

# Better Auth sessions

A Better Auth session is a server-side record identified by an opaque token stored in the `session_token` cookie. The behaviour that surprises teams is the interaction between four independent controls: `expiresIn` and `updateAge` (how long the record lives and when it slides), `freshAge` (whether a recent re-authentication is required), `cookieCache` (a signed or encrypted copy that can outlive revocation), and secondary storage (where the record lives and what happens when it is unavailable). Plugins add a fifth: they can change the active organization, introduce a pending two-factor state, impersonate a user, or replace the session after enrollment.

This capability owns the Better Auth configuration and API calls for that behaviour. Protocol-neutral session theory — fixation, cookie design, rotation, refresh families — remains in `authentication-sessions`.

Version anchor: Better Auth stable **1.7.30** (2026-12-07); 1.8.0 was at **beta.13**. Defaults and option names are release-specific; verify them in the installed package.

## Purpose and activation

Activate when the task is to:

- set idle and absolute session lifetimes and explain the maximum stolen-cookie window;
- decide whether cookie caching is acceptable and for how long revocation may lag;
- move sessions to Redis or another secondary storage without creating a stale-auth path;
- make password change, password reset, email change or role change revoke the right sessions;
- add a device/session list with revoke-one and revoke-all;
- configure email verification or password reset and their session effects;
- trace why an organization role, two-factor state or impersonation marker is stale;
- review a session configuration before a security review;
- recover from a session store outage or a mass logout after a deploy.

Outcome: a written session policy, observed cookie attributes, a stated cache staleness bound, named revocation triggers, plugin interactions traced, and tests for expiry, revocation and store failure.

## When not to use

- **Installing packages, choosing an adapter, generating schema or mounting the handler.** Use `better-auth-setup`.
- **Trusted origins, CSRF posture, account linking, MFA enrollment policy or plugin authorization.** Use `better-auth-security`.
- **Password hashing, reset-token algorithm or TOTP mechanics.** Use `authentication-credentials`.
- **OAuth/OIDC message validation, ID-token checks or provider logout protocol.** Use `authentication-oauth-oidc`.
- **Generic session model, fixation, refresh families or cookie-prefix theory.** Use `authentication-sessions`.
- **Application roles, tenancy and object checks.** Use `authentication-authorization`; a session field is not an authorization decision.
- **Signing-key custody and rotation tooling.** Use `security-secrets`.
- **Revoking real users or rotating production secrets to test.** Require explicit authorization and a named scope.

## Project discovery

Record evidence before changing a lifetime. Observe a real response; do not infer from defaults.

| Area | Evidence to collect |
|---|---|
| Installed version | Resolved `better-auth`, adapter and plugin versions; the changelog for the exact range. |
| Storage | Database only, secondary storage only, or both; `storeSessionInDatabase` and `preserveSessionInDatabase`; eviction and TTL policy. |
| Session config | `expiresIn`, `updateAge`, `freshAge`, `disableSessionRefresh`, `deferSessionRefresh`, `cookieCache` settings. |
| Cookie | Observed name and prefix, `HttpOnly`, `Secure`, `SameSite`, `Domain`, `Path`, expiry, and whether `session_data` is present. |
| Retrieval points | Server components, route handlers, server actions, middleware, jobs, websocket handshakes and API routes that call `getSession`. |
| Revocation triggers | Password change, reset, email change, MFA reset, role or tenant change, admin action, suspected compromise. |
| Verification and reset | Email verification config, reset token expiry, whether reset revokes sessions, notification path. |
| Plugins | Two-factor, organization, admin, multi-session, passkey, API key; the session fields and endpoints each adds. |
| Failure behaviour | What a protected request does when the session store times out, is evicted or is read-only. |
| Clients | Browser, SPA, mobile web wrapper, native; which share a cookie jar and which need device listing. |
| Observability | Session create, revoke, verification and reset events; redaction and retention. |

If cookie caching is enabled, record `maxAge` and the strategy. If secondary storage is configured, record whether sessions are also persisted to the database. These two answers determine the real revocation latency.

## Workflow

1. **Read the current behaviour.** Log in on a non-production origin, capture `Set-Cookie`, decode nothing sensitive, and note the record's `expiresAt`. Compare configured values with what the response and database actually show.
2. **Write the policy.** Idle lifetime, absolute cap, refresh cadence, freshness window, multi-device allowance, cache staleness bound and revocation triggers. Align with the assurance level of the product.
3. **Set expiry deliberately.** `expiresIn` is the record lifetime in seconds; `updateAge` is how often use extends it. A sliding refresh with no absolute cap means an active session never ends — decide whether that is acceptable and say so.
4. **Choose the cache posture.** Leave `cookieCache` off, or bound `maxAge` and accept that revocation can lag by that window on other devices. Use `disableCookieCache` for high-assurance reads and state the trade-off.
5. **Harden the cookie.** Confirm `HttpOnly` and `Secure` in production, a deliberate `SameSite`, host-only scope unless cross-subdomain is required, and a deletion that matches the creation scope.
6. **Design revocation.** Map each trigger to `revokeSession`, `revokeOtherSessions` or `revokeSessions`, and decide what happens to cached session data and secondary storage. Password reset does not revoke by default; enable it deliberately.
7. **Handle verification and reset.** Keep tokens single-use and short-lived, validate redirect targets, throttle resends, and revoke sessions after a reset or email change where the risk requires it.
8. **Trace plugin effects.** For each plugin, note whether it adds a session field, requires a fresh session, replaces the session, or introduces a pending state. Test the organization switch and the two-factor challenge.
9. **Enforce at every entry point.** Middleware is not enough. Every route handler, server action, job and websocket handshake retrieves the session itself; missing or invalid means deny.
10. **Test and report.** Exercise idle and absolute expiry, cache staleness, revocation from another device, password reset, verification, plugin role change, store outage and logout. Record what was observed and what was not.

### Session lifetime model

| Control | What it does | Policy question |
|---|---|---|
| `expiresIn` | Sets the session record's lifetime, default 604800 seconds (7 days) | What is the absolute maximum a stolen cookie stays valid? |
| `updateAge` | Extends expiry when the session is used after this interval, default 86400 seconds | Does activity slide the session forever, or is there an absolute cap? |
| `disableSessionRefresh` | Stops the sliding refresh entirely | Is a fixed lifetime simpler for the risk profile? |
| `deferSessionRefresh` | Makes GET read-only and returns `needsRefresh` | Are reads routed to a read replica that cannot write? |
| `freshAge` | Marks a session fresh only within this window, default one day | Which sensitive actions require re-authentication? |
| `cookieCache.maxAge` | Bounds how long cached session data is trusted | How long may a revoked session still work on another device? |

`freshAge: 0` disables the freshness check. Do that only with an explicit decision, because it removes the re-authentication gate for actions that rely on it.

### Storage model

| Model | Revocation latency | Trade-off |
|---|---|---|
| Database only | Immediate on the next lookup | A database round trip per session read; index the token. |
| Secondary storage only | Immediate at the store | Eviction or an outage can sign everyone out or fail requests. |
| Both (`storeSessionInDatabase: true`) | Immediate in the store; database is the durable copy | More writes; lookup checks the store first, then the database. |
| Preserve on revoke (`preserveSessionInDatabase`) | Revoked row is marked ended | Useful for audit; ensure it can never be restored as live. |
| Cookie cache on top | Up to `maxAge` on other devices | Fewer reads, delayed revocation; state the window. |

A cache must never become an alternative authentication path. If storage is unavailable, protected operations fail closed with a safe error; they do not fall back to an unverified cookie.

## Correctness, security and operations

**Correctness.** A session is valid only when the token exists, the record is unexpired, the user still exists and the revocation state is current. Test idle and absolute boundaries separately. Logout must clear the cookie with the same name, path and domain and remove the server record. A plugin that replaces the session must preserve the intended creation time where freshness matters.

**Security.** Keep the session token out of logs, URLs and error output. A parent-domain cookie reaches every subdomain, including previews and user-content hosts; use host-only unless sharing is required. Cookie caching is a deliberate availability-versus-revocation trade. Password reset, email change and MFA reset are credential events and should revoke other sessions. Impersonation must be audited and time-bounded.

**Performance.** Every session read is a lookup. Use the database index on the token, keep the store close to the app, and cap timeouts. Cookie caching removes reads at the cost of staleness. Secondary storage adds a network dependency; measure p95 and error rate, not only the happy path.

**Operations.** Emit value-free events for session creation, revocation, verification, reset and store failure. Alert on revocation spikes, store error rate and unusual session creation. Define the degraded mode in writing, with an owner. Test revocation on a second replica, not only locally.

**Version-dependent advice.** Cookie names, cache strategies, defaults and plugin session effects change between releases. Verify against the installed types and observed response.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Cache hides revocation | A revoked session still works on another device | Shorten `maxAge`, disable the cache, or bypass it for sensitive reads |
| Sliding expiry forever | A session never ends while active | Add an absolute cap or disable refresh; state the policy |
| No revocation on reset | A stolen session survives a password reset | Enable reset revocation or revoke explicitly; notify the user |
| Broad cookie scope | Session sent to marketing or preview hosts | Host-only cookie, isolate untrusted hosts, rotate exposed sessions |
| Insecure production cookie | Missing `Secure`, or `SameSite=None` without a reason | Fix attributes, observe the deployed header |
| Middleware-only check | A route handler or action reads data without a session check | Enforce at every server entry point; add denied tests |
| Verification bypass | Unverified users reach protected features | Gate the feature, test the unverified path, check plugin behavior |
| Reset token leakage | Token in a URL that reaches logs or referrers | Short expiry, single use, referrer policy, session revocation |
| Stale plugin role | Organization change not reflected in the session | Re-read membership for sensitive actions; refresh or revoke |
| Store outage fails open | A lookup error is treated as authenticated | Fail closed, safe `401`/`503`, alert, documented degraded mode |
| Store eviction logs everyone out | Sessions live only in an evictable cache | Persist to the database or accept and document the policy |
| Mass logout after deploy | Cookie or secret format changed | Check the changelog, align nodes, plan forced re-authentication |
| Unsafe test identities | Production accounts used to test revocation | Synthetic users on a disposable database |

## Verification and completion criteria

- **Cookie:** observed `Set-Cookie` shows the expected name, `HttpOnly`, `Secure`, `SameSite`, `Domain`, `Path` and lifetime; deletion matches.
- **Expiry:** idle and absolute boundaries tested with a controlled clock; the response is unauthenticated, not a stale page.
- **Cache:** with caching on, a revoked session's acceptance window is measured and documented; sensitive reads bypass it.
- **Revocation:** single session, all sessions and credential-change revocation take effect on a second replica within the stated bound.
- **Reset:** password reset invalidates other sessions when configured, the token is single-use and short-lived, and the user is notified.
- **Verification:** the unverified path is denied where required; resend is throttled; the link is single-use.
- **Plugins:** organization switch, two-factor challenge, impersonation and multi-session listing behave as documented for the installed version.
- **Store failure:** timeout and eviction simulated; protected requests fail closed and the alert fires.
- **Privacy:** logs contain no session token, reset token or unnecessary device metadata.

Complete when effective cookie attributes, lifetimes, cache staleness and storage behaviour are recorded; revocation covers single, all and credential-change cases and was tested; plugin session effects are traced; every protected server entry point retrieves and validates the session; and no production session or identity was touched without authorization. State which checks were not run.

## Related first-party skills

- `better-auth` — parent; version discovery, adapter, handler and plugin selection.
- `better-auth-setup` — install, adapter, schema and client boundaries.
- `better-auth-security` — origins, linking, MFA policy and plugin authorization.
- `authentication-sessions` — canonical session model, fixation, rotation, refresh and cookie theory.
- `authentication-credentials` — hashing, reset-token policy and MFA mechanics.
- `authentication-oauth-oidc` — social login, provider tokens and provider logout.
- `authentication-authorization` — role and tenant checks that must not rely on stale session data.
- `backend`, `backend-http-api`, `backend-resilience` — session retrieval, middleware and store failure handling.
- `database`, `database-transactions` — session tables, token indexes and revocation writes.
- `redis`, `redis-caching`, `redis-operations` — secondary-storage topology, TTL and eviction.
- `nextjs`, `nextjs-backend`, `nextjs-middleware`, `nextjs-caching` — server-side session access and request caching.
- `security`, `security-web-security`, `security-privacy` — cookie/CSRF depth, device metadata and retention.
- `testing`, `testing-integration`, `testing-end-to-end` — lifecycle, revocation and denial tests.
- `observability`, `observability-logging` — auth events, alerting and redaction.
- `reliability-incident-response` — mass-logout or store-outage response.
- `email` (planned) — verification and reset delivery.

## External recommendations

None. Better Auth session options, cookie-cache strategies and plugin APIs change between releases, and external tutorials frequently target another major. Use the versioned official documentation, the installed package's types and the changelog, and verify behaviour with a real response rather than assuming a default.

## Sources

- Better Auth, *Session management* — session table, expiry, freshness, cookie cache, secondary storage and stateless mode, https://www.better-auth.com/docs/concepts/session-management — accessed 2026-12-08.
- Better Auth, *Cookies* — names, prefix, attributes, cross-subdomain and secure cookies, https://www.better-auth.com/docs/concepts/cookies — accessed 2026-12-08.
- Better Auth, *Options reference* — `session`, `emailAndPassword`, `emailVerification`, `account`, https://www.better-auth.com/docs/reference/options — accessed 2026-12-08.
- Better Auth, *Two-Factor Authentication* — challenge state and trusted devices, https://www.better-auth.com/docs/plugins/2fa — accessed 2026-12-08.
- Better Auth, *Multi-session* — device sessions, switching and maximum sessions, https://www.better-auth.com/docs/plugins/multi-session — accessed 2026-12-08.
- Better Auth, *Releases* — v1.7.30 stable and v1.8.0-beta.13 pre-release, both 2026-12-07, https://github.com/better-auth/better-auth/releases — accessed 2026-12-08.
- OWASP, *Session Management Cheat Sheet*, living document, https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html — accessed 2026-12-08.

Version note: defaults and cache behaviour are tied to the documentation read on 2026-12-08. Confirm the installed version's values and observe the deployed cookie before quoting a lifetime.

## Reference map

| File | Load when |
|---|---|
| [Cookies and expiry](references/cookies-and-expiry.md) | Setting lifetimes, freshness, cookie attributes, cache strategy and the staleness trade-off. |
| [Revocation](references/revocation.md) | Designing single, bulk, credential-change and admin revocation, with cache and storage invalidation. |
| [Verification and reset](references/verification-and-reset.md) | Making verification and reset tokens single-use, short-lived and session-aware. |
| [Plugin sessions](references/plugins.md) | Tracing two-factor, organization, admin, multi-session and passkey effects on the session. |
| [Sources](references/sources.md) | Checking a session default, cookie claim or plugin behaviour against a version and date. |
