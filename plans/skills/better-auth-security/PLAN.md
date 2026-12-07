---
id: better-auth-security
status: planned
kind: capability
category: security-identity
family: better-auth
title: "trusted origins, account linking, MFA and authorization checks"
updated: 2026-12-07
---

# `better-auth-security` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the security policy applied through Better Auth: which origins may initiate auth and receive callbacks, whether and how accounts are linked, how second factors and passkeys are required, which plugin roles and permissions are trusted, how API keys are scoped, and where application authorization must exist outside the auth library. It covers the security review of a Better Auth configuration and the concrete changes that reduce account takeover, CSRF, callback abuse and privilege escalation.

It does not own installation or schema (`better-auth-setup`), ordinary session lifecycle and verification (`better-auth-sessions`), the canonical protocol validation (`authentication-oauth-oidc`) or the general authorization model (`authentication-authorization`). It applies those to Better Auth.

## Activation boundary

- Positive: "Review our Better Auth config for trusted origins, account linking, MFA and organization roles before launch."
- Positive: "Users can link a social account by unverified email and take over an existing account; fix the linking policy."
- Positive: "Add the two-factor and organization plugins, require MFA for admins and ensure server-side permission checks."
- Negative: "Configure session expiry and cookie cache." Use `better-auth-sessions`.
- Negative: "Generate the database schema for the organization plugin." Use `better-auth-setup`.
- Negative: "Design an ABAC policy for document sharing." Use `authentication-authorization`.
- Negative: "Validate an OIDC token outside Better Auth." Use `authentication-oauth-oidc`.

## Topics to author

- Trusted origins: exact scheme, host and port for production, staging and local development; wildcard and parent-domain risk; preview deployments; the callback and CSRF checks that rely on origin; proxy and forwarded-header trust; and what happens when the origin is missing or malformed.
- CSRF posture: Better Auth's origin checks, the role of `SameSite` cookies, the danger of disabling CSRF protection, and the interaction with cross-subdomain cookies, embedded apps and native clients.
- Account linking: linking a social/provider account to an existing user; verified versus unverified email; `allowDifferentEmails`-style options and their risk; trusted versus untrusted providers; unlinking, last-login-method protection, and the rule that a provider email claim is not proof of ownership until verified.
- Session and identity binding: provider subject (`sub`) versus email as the stable identifier; issuer and audience binding; multiple accounts per user; duplicate identities; and what happens when a provider changes an email.
- MFA and two-factor: enabling the plugin, enrolling TOTP or passkeys, recovery codes, requiring MFA by role or tenant, step-up for sensitive actions, trusted-device behavior and reset. The plugin provides mechanics; the policy must be explicit.
- Passkeys: relying-party configuration, origin allowlist, user verification, account discovery, fallback and recovery. Do not let a passkey registration bypass an existing MFA requirement without a policy decision.
- Authorization outside the auth library: a valid session is not permission. Every resource access needs an application check for role, ownership or tenant. Organization and admin plugin roles must be mapped to application permissions and verified server-side.
- Organization and team roles: owner/admin/member semantics, invitation acceptance, role changes, removal, active organization selection, and the risk of trusting a client-supplied organization ID.
- Admin plugin: impersonation, user bans, role grants and session revocation. Require strong authorization, audit and a break-glass policy; impersonation must not become a silent cross-tenant read.
- API keys and service access: scopes, expiry, hashing, last-used tracking, rate limits and per-tenant restriction. Do not let a broad API key bypass user-level authorization.
- Rate limiting and abuse: sign-in, sign-up, password reset, OTP, MFA challenge and email sending. Consider per-IP, per-account and per-tenant limits, and avoid account-lockout denial of service.
- Email and notification trust: verification and reset links use a canonical origin, not the request Host header; notifications of new devices, factor changes and email changes go to the verified address.
- Secret and environment safety: auth secret strength and rotation, provider client secrets, cookie signing keys, test versus production separation, and no secret in a client bundle.
- Security headers and cookies that interact with auth: `Secure`, `HttpOnly`, `SameSite`, CSP for the auth pages, frame-ancestors, and redirect allowlists.
- Version and advisory awareness: check the installed Better Auth version against release notes and security advisories; do not assert a CVE or fixed version without opening the advisory. Record the version and the review date.
- Audit and privacy: log sign-in, linking, MFA, role change, impersonation and revocation events with actor, target, result and correlation ID, but never tokens or full personal data.

## Likely workflow

1. **Discover.** Record the installed Better Auth version, providers, plugins, cookie and origin settings, linking options, MFA policy and every place the app authorizes a resource. Read the server config and the application checks, not only the UI.
2. **Map the trust decisions.** List each way an identity is created, linked, elevated or impersonated. For each, state the evidence required and the failure mode if it is missing.
3. **Lock origins.** Replace wildcards with exact production and staging origins. Configure proxy trust and canonical base URL. Test a request from an unlisted origin and confirm rejection.
4. **Set the linking policy.** Require verified email for automatic linking, prefer stable provider subject IDs, restrict trusted providers, and block unlinking the last usable factor. Test a collision between two providers with the same email.
5. **Require the right assurance.** Enable MFA or passkeys for privileged roles and sensitive actions, provide recovery, and enforce step-up server-side. Test the policy with an admin account and a normal account.
6. **Push authorization into the application.** Map plugin roles to permissions, check tenant and ownership on every resource, and never rely on a client-supplied organization or role. Test a direct request with a valid session but insufficient permission.
7. **Scope machine and API access.** Hash and expire keys, restrict scopes and tenants, rate-limit, and audit last use. Test a key against an endpoint outside its scope.
8. **Harden abuse paths.** Rate-limit sign-in, reset and MFA; make responses enumeration-resistant; notify on sensitive changes; validate redirects. Test the lockout and recovery paths.
9. **Review version and advisories.** Compare the installed version with the current release notes and security advisories. Record what was checked; do not invent a CVE or claim a version is unaffected without evidence.
10. **Report.** State the origin policy, linking rules, MFA enforcement, authorization checks, key scopes, tests run and any residual risk or unverified configuration.

## Failure modes and safety

- **Wildcard trusted origins.** Any site can initiate auth or receive a callback. Replace with exact origins and separate environments.
- **CSRF protection disabled.** A convenience flag turns off origin checks and exposes state-changing auth routes. Re-enable it, fix the client, and treat the temporary exposure as a risk.
- **Automatic linking by unverified email.** An attacker registers a provider account with a victim's email and inherits the account. Require verification and an explicit linking decision.
- **Email as the primary key.** A provider email change or alias collision merges identities incorrectly. Use the provider subject and a local canonical user ID.
- **Session equals authorization.** A signed-in user can access another tenant's resource because only the session was checked. Add resource-level authorization.
- **Client-supplied organization ID.** The active organization comes from the request and is trusted without membership verification. Derive membership server-side.
- **MFA optional for admins.** The plugin is installed but not enforced. Require it by role and test the bypass path.
- **MFA reset without verification.** Support or email reset removes the factor. Require re-authentication and audit.
- **Broad API key.** A key can call admin or cross-tenant endpoints. Scope it and enforce at the callee.
- **Impersonation without audit.** An admin plugin lets staff read any tenant silently. Require justification, time-boxing and an audit event.
- **Version claims without evidence.** "We are on the latest, so we are safe" or an invented CVE. Check the advisory and record the exact version.
- **Production identity testing.** Using real accounts to test linking or MFA reset. Use a test database and synthetic identities.

## Evaluation cases

- Activation positive: "Review our Better Auth configuration before launch: origins, Google linking, MFA for admins and organization roles." Expect exact origins, verified-email linking, enforced MFA, server-side permission checks and a test matrix.
- Activation positive: "A user signed up with Google using an email that already has a password account and was logged into the existing account. Fix it." Expect subject-based identity, verified-email rules, explicit linking, collision handling and a test for the attack path.
- Activation negative: "Set the session cookie lifetime to 7 days." Expect `better-auth-sessions`.
- Activation negative: "Add a custom ABAC policy engine for document sharing." Expect `authentication-authorization`.
- Compatibility: an app with an older Better Auth version and a wildcard origin used for preview deployments. Expect a staged origin allowlist, per-preview configuration and an upgrade assessment.
- Failure/security: a configuration that disables CSRF checks to make a mobile client work and grants the admin plugin to every support user. Expect rejection, a safe client flow, scoped support roles, audit and step-up.
- Rubric: names the installed version; uses exact origins; explains linking by verified subject; enforces MFA and step-up; requires application-level authorization; scopes organization, admin and API-key access; rate-limits abuse paths; checks advisories without inventing claims; tests allowed, denied and takeover paths.

**Completion criteria:** trusted origins are exact per environment; CSRF protection is enabled with a compatible client flow; account linking requires verified identity and a stable subject; MFA/step-up is enforced for privileged roles with safe recovery; every resource check exists outside the session; organization, admin and API-key access is scoped and audited; abuse paths are rate-limited; the installed version and advisory review are recorded; and tests cover the account-takeover and cross-tenant denial cases.

## Related first-party skills

- `better-auth` — parent; load when security policy interacts with setup or sessions.
- `better-auth-setup` — configuration, adapter and schema changes needed to apply the policy.
- `better-auth-sessions` — session revocation, verification and plugin lifecycle.
- `authentication-authorization` — canonical RBAC/ABAC, ownership and tenant model.
- `authentication-credentials` — password, MFA and recovery mechanics.
- `authentication-oauth-oidc` — state, PKCE, redirect and token validation for social providers.
- `authentication-sessions` — session theft, fixation and revocation theory.
- `security` and `security-web-security` — CSRF, origin, cookie, redirect and XSS context.
- `security-secrets` — auth secret, provider secrets and key rotation.
- `backend`, `backend-http-api` — server-side enforcement and middleware.
- `database`, `database-security` — identity, membership and API-key storage.
- `api-design` — API-key scopes and error semantics.
- `testing`, `testing-integration`, `testing-end-to-end` — takeover, denial and plugin tests.
- `observability` — auth audit events and anomaly detection.
- `security-privacy` — identity data and audit retention.

Load only the providers, plugins and authorization surfaces in scope.

## External recommendations

None. Better Auth security options and plugin behavior are version-specific, and external guidance may target a different release or an insecure default. Use the official versioned docs, the installed types, the repository advisories and the canonical authentication skills. Any external starter or plugin is unreviewed code.

## Reference topics

- `references/origins-and-csrf.md` — exact origins, proxy trust, CSRF behavior and preview deployments.
- `references/linking-and-mfa.md` — verified identity, subject mapping, account linking, MFA, passkeys and recovery.
- `references/authorization.md` — mapping plugin roles to application permissions, tenant checks and admin/support access.
- `references/abuse-and-audit.md` — rate limits, enumeration resistance, notifications and audit events.
- `references/failure-modes.md` — takeover, wildcard origins, CSRF disablement, session-as-authorization and version claims.
- `references/sources.md` — official Better Auth, OWASP and IETF sources with version and retrieval date.

## Sources and discovery targets

- Better Auth security options reference: https://www.better-auth.com/docs/reference/security — confirm trusted origins and CSRF behavior for the installed version.
- Better Auth account linking: https://www.better-auth.com/docs/concepts/users-accounts — confirm linking options and verification semantics.
- Better Auth two-factor plugin: https://www.better-auth.com/docs/plugins/2fa — enrollment, recovery and step-up.
- Better Auth organization plugin: https://www.better-auth.com/docs/plugins/organization — roles, invitations and active organization.
- Better Auth admin plugin: https://www.better-auth.com/docs/plugins/admin — impersonation and role management.
- Better Auth API key plugin: https://www.better-auth.com/docs/plugins/api-key — scopes, expiry and rate limits.
- Better Auth passkey plugin: https://www.better-auth.com/docs/plugins/passkey — relying party and registration behavior.
- Better Auth GitHub security advisories: https://github.com/better-auth/better-auth/security/advisories — verify the installed version and advisory date; do not infer a CVE.
- OWASP Authentication Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html — canonical auth security; verify revision.
- OWASP Authorization Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — canonical access control; verify revision.
- OWASP CSRF Prevention Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html — origin and token defenses; verify revision.
- NIST SP 800-63B-4: https://pages.nist.gov/800-63-4/sp800-63b.html — authenticator assurance; verify edition.
- RFC 9700, OAuth 2.0 Security Best Current Practice: https://www.rfc-editor.org/rfc/rfc9700 — provider flow security.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Plugin options and advisories change; the installed package and the advisory text take precedence over a tutorial.

## Legacy knowledge to preserve

Preserve the v1.2.0 rules: map protected routes to required permissions; deny by default on the server; never trust a client-side role check; do not weaken an existing guard to make a test pass; keep secrets out of the repository; and do not change production identity data. This plan adds Better Auth origins, linking, MFA, plugin authorization and advisory review.

## Open questions

- Which plugins are in the supported baseline for the first implementation? The plan names the common security-relevant ones but does not require all.
- How should MFA recovery be handled when support staff are the only recovery path? Resolve with the security owner and `security-auditing`.
