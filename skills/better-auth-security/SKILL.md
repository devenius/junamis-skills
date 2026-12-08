---
name: better-auth-security
description: "Harden a Better Auth deployment: exact trusted origins, CSRF and cookie posture, account-linking and verified-email policy, MFA and passkey enforcement, organization/admin/API-key authorization, secret rotation and abuse controls. Use when reviewing a Better Auth config before launch, fixing a social-account takeover, requiring MFA for admins, or scoping plugin roles and machine keys."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: better-auth
  category: security-identity
  kind: capability
---

# Better Auth security

## Purpose and activation

Own the security policy enforced through Better Auth: which origins may start or finish authentication, whether identities may be linked, what assurance a privileged action requires, which plugin roles and keys are trusted, and where authorization must live outside the library. The deliverable is a written origin policy, a linking rule, an MFA/step-up policy, a plugin-authorization map, an abuse-control set, and tests for the takeover and cross-tenant paths.

Activate when:

- a Better Auth config is being reviewed before launch or after a penetration test;
- a social login with a matching email signs into an existing account;
- MFA, passkeys or step-up must be required for admins, support or sensitive actions;
- organization, admin or API-key plugin roles grant more than the product intends;
- CSRF or origin checks were disabled to make a client work;
- auth secrets, cookie settings or rate limits need a security review;
- the installed version must be checked against release notes and advisories.

This skill owns the policy and its configuration in Better Auth. It does not own installation, schema or adapter work, ordinary session lifetime, protocol validation or the application's authorization model.

## When not to use

- **Install, adapter, schema generation, handler or client mounting.** Use `better-auth-setup`.
- **Session expiry, cookie cache, rotation, revocation and device lists.** Use `better-auth-sessions`; this skill sets security policy around them.
- **Password hashing, reset tokens, TOTP mechanics or recovery UX.** Use `authentication-credentials`; this skill decides when a factor is required.
- **OAuth/OIDC state, PKCE, redirect and token validation theory.** Use `authentication-oauth-oidc`.
- **Designing RBAC/ABAC, ownership or tenant policy.** Use `authentication-authorization`; this skill maps Better Auth roles into that model.
- **Secret storage, rotation mechanics and leak response.** Use `security-secrets`; this skill names the auth-specific keys and rotation constraints.
- **CSRF, cookie and redirect depth outside auth.** Use `security-web-security`.
- **Changing production identity data, rotating live secrets or testing with real users.** Require explicit authorization and a non-production scope.

## Project discovery

Record evidence; do not infer security posture from a tutorial or from the UI.

| Area | Evidence to collect |
|---|---|
| Version | Installed `better-auth`, each plugin package, adapter and framework versions; Node runtime. |
| Origins | `baseURL`, `trustedOrigins`, wildcard entries, preview-deployment strategy, proxy and forwarded-header configuration. |
| Cookies | Observed `Set-Cookie`: name/prefix, `Secure`, `HttpOnly`, `SameSite`, `Domain`, `Path`, lifetime; `crossSubDomainCookies`; cookie cache. |
| CSRF | `advanced.disableCSRFCheck` and `disableOriginCheck`; custom routes calling `auth.api`; embedded/native clients. |
| Providers | Provider IDs, redirect URIs, scopes, trusted providers, email-verification behavior, account table shape. |
| Linking | `accountLinking` options, implicit linking, manual linking UI, unlink path, last-account protection. |
| MFA | `twoFactor()` and passkey plugins, enrolled factors, backup codes, trusted-device window, enforcement by role. |
| Authorization | Organization/admin plugin roles, active-organization source, every server-side resource check, impersonation path. |
| Machine access | API-key plugin config, scopes/permissions, expiry, rate limits, ownership (user or organization). |
| Abuse controls | Built-in and edge rate limits, proxy IP handling, enumeration behavior, email-send limits. |
| Secrets | `BETTER_AUTH_SECRET` source, versioned `secrets`, provider client secrets, environment separation, rotation history. |
| Advisories | Current release notes and GitHub security advisories for the exact installed versions. |

## Workflow

1. **Freeze the version picture.** Record the installed `better-auth` release and each plugin. Better Auth 1.7.30 was the stable line and 1.8 was in beta at the time of writing; packages and plugins version independently. Read the installed types and the matching docs before naming an option.
2. **Map trust transitions.** List every path that creates, links, elevates, impersonates or revokes an identity. For each, state the evidence required and what happens when it is missing. Include OAuth, email/password, OTP, passkeys, invitations, admin creation and API keys.
3. **Lock origins.** Replace `*` and broad subdomain patterns with exact scheme, host and port per environment. Keep localhost out of production. Remove wildcard preview origins or replace them with a controlled per-preview allowlist.
4. **Keep CSRF protection on.** Do not set `advanced.disableCSRFCheck`. Do not set `disableOriginCheck`: current docs state it also disables CSRF for backward compatibility, so it is not a narrow redirect-only switch. Fix the client to send a non-simple request or same-origin credentials.
5. **Audit custom routes.** `auth.handler` performs origin and Fetch Metadata checks; a direct `auth.api` call does not. Any cookie-authenticated route that mutates state must check `Origin`/Fetch Metadata and validate `callbackURL`, `errorCallbackURL`, `newUserCallbackURL` and `redirectTo` itself.
6. **Decide the linking policy.** Use the provider subject (`providerId` + `accountId`), not email, as the stable external identity. Automatic linking requires a provider-verified email unless a named provider is explicitly trusted. Prefer `disableImplicitLinking: true` with an authenticated, explicit link step. Do not enable `allowDifferentEmails` without a product reason. Test an attacker-controlled provider account that claims a victim's email.
7. **Set the assurance policy.** Install MFA/passkeys only with an enforcement rule. Require MFA for privileged roles and step-up for sensitive actions. Remember that the two-factor plugin's default challenge covers credential sign-in endpoints, not social, magic-link, email-OTP or passkey sign-in; add an explicit gate for those flows when the policy requires it. Provide recovery and protect factor reset.
8. **Push authorization into the application.** Map organization owner/admin/member and admin-plugin roles to local permissions. Derive the active organization and tenant from verified membership, never from a request field. Enforce on every resource read, write, export, job and admin path.
9. **Scope machine access.** Give API keys explicit permissions, expiry, rate limits and an owner (user or organization). Verify the key and required permissions at the callee. A valid key must not bypass user- or tenant-level authorization.
10. **Harden abuse and secrets.** Rate-limit sign-in, sign-up, reset, OTP and MFA; make duplicate sign-up responses enumeration-resistant; notify on factor and email changes. Keep the auth secret and provider secrets server-side, separate per environment, and rotate with the versioned mechanism. Check advisories, then report.

### Origin and CSRF posture

| Setting | Safe default | Risk if weakened |
|---|---|---|
| `trustedOrigins` | Exact production and staging origins. | Any listed site can start auth or receive a callback. |
| Wildcards | Avoid; a per-environment allowlist instead. | A compromised or attacker-registered subdomain joins the trust set. |
| `baseURL` | Fixed canonical HTTPS URL. | Wrong links, callback mismatch, mixed environments. |
| `trustedProxyHeaders` | Only behind a proxy that overwrites the headers. | A client can forge host/proto and change callbacks and links. |
| `disableCSRFCheck` | Never in a browser-facing deployment. | Cross-site requests can act with the user's cookies. |
| `disableOriginCheck` | Never; it also disables CSRF. | Open redirects and CSRF at once. |
| `crossSubDomainCookies` | Off unless every subdomain is trusted. | A marketing or user-content host can receive the session. |
| Rate-limit IP source | Proxy overwrites the header or `trustedProxies` is set. | Client-supplied `X-Forwarded-For` defeats per-IP limits. |

Verification, reset and invitation links must be built from the configured canonical origin, never from the request `Host` header. Send security notifications to the verified address, not to an address supplied in the request.

### Linking, MFA and plugin rules

- Link only after an authenticated session or a verified-email proof; show which account and provider is being linked.
- Treat a provider's `email_verified` claim as evidence only for that provider. An unverified claim is not ownership.
- Bind a linked identity to the provider configuration and subject; a token from another environment or issuer must not link or resolve a local user.
- Never let unlinking remove the last usable sign-in method; keep at least one credential, passkey or trusted provider.
- Require re-authentication before disabling MFA, regenerating backup codes, changing email or linking a new provider.
- Passkeys: set the relying-party ID and exact origins deliberately; use `authenticatorSelection: { userVerification: "required" }` for high-assurance actions. A passkey registration must not silently satisfy or bypass an MFA policy.
- Organization invitations: require verified email when invitation IDs can leak, and verify membership server-side on every request.
- Admin plugin: treat `adminUserIds` and role grants as break-glass. Time-box impersonation (default one hour), require a reason and emit an audit event. Banning revokes sessions; confirm that behavior before relying on it.
- API keys: show the key once, store only what the plugin stores, and never log it. Enforce permissions at the endpoint, not only at key verification.

### Secret handling

- Use a high-entropy `BETTER_AUTH_SECRET`; never commit it, ship it to the client or print it.
- Versioned secrets (`secrets` / `BETTER_AUTH_SECRETS`) allow non-destructive rotation for the same encryption purpose; new data carries a key version and old data is re-encrypted lazily.
- Moving from a shared key to purpose-specific keys changes pending OAuth/SAML state-cookie formats. Upgrade servers together and restart in-flight sign-ins; do not assume pending flows survive.
- Rotate provider client secrets and webhook secrets separately; keep development, staging and production values distinct.
- If a secret may be exposed, stop using it, rotate first, then clean artifacts. Do not test the value against a live service or paste it into a ticket.

## Correctness, security and operations

**Correctness.** Origins must match the deployed scheme, host and port exactly. A redirect allowlist must reject protocol-relative and backslash forms. Linking must be deterministic for duplicate emails and provider email changes. MFA must be required by policy, not merely available. An organization switch must re-evaluate permissions and invalidate caches keyed by the old membership.

**Security.** Deny by default. A valid session is identity, not permission. Never trust a client-supplied user, role, organization or tenant identifier. Hash or encrypt sensitive token material at rest where the library does not. Keep auth events (sign-in, link, MFA, role change, impersonation, revocation) with actor, target, result and correlation ID, but never tokens or full personal data. Treat email as a mutable attribute and the provider subject as the stable key.

**Performance.** Origin checks are cheap; avoid a per-request network lookup in a dynamic `trustedOrigins` function. Cache tenant-origin lookups with a bounded TTL. Rate limiting and MFA verification add latency; measure them and keep provider timeouts bounded. Session and permission caches must be invalidated on role, membership and factor changes.

**Operability.** Make policy changes reviewable and reversible. Alert on spikes in denied origins, failed MFA, account-lockout events, link attempts and impersonation. Record the installed versions and advisory review date. Test on a staging database with synthetic identities; never use production accounts for takeover tests.

**Version-dependent advice.** Option names, plugin packages, default challenge coverage and secret-rotation behavior change between Better Auth releases. Check the installed package and its types; do not copy an option from a different major line. Plugin documentation may describe a newer release than the one installed.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wildcard trusted origin | Any subdomain or preview URL can complete auth. | Replace with exact origins; remove the wildcard; test an unlisted origin. |
| CSRF disabled | State-changing auth routes accept cross-site requests. | Re-enable checks, fix the client, treat the exposure as an incident. |
| `disableOriginCheck` used narrowly | Redirects and CSRF are both disabled. | Remove it; allowlist redirects explicitly. |
| Link by unverified email | An attacker's provider account inherits a victim's account. | Require verified email or explicit linking; key on subject; audit affected accounts. |
| Email as primary key | Email change or alias collision merges identities. | Use provider subject plus a local canonical ID. |
| MFA available but not enforced | Admins can sign in with a password only. | Add role/action enforcement and test the bypass. |
| OAuth/passkey skips MFA | Policy assumes every sign-in is challenged. | Gate passwordless and social flows explicitly, or document the accepted risk. |
| Session treated as authorization | A signed-in user reaches another tenant by changing an ID. | Add resource-level checks and cross-tenant tests. |
| Client-supplied organization | The request selects the active organization. | Derive membership server-side; ignore request-selected IDs. |
| Over-broad API key | A key reaches admin or cross-tenant endpoints. | Scope permissions, expire keys, check at the callee. |
| Impersonation without audit | Support reads any tenant silently. | Require reason, expiry, consent where applicable and an audit event. |
| Spoofed forwarding header | Per-IP rate limits are bypassed. | Trust only a proxy that overwrites the header. |
| Version claim without evidence | "Latest, therefore safe" or an invented CVE. | Read the advisory for the exact version and record the review. |
| Production identity test | Real users are linked or reset to test. | Use a staging database and synthetic accounts. |

Report blocked work explicitly: the plugin behavior you could not confirm for the installed version, the deployed config you could not read, and the residual risk.

## Verification and completion criteria

- **Origins:** a request from an unlisted origin is rejected; a listed production origin succeeds; no wildcard exists in production configuration.
- **CSRF:** a cross-site form-style request to a state-changing auth route is rejected; a same-origin client flow succeeds.
- **Custom route:** a direct `auth.api` mutation without an origin check is rejected in review or test.
- **Linking:** a provider account with an unverified matching email cannot attach to an existing user; an authenticated explicit link succeeds; unlinking the last factor is blocked.
- **MFA:** a privileged account without a factor is forced to enroll or is denied; a normal account follows the documented policy; social/passkey flows follow the same gate or the exception is recorded.
- **Step-up:** a sensitive action requires a fresh factor; a stale session cannot perform it.
- **Authorization:** a valid session with insufficient role, ownership or membership receives a denial on direct API calls, exports, jobs and admin paths.
- **Organization:** a client-chosen organization ID cannot select a tenant the user does not belong to.
- **API key:** a key outside its permission, tenant or expiry is rejected; the key is absent from logs and client bundles.
- **Abuse:** repeated sign-in, OTP and MFA failures are rate-limited or locked without enabling trivial account denial of service; duplicate sign-up does not confirm existence.
- **Secrets:** no secret appears in the client bundle, logs or repository; rotation has a documented overlap and a denial check.
- **Advisories:** the exact versions and review date are recorded; no CVE or fixed-version claim is made without the advisory text.

Complete when the origin policy is exact per environment, CSRF is enabled with a working client flow, linking requires verified identity and a stable subject, MFA/step-up is enforced for privileged roles with safe recovery, every resource check exists outside the session, plugin and key access is scoped and audited, abuse paths are limited, and takeover and cross-tenant denial tests have been run without touching production identities.

## Related first-party skills

- `better-auth` — parent; load when security policy interacts with setup, adapters or sessions.
- `better-auth-setup` — config, adapter and schema changes needed to apply the policy.
- `better-auth-sessions` — session lifetime, cookie cache, rotation and revocation.
- `authentication-authorization` — canonical role, ownership and tenant model.
- `authentication-credentials` — password, MFA and recovery mechanics.
- `authentication-oauth-oidc` — state, PKCE, redirect and token validation for social providers.
- `authentication-sessions` — session theft, fixation and revocation theory.
- `security-web-security` — CSRF, cookies, redirects and XSS around auth pages.
- `security-secrets` — secret storage, rotation mechanics and leak response.
- `security-auditing` — independent finding severity and retest.
- `backend`, `backend-http-api` — server-side enforcement and middleware.
- `database-security` — identity, membership and API-key storage.
- `api-design-webhooks` — key scopes and webhook contracts.
- `testing`, `testing-integration`, `testing-end-to-end` — takeover, denial and plugin tests.
- `observability-logging` — auth audit events and redaction.
- `security-privacy` — identity data and audit retention.

Load only the providers, plugins and authorization surfaces in scope.

## External recommendations

None. Better Auth options and plugin behavior are version-specific, and external guidance may target a different release or an insecure default. Use the official versioned docs, the installed types, the repository advisories and the canonical authentication skills. Any external starter or plugin is unreviewed code.

## Sources

- Better Auth, *Security*, https://www.better-auth.com/docs/reference/security — accessed 2026-12-08. Trusted origins, CSRF disable options, cookies, rate limits, proxy headers, secret rotation.
- Better Auth, *User & Accounts*, https://www.better-auth.com/docs/concepts/users-accounts — accessed 2026-12-08. Account linking options, implicit linking, unlinking and profile updates.
- Better Auth, *Two-Factor Authentication*, https://www.better-auth.com/docs/plugins/2fa — accessed 2026-12-08. Enrollment, backup codes, trusted devices, lockout and challenge scope.
- Better Auth, *Passkey*, https://www.better-auth.com/docs/plugins/passkey — accessed 2026-12-08. RP ID, origins, user verification and registration modes.
- Better Auth, *Organization*, https://www.better-auth.com/docs/plugins/organization — accessed 2026-12-08. Roles, invitations, active organization and invitation verification.
- Better Auth, *Admin*, https://www.better-auth.com/docs/plugins/admin — accessed 2026-12-08. Roles, bans, sessions and impersonation.
- Better Auth, *API Key*, https://www.better-auth.com/docs/plugins/api-key — accessed 2026-12-08. Key creation, permissions, expiry, rate limits and ownership.
- Better Auth, *Security Advisories*, https://github.com/better-auth/better-auth/security/advisories — accessed 2026-12-08. Check the exact installed version; do not infer a CVE.
- OWASP, *Cross-Site Request Forgery Prevention Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *Authentication Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *Authorization Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — accessed 2026-12-08.
- NIST, *SP 800-63B-4, Digital Identity Guidelines: Authentication and Authenticator Management*, 2025 — accessed 2026-12-08.
- IETF, *RFC 9700, Best Current Practice for OAuth 2.0 Security*, January 2025 — accessed 2026-12-08.

Version anchors: Better Auth 1.7.30 stable and 1.8 beta were current at authoring; confirm the installed versions before quoting an option or default.

## Reference map

| File | Load when |
|---|---|
| [Origins and CSRF](references/origins-and-csrf.md) | Choosing trusted origins, proxy trust, cookie scope, preview deployments or a CSRF-compatible client flow |
| [Linking and MFA](references/linking-and-mfa.md) | Designing account linking, passkeys, second factors, step-up, recovery or trusted devices |
| [Authorization](references/authorization.md) | Mapping organization/admin roles and API keys to server-side permissions and tenant checks |
| [Failure modes](references/failure-modes.md) | Diagnosing takeover, wildcard origins, disabled CSRF, session-as-authorization or unsafe version claims |
| [Sources](references/sources.md) | Checking which Better Auth page, advisory or standard supports a claim and recording review evidence |
