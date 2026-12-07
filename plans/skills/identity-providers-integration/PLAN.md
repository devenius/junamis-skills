---
id: identity-providers-integration
status: planned
kind: capability
category: security-identity
family: identity-providers
title: "Clerk, Auth0, Firebase Auth or Supabase Auth as detected"
updated: 2026-12-07
---

# `identity-providers-integration` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns a single managed identity provider integration in the detected stack: configuring the provider application or tenant, wiring the client and server SDKs, validating tokens or sessions at the server boundary, mapping provider identities into local records, handling organizations and roles, receiving webhooks, and operating logout and revocation. It provides provider-specific guidance for Clerk, Auth0, Firebase Authentication and Supabase Auth while keeping one shared trust-boundary method.

It does not own provider selection or cross-provider migration (`identity-providers-migration`), protocol theory (`authentication-oauth-oidc`), application authorization (`authentication-authorization`) or Better Auth (`better-auth`). It does not assume one provider's features exist in another.

## Activation boundary

- Positive: "Integrate Clerk into a Next.js app with organizations and a local Postgres user table."
- Positive: "Auth0 login works, but our API accepts tokens without checking audience and the Management API key is in the frontend."
- Positive: "Firebase Auth custom claims are set but the API does not verify them; add server-side checks and session cookies."
- Positive: "Supabase Auth with SSR cookies and RLS: verify the server client uses the user session, not the service-role key."
- Negative: "Choose a provider for a new product." Use `identity-providers`.
- Negative: "Migrate existing users from Firebase to Auth0." Use `identity-providers-migration`.
- Negative: "Implement a generic OIDC client without a provider SDK." Use `authentication-oauth-oidc`.
- Negative: "Design tenant permissions." Use `authentication-authorization`.

## Topics to author

- Provider detection and versioning: packages, environment variables, issuer/domain, SDK initialization, middleware, hosted pages and database tables. Record exact SDK and framework versions before using an API.
- Application and tenant configuration: separate development, staging and production applications; exact redirect URIs and allowed origins; enabled identity methods; email verification; MFA policy; session lifetime; password policy where the provider stores passwords; and plan/region limitations.
- Client/server key separation: publishable or public keys are safe to ship; secret keys, service-role keys and management tokens are server-only. Identify every bundle and environment file that could expose them.
- Clerk specifics: frontend API and backend API, session tokens and JWT templates, middleware and server helpers, organizations/roles/permissions, webhooks (including signature verification), user metadata and external IDs. Verify current SDK behavior for the detected framework.
- Auth0 specifics: tenant domain, applications versus APIs, audience and scopes, Actions/Rules, connections, organizations, RBAC roles/permissions, Management API tokens, JWKS and token validation, refresh-token rotation and logout. Verify current tenant configuration.
- Firebase Auth specifics: ID tokens, custom claims, Firebase Admin SDK verification, session cookies, multi-tenancy, provider configuration, email verification, token revocation and App Check where relevant. Verify the Admin SDK version and runtime.
- Supabase Auth specifics: `auth.users`, JWT signing (including asymmetric signing keys where available), the difference between publishable/anon and secret/service-role keys, RLS with `auth.uid()` and `auth.jwt()`, SSR cookie handling, refresh rotation and the admin API. Verify the current key model and SDK.
- Token validation: issuer, audience, signature, expiry, authorized party and custom claims. Use the provider's server SDK where possible; otherwise use a maintained JWT library with a pinned JWKS and algorithm allowlist. Never trust a decoded token.
- Identity mapping: provider subject as the stable external ID, local canonical user ID, verified email, display name, avatar, organization membership and roles. Define what is stored locally and how email changes or duplicates are handled.
- Organizations and roles: provider organization IDs versus local tenants, membership synchronization, role mapping, invitation acceptance and the rule that a client-supplied organization ID is not authoritative.
- Webhooks: endpoint authentication, signature verification, timestamp/replay checks, idempotency, ordering, retries, dead-letter handling and reconciliation for missed events. Do not rely on webhooks as the only source of truth.
- Session and logout: provider session versus application session, cookie behavior, refresh, revocation, RP-initiated or provider-specific logout, and the difference between local and global sign-out.
- Testing: sign-up, sign-in, email verification, MFA challenge, organization switch, expired token, revoked session, webhook replay, duplicate email and a direct API call with a valid token but insufficient permission.
- Operations: audit-log retention, alerting on auth and webhook failures, secret rotation, SDK upgrade path, data export and deletion, and a documented exit plan.

## Likely workflow

1. **Detect.** Identify the provider from dependencies, configuration and code. Record SDK versions, framework version, tenant/application IDs (not secrets), environment and account ownership.
2. **Draw the trust boundary.** Show the browser/mobile client, application server, provider, local database and webhook path. Mark where the token is issued, where it is validated, where the local session lives and where authorization happens.
3. **Verify configuration.** Check redirect URIs, allowed origins, enabled methods, MFA, session lifetime, email verification and plan limitations against the provider console. Do not assume defaults.
4. **Secure keys.** Move secret, service-role and management credentials server-side. Confirm the public client bundle contains only publishable values. If a secret was exposed, rotate it.
5. **Validate tokens server-side.** Use the provider's recommended verification, check issuer/audience/expiry, and map claims to a local user. Reject tokens from the wrong environment or audience.
6. **Map identities.** Define the local user record and the stable provider subject. Apply a verified-email policy for linking. Handle duplicates, email changes and deleted provider users.
7. **Handle organizations and roles.** Map provider organizations to local tenants, synchronize membership, and enforce authorization locally. Do not let the client choose its tenant or role without verification.
8. **Harden webhooks.** Verify signatures and timestamps, deduplicate by event ID, make handlers idempotent, and add a periodic reconciliation job for missed events.
9. **Test the hostile paths.** Expired and revoked tokens, wrong audience, cross-tenant organization, replayed webhook, unverified email and direct API access. Use a test tenant with synthetic users.
10. **Report.** State the provider and versions, configuration, token validation, identity mapping, webhook behavior, tests run, plan limitations and the production actions the user must perform.

## Failure modes and safety

- **Secret in the client.** A service-role, management or client secret is bundled. Rotate and move the call server-side.
- **Decoded token trusted.** Claims are read without signature or audience validation. Use the provider SDK or a maintained verifier.
- **Wrong environment token accepted.** A staging token works in production because the issuer or audience is not checked. Pin the environment.
- **Client-supplied tenant or user ID.** The server trusts `orgId` or `userId` from the request. Derive from the verified token and membership.
- **Provider session mistaken for authorization.** A valid login does not grant access to a local resource. Add resource-level checks.
- **Wildcard redirect or origin.** Any site can complete a login. Use exact URLs per environment.
- **Unsigned webhook.** Anyone can create or delete local users. Verify the signature and timestamp.
- **Webhook ordering or loss.** A deleted user is recreated by a late event, or a missed event leaves stale access. Use idempotency and reconciliation.
- **Duplicate identity.** Two providers or an email change create two local users or merge the wrong ones. Use the provider subject and a linking policy.
- **Stale custom claims.** Firebase claims or Auth0 roles change but the token remains valid. Define refresh, revocation and local re-evaluation.
- **Supabase service-role misuse.** The server client bypasses RLS for every request. Use the user-scoped client for user operations and reserve the service role for explicit admin paths.
- **Plan or region assumption.** A feature is unavailable on the current plan or in the selected region. Verify before promising it.
- **Production identity testing.** Real users or the production tenant used for tests. Use a separate test tenant and synthetic accounts.

## Evaluation cases

- Activation positive: "Integrate Clerk with Next.js, a local user table and organizations; protect the API and handle webhooks." Expect exact redirects, server-side session verification, identity mapping, webhook verification and tests.
- Activation positive: "Our Auth0 API accepts any token signed by the tenant, including tokens for another API. Fix audience validation and key handling." Expect issuer/audience checks, JWKS algorithm allowlist, server-side management credentials and a wrong-audience test.
- Activation positive: "Supabase SSR uses the service-role key for all requests, so RLS is bypassed. Correct the client boundaries." Expect a user-scoped server client, explicit service-role paths, RLS tests and no secret in the browser.
- Activation negative: "Compare providers for a new app." Use `identity-providers`.
- Activation negative: "Move from Firebase to Supabase Auth." Use `identity-providers-migration`.
- Compatibility: a legacy app using a provider's older SDK and a shared production tenant for staging. Expect a staged SDK upgrade, separate tenant creation and a compatibility test, not a big-bang migration.
- Failure/security: an API route that reads `userId` from the query string and only checks that a cookie exists. Expect rejection, token-derived identity, local authorization and a cross-user test.
- Rubric: names provider and versions; separates public and secret keys; validates issuer, audience, signature and expiry; maps stable identities; handles organizations and webhooks safely; keeps authorization local; tests expired, revoked and cross-tenant paths; states plan/version limitations.

**Completion criteria:** provider and SDK versions are recorded; environments have separate applications and exact redirects; secret and management keys are server-only; tokens are validated with issuer, audience, signature and expiry; identity mapping uses a stable subject and verified email; organization and role checks are local; webhooks are signed, idempotent and reconcilable; logout and revocation are defined; and tests cover expired, revoked, wrong-audience and cross-tenant access.

## Related first-party skills

- `identity-providers` — parent; load when provider choice or migration is still open.
- `identity-providers-migration` — only when existing identities or sessions move.
- `authentication` and `authentication-oauth-oidc` — canonical identity and protocol validation.
- `authentication-sessions` — local session lifecycle and revocation.
- `authentication-authorization` — roles, ownership and tenant checks.
- `authentication-credentials` — password/MFA policy when the provider stores credentials.
- `authentication-service-auth` — service callers and management API access.
- `security-secrets` — key storage, rotation and leak response.
- `security-web-security` — cookies, CSRF, redirects and XSS around the provider callback.
- `backend`, `backend-http-api`, `api-design-webhooks` — middleware, webhook contracts and error handling.
- `database`, `database-security` — local identity tables, RLS and service-role boundaries.
- The detected framework skill (`nextjs-authentication`, `nextjs-middleware`, `react`, `mobile`) — SDK and middleware integration.
- `testing`, `testing-integration`, `testing-end-to-end` — provider flow and denial tests.
- `observability` — auth and webhook monitoring.
- `security-privacy` — provider data, residency and deletion.

Load only the detected provider's guidance; do not present four parallel integrations as one task.

## External recommendations

None. Provider SDKs, plans and security guidance change frequently. Use the provider's current official documentation and the detected SDK's types. Any third-party wrapper, starter or community plugin is an unreviewed dependency and must be checked for maintenance, scope and secret handling.

## Reference topics

- `references/clerk.md` — session tokens, middleware, organizations, webhooks and backend API.
- `references/auth0.md` — applications versus APIs, audience, actions, organizations, management API and logout.
- `references/firebase.md` — ID tokens, custom claims, session cookies, tenants and revocation.
- `references/supabase.md` — JWT keys, RLS, SSR clients, service-role boundaries and admin API.
- `references/token-validation.md` — shared verification rules across providers.
- `references/failure-modes.md` — secret leakage, decoded-token trust, webhook forgery and tenant confusion.
- `references/sources.md` — provider sources with version and retrieval date.

## Sources and discovery targets

- Clerk documentation: https://clerk.com/docs — sessions, JWT templates, organizations, webhooks and backend API; verify current version.
- Clerk backend API reference: https://clerk.com/docs/reference/backend-api — management operations and authentication; verify version.
- Auth0 documentation: https://auth0.com/docs — applications, APIs, organizations, actions and token validation; verify current version.
- Auth0 Management API: https://auth0.com/docs/api/management/v2 — scopes and token handling; verify current API.
- Firebase Authentication: https://firebase.google.com/docs/auth — ID tokens, custom claims, session cookies and tenants; verify current version.
- Firebase Admin SDK: https://firebase.google.com/docs/admin/setup — server initialization and token verification; verify SDK version.
- Supabase Auth: https://supabase.com/docs/guides/auth — sessions, JWT, RLS and SSR; verify current version.
- Supabase row-level security: https://supabase.com/docs/guides/database/postgres/row-level-security — policies and `auth.uid()`; verify current guidance.
- OpenID Connect Core 1.0: https://openid.net/specs/openid-connect-core-1_0.html — token semantics where OIDC applies.
- RFC 8725, JWT Best Current Practices: https://www.rfc-editor.org/rfc/rfc8725 — validation rules.
- OWASP ASVS: https://owasp.org/www-project-application-security-verification-standard/ — authentication requirements.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Provider features, key models and SDK APIs change; mark them version- and plan-dependent.

## Legacy knowledge to preserve

Preserve the v1.2.0 rules: detect the existing identity provider and auth library; implement deny-by-default server checks; never trust a client-side role check; keep secrets out of the repository and client; and do not change production identity data. This plan adds provider-specific token validation, identity mapping and webhook safety.

## Open questions

- Which provider should the first implementation document in the most depth? The plan uses detection; all four need at least a configuration and token-validation baseline.
- How should provider-specific role models map to local permissions without duplicating `authentication-authorization`? Resolve with a shared mapping contract.
