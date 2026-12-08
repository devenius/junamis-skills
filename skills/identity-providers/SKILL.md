---
name: identity-providers
description: "Choose and integrate a managed identity service such as Clerk, Auth0, Firebase Authentication or Supabase Auth: compare requirements, draw the token and session trust boundary, map users and organizations, verify webhooks, plan lifecycle and exit. Use when selecting a provider for a new product, auditing an existing tenant and SDK setup, or deciding what the provider should own."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: identity-providers
  category: security-identity
  kind: integration
---

# Managed identity providers

## Purpose and activation

Own the decision to outsource authentication and the integration model that follows: which system authenticates, which issues tokens, where the application session lives, which system is authoritative for each user attribute, and how identities, tenants, webhooks and deletion are handled. The deliverable is a requirement-driven provider decision, a trust-boundary diagram, an identity-mapping contract, a webhook and reconciliation design, an operational ownership statement, and a documented exit path.

Activate when:

- a team is choosing between Clerk, Auth0, Firebase Authentication and Supabase Auth;
- an existing provider decision, tenant ownership or trust boundary needs review;
- a provider session is being mistaken for application authorization;
- organizations, SSO, MFA or custom claims cross the provider/application boundary;
- webhooks or user synchronization are unreliable or unauthenticated;
- data residency, export, deletion or lock-in is an open concern.

This skill is provider-agnostic at the decision and trust-boundary level. Use `identity-providers-integration` once a provider is detected or selected. Use `identity-providers-migration` when existing identities move.

## When not to use

- **Concrete SDK wiring, tenant settings, token verification code or webhook handler for one provider.** Use `identity-providers-integration`.
- **Moving users, hashes, factors, organizations or sessions between providers.** Use `identity-providers-migration`.
- **OAuth/OIDC protocol theory, PKCE, state, nonce or JWKS mechanics.** Use `authentication-oauth-oidc`.
- **Application roles, ownership and tenant policy.** Use `authentication-authorization`.
- **A self-hosted auth library.** Use `better-auth` and its children.
- **Password hashing, reset, MFA enrollment or passkey UX.** Use `authentication-credentials`; the provider may implement it, but the policy still needs an owner.
- **Secret storage, rotation and leak response.** Use `security-secrets`.
- **Changing a production tenant, rotating keys or migrating users.** The user performs these actions with explicit authorization.

## Project discovery

Detect the provider and the existing boundary before comparing or recommending. Brand names in a README are not evidence.

| Area | Evidence to collect |
|---|---|
| Provider | Dependencies (`@clerk/*`, `auth0`, `firebase`, `@supabase/*`), environment variables, issuer/domain, console tenant, hosted pages. |
| Versions | SDK and framework versions, server runtime, provider API version and plan. |
| Environments | Separate dev/staging/prod tenants or applications; who owns each; redirect URIs and allowed origins. |
| Client surfaces | Browser, server-rendered, native, CLI, machine callers; which can hold a cookie or secret. |
| Token model | ID token, access token, session token, JWT template or opaque session; issuer, audience, lifetime, refresh. |
| Session | Provider-hosted session, application session or both; cookie domain; refresh and logout path. |
| Identity data | Local user table, provider subject, email and verification state, profile fields, organizations, roles, metadata. |
| Tenancy | Provider organizations/tenants versus application tenants; membership source; invitation flow. |
| Webhooks | Event types, signature scheme, retries, ordering, replay window, current handler and reconciliation job. |
| Keys | Publishable/public values versus secret, service-role or management credentials; where each is read. |
| Lifecycle | Invitation, first login, verification, suspension, deletion, re-creation, export. |
| Constraints | Residency, retention, procurement, cost ceiling, required SSO/MFA/audit features, exit requirements. |

## Workflow

1. **Detect, do not assume.** Read dependencies, configuration and code. Record the provider, SDK versions, tenant/application identifiers (not secrets), environment and owner. If multiple providers exist, state which one authenticates which surface.
2. **Write the trust boundary.** Name the system that authenticates, the system that issues each token, the system that stores the application session, and the system authoritative for each user attribute. Show browser, server, provider and webhook paths. A diagram or a four-column table is enough.
3. **Select or confirm the provider against requirements.** Use the table below. Verify each claimed feature in the provider's current documentation and the actual plan/region. Do not compare on brand or on a feature list from a comparison site.
4. **Choose the child and scope.** A fresh integration goes to `identity-providers-integration`; any movement of existing identities, factors or sessions goes to `identity-providers-migration`.
5. **Configure least privilege.** Separate applications or tenants per environment, exact redirect URIs, only the required identity methods, scoped management keys, and secret keys server-side. Record who can change tenant settings.
6. **Map identities.** Define the canonical local user, the provider subject, the verified-email rule, organization mapping and role source. Decide what is stored locally versus read from the token. Plan duplicates, email changes and deleted users.
7. **Decide session ownership.** Either the provider session is the session and the application validates it per request, or the provider authenticates and the application issues its own session. Do not run two sessions without defining precedence, refresh and logout.
8. **Validate at the server.** Use the provider's supported verification method, check issuer, audience, signature and expiry, and derive the subject from the verified token. Never accept a user, tenant or role identifier from the request as identity.
9. **Design synchronization.** Verify webhook signatures and timestamps, deduplicate by event ID, make handlers idempotent, tolerate out-of-order delivery, retry with backoff, and reconcile periodically. A webhook is not a transaction with the local database.
10. **Plan lifecycle and exit.** Define invitation, suspension, deletion propagation, export format, credential/hash export limits, audit retention and what happens at contract end. Then report the decision, residual risks and the production actions the user must perform.

### Selection criteria

| Requirement | Questions to answer | Why it decides |
|---|---|---|
| Identity methods | Password, social, enterprise SSO, passkeys, MFA, phone; which are in the required plan/region? | A method missing from the plan changes the product. |
| Token model | JWT or opaque, signing keys, custom claims, audience model, revocation latency. | Determines server verification and authorization design. |
| Session control | Provider-hosted or application-owned, cookie domain, refresh, global logout. | Determines the stolen-credential window and logout UX. |
| Tenancy | Organizations/tenants, membership, invitations, role mapping, per-tenant branding. | Multi-tenant SaaS depends on it. |
| Provisioning | Webhooks, SCIM, directory sync, import/export, bulk operations. | Determines operational cost and lock-in. |
| Migration | User export, password hash export/import, MFA factor portability, ID preservation. | Determines whether users keep credentials. |
| SDK fit | Maturity for the detected framework, server helpers, middleware, native support. | Integration and upgrade risk. |
| Data and residency | Storage location, retention, subprocessors, deletion, audit export. | Contractual and legal constraint. |
| Operations | Status history, support, rate limits, observability, incident communication. | Auth is a hard dependency. |
| Cost | Pricing model and the plan features actually required. | Verify current pricing; never assume a tier includes a feature. |

### Trust boundary

| Question | Wrong answer | Consequence |
|---|---|---|
| Who authenticates? | "The frontend checks a cookie." | Client-side state is not authentication. |
| Who issues the token? | Any JWT found in the request. | Forged or wrong-environment tokens accepted. |
| Who stores the app session? | Both provider and app, undefined. | Two sessions diverge; logout is incomplete. |
| Who owns the profile? | Both write every field. | Silent overwrite and drift. |
| Who owns authorization? | The provider's role claim. | Provider roles become application permissions. |
| Who can read the secret key? | Any server process or the client. | Full tenant compromise. |

### Identity mapping contract

Write one row per attribute. Mark the owner and whether the local copy is authoritative or a cache.

| Attribute | Authoritative source | Local storage | Update rule |
|---|---|---|---|
| Local user ID | Application | Primary key | Never reused. |
| Provider subject | Provider | Unique external ID | Stable; never email. |
| Email | Provider claim plus local verification | Normalized copy | Update only with verification policy. |
| Display name/avatar | Provider or local profile | Cache | Define overwrite rule. |
| Organization | Provider membership or local membership | Membership table | Verify server-side. |
| Roles | Application policy | Local roles | Map, do not pass through. |
| Deletion state | Provider event plus local tombstone | Soft delete | Late events must not resurrect. |

## Correctness, security and performance

**Correctness.** A request is authenticated only when the token is valid for this environment and the subject still exists. Distinguish "provider says authenticated" from "application authorizes this action". Define behavior for duplicate emails, provider email changes, deleted users, re-created users and events that arrive before the local record exists.

**Security.** Public/publishable keys may ship; secret, service-role and management keys must not. Validate tokens server-side with the provider's supported method, pinned issuer and audience, and an algorithm allowlist. Derive identity from the verified token, never from a request field. Verify webhook signatures and timestamps, reject replays, and treat payloads as untrusted. Keep authorization local.

**Performance.** Token verification should use cached JWKS or a local SDK cache; a per-request network call adds latency and an outage dependency. Define cache TTL, unknown-key refresh and fail-closed behavior. Webhook handlers must be fast; move slow work to a queue and acknowledge within the provider's timeout.

**Operability.** Monitor sign-in success, token verification failures, webhook failures, reconciliation drift and secret/key age. Separate alerts by environment and provider. Record SDK versions and the upgrade path. Keep a runbook for provider outage, key rotation and tenant misconfiguration.

**Version and plan dependence.** Provider SDKs, APIs, key models and plan features change continuously. Discover the installed versions and read the current docs. Firebase session cookies, Supabase key formats and Clerk token verification have all changed across releases; do not generalize one provider's behavior to another.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Secret key in the client | Service-role or management key in a bundle. | Rotate immediately; move the call server-side; scan artifacts. |
| Decoded token trusted | Claims read without signature, issuer or audience. | Use the provider verifier; reject and re-authenticate. |
| Wrong-environment token | Staging token works in production. | Pin issuer/audience per environment; rotate keys. |
| Client-supplied identity | `userId` or `orgId` from the request is trusted. | Derive from the verified token and membership. |
| Provider session as authorization | A valid login reaches another tenant's data. | Add resource-level checks; test direct IDs. |
| Wildcard redirect | Any site can receive a callback. | Exact redirects per environment; remove wildcards. |
| Unsigned webhook | Anyone can create or delete local users. | Verify signature and timestamp; reject unsigned calls. |
| Webhook reordering/loss | Deleted user recreated; stale access remains. | Idempotency, timestamp comparison, reconciliation. |
| Duplicate identity | Two local users or a wrong merge. | Stable subject plus explicit merge review. |
| Stale claims | Role changed but token still valid. | Short lifetime, refresh, local re-evaluation. |
| Plan/region assumption | A required feature is unavailable. | Verify before committing; document the gap. |
| No exit | Users or hashes cannot be exported. | Negotiate export and retention before launch. |
| Production test | Real users or tenant used. | Separate test tenant and synthetic identities. |

Report blocked work explicitly: the provider capability you could not confirm, the tenant setting you could not read, and the data-residency or plan constraint that remains.

## Verification and completion criteria

- **Detection:** provider, SDK versions, environment and tenant owner are recorded; the evidence is in the repository or console, not inferred.
- **Trust boundary:** authenticator, token issuer, session owner and attribute owners are written down and match the code.
- **Configuration:** dev/staging/prod are separate; redirects are exact; only required identity methods are enabled; management keys are scoped.
- **Keys:** a client-bundle scan finds no secret, service-role or management credential; server-only variables are named and read server-side.
- **Token validation:** expired, wrong issuer, wrong audience, bad signature and revoked tokens are rejected; a valid token maps to the intended local user.
- **Identity:** duplicate email, provider email change, deleted user and re-created user have defined outcomes; no merge happens on an unverified email.
- **Tenancy:** a client-selected organization cannot reach a tenant the subject does not belong to; roles are mapped locally.
- **Webhooks:** unsigned, replayed, stale and out-of-order events are handled; a missed event is repaired by reconciliation.
- **Lifecycle:** deletion propagates or is reconciled; export and exit are documented.
- **Tests:** sign-up, sign-in, logout, expired/revoked token, webhook replay, duplicate email, organization switch and direct unauthorized API access have been run with synthetic users.

Complete when the provider and versions are recorded, the trust boundary and authoritative stores are explicit, redirects and keys are scoped, tokens are validated server-side, identity mapping handles duplicates and email changes, webhooks are signed and idempotent, authorization lives outside the provider, deletion and export are defined, and no production tenant was changed by the agent.

## Related first-party skills

- Children: `identity-providers-integration` for a detected provider; `identity-providers-migration` when existing identities move. Select one; do not load both by default.
- `authentication` — provider-agnostic identity lifecycle and decisions.
- `authentication-oauth-oidc` — protocol validation, state, PKCE and token claims.
- `authentication-sessions` — application session versus provider session.
- `authentication-authorization` — local roles, ownership and tenant checks.
- `authentication-credentials` — password and MFA policy when the provider stores credentials.
- `authentication-service-auth` — machine callers and management API access.
- `authentication-mobile-auth` — native redirects and secure token storage.
- `security`, `security-secrets`, `security-web-security` — threat framing, key handling and callback security.
- `backend-http-api`, `api-design-webhooks` — verification middleware and webhook contracts.
- `database`, `database-security` — local user mapping, RLS and service-role boundaries.
- `nextjs-authentication`, `nextjs-middleware`, `react` — detected framework integration.
- `testing`, `testing-integration`, `testing-end-to-end` — provider flows and denial tests.
- `observability`, `observability-logging` — auth and webhook monitoring.
- `security-privacy` — residency, retention and deletion.

Compose selectively: a fresh Supabase integration needs the provider child, database and backend; it does not need migration or enterprise SSO guidance.

## External recommendations

None. Managed identity providers change features, limits and security guidance frequently, and an external recommendation cannot substitute for checking the current tenant configuration and documentation. The provider's official docs are the primary integration source. Any third-party SDK wrapper or starter is a dependency requiring review.

## Sources

- Clerk, *Documentation*, https://clerk.com/docs — sessions, JWT templates, organizations, webhooks and backend API; accessed 2026-12-08.
- Clerk, *Webhooks overview*, https://clerk.com/docs/webhooks/overview — Svix delivery, signature verification and ordering; accessed 2026-12-08.
- Auth0, *Documentation*, https://auth0.com/docs — applications, APIs, organizations, actions and token validation; accessed 2026-12-08.
- Auth0, *Validate Access Tokens*, https://auth0.com/docs/secure/tokens/access-tokens/validate-access-tokens — audience and scope checks; accessed 2026-12-08.
- Firebase, *Authentication documentation*, https://firebase.google.com/docs/auth — ID tokens, custom claims, session cookies and tenants; accessed 2026-12-08.
- Firebase, *Manage session cookies*, https://firebase.google.com/docs/auth/admin/manage-cookies — cookie creation, verification and revocation; accessed 2026-12-08.
- Supabase, *Auth documentation*, https://supabase.com/docs/guides/auth — sessions, JWTs, SSR, RLS and hooks; accessed 2026-12-08.
- Supabase, *API keys*, https://supabase.com/docs/guides/api/api-keys — publishable/secret keys, legacy keys and RLS bypass; accessed 2026-12-08.
- OpenID Connect Core 1.0, https://openid.net/specs/openid-connect-core-1_0.html — accessed 2026-12-08.
- RFC 9700, *OAuth 2.0 Security Best Current Practice*, January 2025 — accessed 2026-12-08.
- RFC 8725, *JWT Best Current Practices*, April 2020 — accessed 2026-12-08.
- OWASP, *ASVS*, https://owasp.org/www-project-application-security-verification-standard/ — accessed 2026-12-08.

Provider plans, regions and SDK behavior differ; mark them version- and plan-dependent. Do not cite a source as reviewed until it has been opened and its date recorded.

## Reference map

| File | Load when |
|---|---|
| [Provider selection](references/provider-selection.md) | Comparing providers, writing requirements, checking plan/region fit or documenting a decision |
| [Trust boundary](references/trust-boundary.md) | Deciding token/session ownership, key separation, server verification and webhook paths |
| [Identity mapping](references/identity-mapping.md) | Designing local users, subjects, verified email, organizations, lifecycle and reconciliation |
| [Failure modes](references/failure-modes.md) | Diagnosing secret leakage, token trust, webhook forgery, duplicate identity or lock-in |
| [Sources](references/sources.md) | Checking which provider page or standard supports a claim and recording review evidence |
