---
id: identity-providers
status: planned
kind: integration
category: security-identity
family: identity-providers
title: "Integrate managed identity services"
updated: 2026-12-07
---

# `identity-providers` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the choice and integration model for a managed identity service: Clerk, Auth0, Firebase Authentication or Supabase Auth as detected in the project, plus the generic decision of when a managed provider is appropriate. It covers provider discovery, tenant and application configuration, frontend/backend SDK boundaries, token and session models, user mapping, webhooks and the operational obligations that come with outsourcing identity.

It does not own protocol theory (`authentication-oauth-oidc`), application authorization (`authentication-authorization`), Better Auth (`better-auth`) or a migration between providers (`identity-providers-migration`). It does not recommend a provider by brand alone; selection follows the detected stack, requirements and constraints.

## Activation boundary

- Positive: "We are choosing between Clerk, Auth0, Firebase Auth and Supabase Auth for a Next.js app; compare integration and operational implications."
- Positive: "Review our Auth0 tenant configuration, SDK usage, token validation and user mapping."
- Positive: "Our Supabase app uses `auth.uid()` in RLS but the server uses the service-role key; audit the trust boundary."
- Negative: "Migrate 50,000 users from Firebase to Clerk." Use `identity-providers-migration`.
- Negative: "Design our role and tenant model." Use `authentication-authorization`.
- Negative: "Set up Better Auth." Use `better-auth`.
- Negative: "Implement a custom OAuth server." Use `authentication-oauth-oidc` only for the client side; a custom server is out of scope.

### Child selection

| Child | Select when | Do not select when |
|---|---|---|
| `identity-providers-integration` | A provider is detected or selected and the task is configuration, SDK integration, token validation, user mapping, webhooks, MFA or organization setup. | The provider is being replaced or users are moving. |
| `identity-providers-migration` | Users, credentials, MFA factors, organizations or sessions move between providers, or the provider change requires dual-running and cutover. | The task is a fresh integration with no existing identities. |

Selection rules: use the family when the provider is not yet chosen or the task spans provider choice plus integration. Use integration for a single detected provider. Use migration only when existing identities or active sessions must move. The family must remain useful when a child is unavailable by naming the provider-agnostic trust boundaries and discovery questions.

## Topics to author

- Provider discovery: dependencies (`@clerk/*`, `auth0`, `firebase`, `@supabase/*`), environment variables, issuer/domain, SDK initialization, middleware, hosted pages and database tables. Detect the actual provider rather than assuming from the framework.
- Selection criteria: hosting and data residency, supported identity methods (password, social, enterprise SSO, passkeys, MFA), token format and validation model, session control, organization/multi-tenant support, webhook and provisioning capabilities, migration/export support, SDK maturity for the detected stack, operational ownership and cost constraints. State that pricing and plan features must be verified, never assumed.
- Identity mapping: canonical local user ID, provider subject, email and verification status, display name, avatar, organization/tenant IDs, roles and metadata. Define which fields are authoritative and which are cached copies.
- Session strategy: provider-hosted session versus application session, cookie domain, token refresh, revocation, logout propagation and the maximum stolen-credential window. Do not mix a provider session with a separate app session without defining precedence.
- Token validation: ID token versus access token, issuer, audience, signature via JWKS, expiry, authorized party, custom claims and the provider's recommended server-side verification method. Never trust a decoded token or a client-supplied user ID.
- Client/server boundaries: publishable or public keys are not secrets; secret keys and admin credentials stay server-side. Middleware and route guards are not a substitute for authorization at the data layer.
- Multi-tenancy and organizations: provider organizations/tenants versus application tenants, membership synchronization, role mapping, invitation flows and the risk of trusting a client-selected organization.
- User lifecycle: invitation, first login, email verification, profile updates, suspension, deletion, re-creation and data ownership. Define which system is the source of truth.
- Webhooks and synchronization: signature verification, replay protection, idempotency, ordering, retries, dead-letter handling and reconciliation when a webhook is missed. A webhook is not a transaction with the local database.
- Secrets and configuration: secret keys, webhook signing secrets, JWT keys, environment separation, rotation and least privilege for management APIs.
- Observability and privacy: auth events, failed verification, webhook failures, user data stored locally, retention and deletion, and data residency implications of the provider.
- Provider limitation awareness: each service has different guarantees for session revocation, custom claims, MFA, SSO, export and audit retention. Name the limitation rather than presenting a uniform feature set.

## Likely workflow

1. **Discover.** Identify the provider, SDK versions, environment, frontend and backend frameworks, database, tenancy model and existing identity data. Record whether the provider is already in production and who owns the tenant.
2. **Define the trust boundary.** State which system authenticates, which issues tokens, which stores the application session, and which system is authoritative for each user attribute. Draw the client, server, provider and webhook paths.
3. **Select the child and scope.** Use the table. A new integration goes to the integration child; any movement of existing identities, factors or sessions goes to migration.
4. **Choose or confirm the provider.** Compare only the requirements that matter for the detected stack. Do not claim a provider supports a feature without checking its current documentation and plan.
5. **Configure least privilege.** Create separate applications/tenants for development, staging and production; restrict redirect URIs; scope management API keys; keep secret keys server-side; enable only the required identity methods.
6. **Map identities.** Define the canonical user record, provider subject, verified email rule, organization mapping and role source. Plan for duplicate emails, provider email changes and deleted users.
7. **Validate at the server.** Verify tokens with the provider's supported method, check issuer/audience/expiry, and map claims to local authorization. Never accept a user ID from the request body as identity.
8. **Synchronize safely.** Verify webhook signatures, deduplicate by event ID, make handlers idempotent, retry with backoff and reconcile periodically. Handle events that arrive before the local user exists.
9. **Test.** Sign-up, sign-in, logout, expired token, revoked session, webhook replay, duplicate email, organization switch and a direct API call with a valid token but insufficient permission. Use a test tenant and synthetic users.
10. **Report.** State the provider and versions, trust boundary, configuration, token validation, identity mapping, webhook behavior, tests run, data-residency and plan limitations, and the production actions the user must perform.

## Failure modes and safety

- **Secret key in the client.** A management or service-role key is bundled into the frontend. Rotate immediately and move the operation server-side.
- **Decoded token trusted.** The app reads claims without verifying signature, issuer or audience. Validate with the provider's server SDK or JWKS.
- **Client-supplied identity.** A `userId` or `orgId` from the request is used without checking the verified token. Derive identity from the validated token and membership.
- **Provider session treated as application authorization.** A valid provider session does not grant access to a tenant resource. Add local authorization.
- **Wildcard redirect URI.** Any site can receive a callback. Use exact production redirects per environment.
- **Webhook without signature verification.** Anyone can create or delete local users by calling the endpoint. Verify the signature, timestamp and event ID.
- **Duplicate or merged identities.** Two providers or an email change create duplicates or merge the wrong accounts. Use provider subject plus verified-email policy.
- **Orphaned local data.** A provider user is deleted but local records remain. Define deletion propagation and reconciliation.
- **Feature assumption.** A provider plan or region does not support the required SSO, MFA or audit retention. Verify before committing; do not invent availability.
- **Vendor lock-in without exit.** No export of users, hashes or organization data. Plan an exit path and data ownership before launch.
- **Unsafe production testing.** Real users or the production tenant used for a configuration test. Use a separate tenant and synthetic identities.

## Evaluation cases

- Activation positive: "We are building a Next.js SaaS with Postgres and need social login, MFA and organizations. Compare Clerk, Auth0, Firebase Auth and Supabase Auth for our case." Expect provider discovery criteria, trust boundary, feature verification rather than brand claims, identity mapping and selective composition.
- Activation positive: "Audit our Firebase Auth integration: client SDK, Admin SDK, custom claims and session cookies." Expect token validation, claim trust, server-side authorization, revocation and test cases.
- Activation negative: "Move our users from Auth0 to Clerk." Expect `identity-providers-migration`.
- Activation negative: "Build a role matrix for project admins." Expect `authentication-authorization`.
- Compatibility: an app using Supabase Auth and RLS with the service-role key on the server. Expect a careful trust-boundary review, user-scoped versus service-role usage, RLS tests and no assumption that RLS covers server code.
- Failure/security: an integration that accepts a `userId` query parameter after checking only that a session cookie exists. Expect rejection, token-derived identity, resource-level authorization and a cross-user test.
- Rubric: detects the actual provider and versions; draws the trust boundary; verifies features against current docs; maps identities with a stable subject; validates tokens server-side; keeps secrets server-side; handles webhooks idempotently; covers tenancy, lifecycle and exit; tests denied and cross-tenant paths; avoids fabricated plan features.

**Completion criteria:** the provider, SDK versions and environment are recorded; the trust boundary and authoritative user store are explicit; redirects and management keys are scoped; tokens are validated server-side with issuer, audience and expiry; identity mapping handles duplicates and email changes; webhooks are signed, idempotent and reconcilable; authorization exists outside the provider session; data export and deletion are defined; and tests cover expired, revoked, duplicate and unauthorized cases.

## Related first-party skills

- Children: `identity-providers-integration`, `identity-providers-migration` — choose one based on whether existing identities move.
- `authentication` — canonical identity lifecycle and provider-agnostic decisions.
- `authentication-oauth-oidc` — protocol validation, state, PKCE and token claims.
- `authentication-sessions` — application session versus provider session.
- `authentication-authorization` — local roles, ownership and tenant checks.
- `authentication-credentials` — password and MFA policy when the provider delegates or stores credentials.
- `authentication-service-auth` — machine callers and management API access.
- `security`, `security-secrets`, `security-web-security` — secret handling, callback security and threat framing.
- `backend`, `backend-http-api`, `api-design-webhooks` — token verification middleware and webhook contracts.
- `database`, `database-security` — local user mapping, RLS and service-role boundaries.
- The detected framework skill (`nextjs-authentication`, `nextjs-middleware`, `react`, `mobile`) — SDK integration.
- `testing`, `testing-integration`, `testing-end-to-end` — provider flows and denial tests.
- `observability` — auth and webhook monitoring.
- `security-privacy` — user data, residency, retention and deletion.

Compose selectively: a fresh Supabase integration needs the provider child, database and backend; it does not need migration or mobile guidance.

## External recommendations

None. Managed identity providers change features, limits and security guidance frequently, and an external recommendation cannot substitute for checking the current tenant configuration and documentation. The provider's official docs are the primary integration source. Any third-party SDK wrapper or starter is a dependency requiring review.

## Reference topics

- `references/provider-selection.md` — requirement-driven comparison questions and verification checklist.
- `references/trust-boundary.md` — client, server, provider and webhook paths; token and session ownership.
- `references/identity-mapping.md` — canonical IDs, verified email, organizations, lifecycle and reconciliation.
- `references/failure-modes.md` — secret leakage, decoded-token trust, webhook forgery, duplicate identities and lock-in.
- `references/sources.md` — provider and standards sources with version and retrieval date.

## Sources and discovery targets

- Clerk documentation: https://clerk.com/docs — sessions, JWT templates, organizations, webhooks and backend API; verify current version.
- Auth0 documentation: https://auth0.com/docs — applications, APIs, organizations, actions, token validation and management API; verify current version.
- Firebase Authentication documentation: https://firebase.google.com/docs/auth — ID tokens, custom claims, session cookies, tenants and Admin SDK; verify current version.
- Supabase Auth documentation: https://supabase.com/docs/guides/auth — sessions, JWTs, RLS integration, SSR and admin API; verify current version.
- OpenID Connect Core 1.0: https://openid.net/specs/openid-connect-core-1_0.html — token and claim semantics where OIDC is used.
- RFC 9700, OAuth 2.0 Security Best Current Practice: https://www.rfc-editor.org/rfc/rfc9700 — provider flow security.
- RFC 8725, JWT Best Current Practices: https://www.rfc-editor.org/rfc/rfc8725 — token validation.
- OWASP ASVS: https://owasp.org/www-project-application-security-verification-standard/ — authentication and session requirements.
- NIST SP 800-63B-4: https://pages.nist.gov/800-63-4/sp800-63b.html — authenticator assurance.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Provider plans, regions and SDK behavior differ; mark them version- and plan-dependent.

## Legacy knowledge to preserve

Preserve the v1.2.0 authentication rules: detect the existing identity provider and auth library; implement server-side checks; never trust a client-side role check; keep secrets out of the repository and client; and do not change production identity data. This plan adds provider selection, trust-boundary mapping and managed-service lifecycle concerns.

## Open questions

- Should the first implementation cover all four providers, or detect one and provide a common contract plus provider appendices? The plan prefers detection with a shared trust-boundary core.
- How much provider comparison belongs in the family versus an external research note? Keep the family requirement-driven and timestamp the facts.
