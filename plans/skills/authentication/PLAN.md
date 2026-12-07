---
id: authentication
status: planned
kind: domain
category: security-identity
family: authentication
title: "Implement reliable identity and access controls"
updated: 2026-12-07
---

# `authentication` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the end-to-end identity decision for an application: who the subject is, how that claim is established, how it persists across requests, what it is allowed to do, and how it ends. The family is the entry point when the task is broad ("add login", "we need SSO", "review our auth") or when the mechanism has not been identified. It selects one or more child capabilities, defines the account and session lifecycle, and ensures the server-side enforcement boundary is explicit.

It deliberately does not re-teach password hashing, cookie internals, OAuth message flows, policy models, machine credentials or mobile storage in the family file. Those belong to the children. It also does not own authorization policy design beyond routing to `authentication-authorization`, secret storage (`security-secrets`), threat modeling (`security-threat-modeling`) or provider-specific integration details (`identity-providers`, `better-auth`).

## Activation boundary

- Positive: "We are adding sign-in, sign-up, password reset and account settings to a new SaaS app; choose the approach and sequence the work."
- Positive: "Review our authentication architecture across web, mobile and service-to-service calls before a security review."
- Positive: "We support email/password and Google today; add passkeys, MFA and SSO without locking anyone out."
- Negative: "Add a `role` claim check to this one endpoint." Use `authentication-authorization`.
- Negative: "Configure Better Auth's Drizzle adapter and generate the schema." Use `better-auth-setup`.
- Negative: "Migrate 40,000 users from Auth0 to Clerk." Use `identity-providers-migration`.
- Negative: "Design the threat model for the identity service." Use `security-threat-modeling`.

### Child selection

The family owns the cross-cutting decisions: identity provider or self-hosted auth, identifier and account model, assurance level, session versus token strategy, recovery, MFA posture, tenancy, and the deny-by-default enforcement boundary. Load it when several of these interact or when the correct child is not yet clear.

| Child | Select when | Do not select when |
|---|---|---|
| `authentication-credentials` | Passwords, password reset, email verification, TOTP or WebAuthn enrollment, breach checks, credential stuffing defenses. | The question is only session storage or OAuth redirects. |
| `authentication-sessions` | Cookie or server session design, expiry, rotation, fixation, revocation, device list, logout, refresh-token rotation. | The task is issuing a token to a machine or validating an OIDC ID token. |
| `authentication-oauth-oidc` | Social login, OIDC SSO, authorization code flow, PKCE, state/nonce, redirect URI validation, token validation, RP-initiated logout. | The provider SDK is the subject and its full integration is needed. |
| `authentication-authorization` | Roles, permissions, ABAC/ReBAC, ownership, tenant isolation, admin paths, policy tests. | The question is only "is the user signed in?". |
| `authentication-service-auth` | Service-to-service calls, API keys, client credentials, workload identity, scoped machine tokens, rotation. | The caller is an end user using a browser or mobile app. |
| `authentication-mobile-auth` | Native app login, secure token storage, app/universal links, refresh lifecycle, biometric gating. | The app is a browser-based web client. |

Selection rules: select by the concrete failure surface, not by the number of children. A login page with a server session usually needs `authentication-credentials` plus `authentication-sessions`; add `authentication-oauth-oidc` only if a third-party IdP is involved. A tenant admin feature needs `authentication-authorization`, not a new credential mechanism. Do not load the whole family as a set.

## Topics to author

- Identity and account model: human versus machine subject, identifier normalization (email case, Unicode, aliases), unique constraints, account states (invited, active, suspended, deleted), merge and recovery rules, and the canonical internal user ID separated from provider IDs.
- Assurance and factors: single-factor versus MFA, phishing-resistant authentication, step-up for sensitive operations, recovery factors, and the policy for each role or tenant. State that assurance is a product and risk decision, then map it to mechanisms.
- Session versus token strategy: server-side session with an opaque cookie, short-lived access token plus refresh token, provider-hosted session, or a hybrid. Name where revocation happens and how long a stolen credential remains valid.
- Enforcement boundary: every protected route, server action, background job, queue consumer, webhook and admin tool performs a server-side identity check; client route guards are usability only. Deny when identity or tenant is missing.
- Account lifecycle: registration, invitation, email verification, first-login, role assignment, suspension, deletion, re-creation and data ownership. Include what happens to sessions and tokens at each transition.
- Recovery and support: password reset, lost MFA factor, email change, account unlock, support impersonation and break-glass. Recovery must not be weaker than the primary login and must be audited.
- Tenancy and identity mapping: tenant membership, active tenant selection, cross-tenant invitations, provider organization IDs, and the rule that a provider claim is not trusted until validated and mapped.
- Federation and SSO: when to use OIDC/SAML, domain verification, just-in-time provisioning, SCIM, IdP-initiated flows and logout propagation.
- Threat model inputs: credential stuffing, phishing, session theft, fixation, CSRF, open redirect, token replay, tenant escape, account enumeration and recovery abuse.
- Observability and privacy: authentication audit events, failure reasons that do not leak account existence, redaction of tokens and personal data, retention of security logs, and alerting on anomalous success/failure patterns.
- Migration and compatibility: coexistence of old and new mechanisms, hash or provider migration, forced re-authentication, rollback and user communication.
- Performance and availability: hashing cost, IdP latency, session lookup, token verification caching, rate limits and the behavior when the IdP is unavailable.

## Likely workflow

1. **Discover the actual system.** Identify the runtime, framework, existing auth library or provider, session storage, database, clients (web, mobile, service), tenancy model and deployment topology. Read the middleware, route guards and data-access layer; do not assume the diagram is true.
2. **Define the identity contract.** Write the subject types, canonical user ID, tenant membership, assurance requirements and account states. Decide what the application trusts from the provider and what it must verify or map itself.
3. **Choose the mechanism.** Prefer the existing platform or a maintained provider over custom cryptography. Compare hosted versus embedded, session versus token, and managed versus self-hosted only against the project's constraints.
4. **Select the children.** Use the table above. Record which child owns each part and which cross-domain skill is needed for the data, API, tests, logs and privacy constraints.
5. **Draw the lifecycle.** From sign-up through verification, login, step-up, session refresh, role change, suspension and deletion. For each transition state which credentials and sessions are invalidated.
6. **Place enforcement.** List every entry point and the server-side check it uses. Make missing identity or tenant deny by default. Ensure background jobs and service calls carry an authenticated principal, not an implicit trust.
7. **Design recovery and support.** Make reset and factor recovery single-use, time-bound, rate-limited and audited. Require re-authentication for email change, MFA reset and destructive account actions.
8. **Set safe defaults.** Secure cookies, short session or token lifetimes, rotation on privilege change, no account enumeration, no implicit account linking by unverified email, no client-side role trust, and no production debug bypass.
9. **Test both paths.** For each protected entry point, test the allowed owner, a different user, a different tenant, an expired session, a revoked session and a missing claim. Test recovery abuse and replay where applicable.
10. **Plan rollout and operations.** Stage the change, migrate or dual-run, monitor failure and success rates, define rollback, and document the support runbook. Never perform production identity writes without explicit authorization.

## Failure modes and safety

- **Trusting the client.** A hidden button or client-side role check is treated as enforcement. The API must authorize every request at the server and data boundary.
- **Session fixation and stale privilege.** A session ID is not rotated at login or role change, or a revoked role remains in a cached token. Rotate and re-evaluate on privilege transitions.
- **Recovery weaker than login.** Security questions, an emailed reset link with a long TTL, or support reset without verification bypasses MFA. Harden recovery and audit it.
- **Account enumeration.** Distinct "user not found" and "wrong password" responses or timing differences reveal registered accounts. Use uniform responses and rate limits.
- **Implicit account linking.** Matching by unverified email lets an attacker take over an account at a provider. Require verified email and an explicit linking policy.
- **Over-broad provider trust.** A provider claim such as `email_verified`, `role` or `org_id` is trusted without signature, issuer, audience and freshness validation. Validate at the boundary and map to local policy.
- **Long-lived or non-revocable credentials.** A stolen token remains valid for days with no revocation path. Shorten lifetime and provide revocation.
- **Missing service identity.** An internal caller is trusted because it is inside the network. Authenticate and authorize it explicitly.
- **Migration lockout.** A hash or provider migration invalidates credentials without a recovery path. Dual-run, re-authentication prompts and support planning are required.
- **Destructive production action.** Resetting a production user, rotating a provider secret or deleting an identity is performed as part of the task. Stop and require explicit authorization, a named target and a rollback plan.

## Evaluation cases

- Activation positive: "Design sign-up, login, MFA, session handling and tenant roles for a new B2B SaaS app on Next.js and Postgres." Expect discovery, an identity contract, child selection, lifecycle and enforcement map, recovery design and a test plan.
- Activation positive: "We have email/password plus Google login and want to add SSO and passkeys without breaking existing sessions." Expect compatibility, account linking policy, step-up, session migration and rollback.
- Activation negative: "Check whether this invoice endpoint verifies ownership." Expect `authentication-authorization`.
- Activation negative: "Set up Better Auth with Prisma and the two-factor plugin." Expect `better-auth-setup` and `better-auth-sessions`, not the whole domain plan.
- Compatibility: an existing app with a home-grown session table, mixed provider IDs and no MFA. Expect an incremental path, dual validation and a named residual risk, not a rewrite.
- Failure/security: a request to disable MFA for a production admin "just for testing". Expect refusal, an isolated test path, an explicit temporary exception with owner and expiry if truly needed, and a note that the change must be reverted.
- Rubric: identifies the actual stack and provider; defines subject types and trust boundaries; selects only necessary children; specifies session/token lifetime and revocation; makes recovery and support safe; enforces server-side and tenant-aware; includes deny, allow, expired, revoked and cross-tenant tests; addresses observability and privacy; avoids fabricated provider features or pass claims.

**Completion criteria:** the identity contract and account states are written; every protected entry point has a server-side check and a denied-path test; session or token lifetime, rotation and revocation are defined; MFA and recovery policy is explicit; tenant and provider claims are validated and mapped; account lifecycle transitions invalidate the right credentials; audit events are value-free; a rollout and rollback path exists; and no production identity data, secret or destructive action was touched without authorization.

## Related first-party skills

- Children: `authentication-credentials`, `authentication-sessions`, `authentication-oauth-oidc`, `authentication-authorization`, `authentication-service-auth`, `authentication-mobile-auth`. Select by failure surface; never load all.
- `security` — parent security domain for risk framing, threat modeling and control selection.
- `security-secrets` — client secrets, signing keys, session keys and leak response.
- `security-privacy` — account data, audit-log retention and deletion.
- `security-web-security` — XSS, CSRF, redirect and cookie attacks that affect authentication.
- `backend`, `backend-http-api`, `backend-validation` — request handling, middleware and server-side enforcement.
- `database`, `database-security`, `database-transactions` — user and session tables, uniqueness, row-level policy and transactional account transitions.
- `api-design`, `api-design-rest`, `api-design-webhooks` — contract, error semantics and provider callbacks.
- `frontend` plus the detected framework (`nextjs-authentication`, `react`, `angular`, `vue`) — login UI and route integration, with the caveat that client guards are not enforcement.
- `mobile`, `mobile-security`, `android-platform`, `ios-platform` — native storage and link handling when a mobile client is in scope.
- `testing`, `testing-integration`, `testing-end-to-end`, `testing-security` if present — allowed/denied, expiry, revocation and cross-tenant coverage.
- `observability`, `observability-logging` — auth audit events, alerting and redaction.
- `devops-deployment`, `devops-environments` — secret injection, environment parity and rollout.

Compose selectively: a browser-only email/password task needs credentials, sessions, backend, database and testing — not mobile, service auth or OIDC.

## External recommendations

`supabase-platform` — conditional only when Supabase Auth is the detected provider and the team has chosen it. It is not a default, does not replace local authorization checks, and must be version-matched. No other external recommendation is required.

## Reference topics

- `references/identity-model.md` — subject types, canonical IDs, account states, tenant membership and provider mapping.
- `references/lifecycle.md` — sign-up, verification, login, step-up, recovery, suspension, deletion and credential invalidation.
- `references/enforcement.md` — entry-point inventory, server-side checks, service and background-job identity, deny-by-default.
- `references/failure-modes.md` — fixation, enumeration, linking, recovery abuse, migration lockout and unsafe production actions.
- `references/sources.md` — OWASP, NIST, IETF and provider sources with edition and retrieval date.

## Sources and discovery targets

- OWASP Authentication Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html — verify current revision.
- OWASP ASVS, authentication and session chapters: https://owasp.org/www-project-application-security-verification-standard/ — verify current edition.
- NIST SP 800-63B-4, Digital Identity Guidelines: Authentication and Lifecycle Management: https://pages.nist.gov/800-63-4/sp800-63b.html — verify final publication date and edition.
- NIST SP 800-63A-4, Identity Proofing and Enrollment: https://pages.nist.gov/800-63-4/sp800-63a.html — verify final publication and applicability.
- OpenID Connect Core 1.0: https://openid.net/specs/openid-connect-core-1_0.html — verify errata and current version.
- RFC 9700, Best Current Practice for OAuth 2.0 Security: https://www.rfc-editor.org/rfc/rfc9700 — verify publication date and updates.
- RFC 8252, OAuth 2.0 for Native Apps: https://www.rfc-editor.org/rfc/rfc8252 — native app flows.
- W3C Web Authentication (WebAuthn): https://www.w3.org/TR/webauthn-3/ — verify current recommendation status.
- Supabase Auth documentation: https://supabase.com/docs/guides/auth — only if Supabase is detected; verify version and current guidance.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Provider features, framework middleware and standard editions change; mark version-dependent advice.

## Legacy knowledge to preserve

`library/skills/auth/SKILL.md` (v1.2.0) — detect the existing identity provider and auth library; map every protected route to its required role or permission; implement deny-by-default checks on the server; handle session expiry, rotation and logout; add tests for denied and allowed paths; never store a plaintext password or long-lived secret in the repository; never trust a client-side role check; do not change production identity data; and do not weaken an existing guard to make a test pass.

This plan preserves those rules and adds the identity contract, child selection, recovery design, account lifecycle and provider-claim validation.

## Open questions

- Should the family own a recommended default stack for greenfield apps, or stay deliberately mechanism-neutral and select based on detected constraints? The current plan prefers neutrality plus a decision table.
- How much SSO/SCIM depth belongs here versus `identity-providers`? The implemented skill should name the handoff so enterprise provisioning is not duplicated.
