---
name: identity-providers-integration
description: "Integrate one detected identity provider (Clerk, Auth0, Firebase Authentication, Supabase Auth, or a self-hosted IdP such as Authelia or Keycloak) with the client and server SDKs: tenant configuration, exact redirects, key separation, token or session verification, local user mapping, organizations, webhooks, logout and revocation. Use when wiring a provider into an app, fixing token validation, or correcting a service-role or webhook boundary."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: identity-providers
  category: security-identity
  kind: capability
---

# Identity provider integration

## Purpose and activation

Own a single provider integration in the detected stack: configure the provider application or tenant, wire the client and server SDKs, verify the token or session at the server boundary, map the provider identity into local records, synchronize organizations and roles, receive webhooks, and define logout and revocation. The deliverable is a version-pinned integration map, exact redirect and key configuration, server verification code, an identity mapping, a webhook contract, and hostile-path tests.

Activate when:

- Clerk, Auth0, Firebase Auth or Supabase Auth is already present and needs review or completion;
- login works but the API accepts tokens without issuer, signature or (where the token carries it) audience validation;
- a secret, service-role or management key may be in the client;
- organizations, custom claims or local user tables need synchronization;
- webhooks create or delete local users without verification;
- logout, revocation or session refresh behaves inconsistently.

Do not use this skill to choose a provider or to move existing identities. It assumes the provider and the target boundary are known.

## When not to use

- **Provider selection or a fresh architecture decision.** Use `identity-providers`.
- **Moving users, hashes, factors, organizations or sessions.** Use `identity-providers-migration`.
- **Generic OAuth/OIDC client work without a provider SDK.** Use `authentication-oauth-oidc`.
- **Designing roles, ownership or tenant policy.** Use `authentication-authorization`.
- **Better Auth configuration.** Use `better-auth` and its children.
- **Password hashing, MFA UX or recovery policy.** Use `authentication-credentials`; integration consumes the provider result.
- **Secret storage and rotation mechanics.** Use `security-secrets`.
- **Changing a production tenant, rotating live keys or testing with real users.** The user performs these actions with explicit authorization.

## Project discovery

Detect before importing. Record evidence, not assumptions.

| Area | Evidence to collect |
|---|---|
| Provider | Packages, env vars, issuer/domain, SDK initialization, middleware/proxy, hosted pages, database tables. |
| Versions | Provider SDK, framework adapter, server runtime, API version; `package.json` and lockfile. |
| Environment | Dev/staging/prod application or tenant; owner; redirect URIs; allowed origins; plan and region. |
| Client | Browser, server-rendered, native, CLI; cookie or bearer; how the SDK is initialized. |
| Server | Framework route/middleware model; where verification happens; where local users are read. |
| Token | ID/session/access token; issuer, audience, signing algorithm, lifetime, refresh. |
| Keys | Publishable/public values versus secret, service-role, management or service-account credentials; every read site. |
| Identity | Local user table, provider subject column, email verification, organization tables, role mapping. |
| Webhooks | Endpoint, event list, signature headers, retry policy, current handler, reconciliation. |
| Logout | Local cookie clear, provider logout endpoint, global versus local sign-out. |
| Tests | Test tenant, synthetic users, ability to mint expired/revoked tokens and replay events. |

## Workflow

1. **Detect and pin versions.** Identify the provider from dependencies and configuration. Record SDK and framework versions and the tenant/application IDs (not secrets). Read the installed types before using a method.
2. **Draw the trust boundary.** Mark where the token is issued, where it is verified, where the app session lives, and where authorization happens. Use the `identity-providers` family's trust-boundary reference if the boundary is unclear.
3. **Verify tenant configuration.** Exact redirect URIs and origins per environment, enabled identity methods, email verification, MFA policy, session lifetime, organization settings and plan limitations. Read the console; do not assume defaults.
4. **Separate keys.** Publishable/public keys may ship. Secret, service-role, management and service-account credentials stay server-side. Scan the client bundle and source maps. If a secret was exposed, rotate it.
5. **Validate at the server.** Use the provider's supported verifier, pin the issuer and, when the token model carries `aud`, the audience; enforce an algorithm allowlist, check expiry and resolve the subject. Reject tokens from another environment.
6. **Map the identity.** Store the local user ID and the provider subject. Apply the verified-email rule. Handle duplicate email, provider email change, deleted user and re-created user.
7. **Handle organizations and roles.** Map provider organizations to local tenants, synchronize membership, and enforce authorization locally. A client-selected organization or role is a request, not a grant.
8. **Harden webhooks.** Verify the provider's signature scheme and timestamp, deduplicate by event ID, make handlers idempotent, tolerate out-of-order events, and reconcile missed events.
9. **Define session and logout.** State whether the provider session or an app session is authoritative. Implement refresh with one owner, clear the right cookie, and call the provider logout where supported.
10. **Test hostile paths.** Expired, revoked, wrong-issuer and (where the token model carries `aud`) wrong-audience tokens; replayed webhook; duplicate email; unverified email; organization switch; direct API call with a valid token but insufficient permission.

### Shared token validation

| Check | Requirement |
|---|---|
| Signature | Provider JWKS or SDK verifier; reject `none`, token-supplied keys and unknown algorithms. |
| Issuer | Exact expected issuer for this environment. |
| Audience | Only when the token model carries `aud` (JWT template or API access token); default session tokens rely on `azp` and issuer. |
| Authorized party | Validate `azp` where multiple audiences or subdomain cookie leakage is possible. |
| Expiry | `exp`, `nbf`, `iat`, bounded clock skew. |
| Subject | Stable provider subject; local user lookup; status active. |
| Claims | Treat custom roles/orgs as untrusted input until mapped locally. |
| Revocation | Provider-specific; know whether a cached token remains valid until expiry. |

### Webhooks by provider

| Provider | Mechanism | Verification |
|---|---|---|
| Clerk | Svix-delivered webhooks | `svix-id`, `svix-timestamp`, `svix-signature`; use `verifyWebhook`; deduplicate by `svix-id`; no ordering guarantee; at-least-once delivery. |
| Auth0 | Event/log streaming and Actions; verify what the plan provides | Authenticate the receiver yourself unless the current docs define a signature; do not invent a header. |
| Firebase | Blocking functions and Auth event handlers (Cloud Functions) | Invocation is platform-authenticated; an HTTP receiver you expose is your own endpoint and needs its own authentication. |
| Supabase | Auth HTTP hooks using Standard Webhooks | `webhook-id`, `webhook-timestamp`, `webhook-signature`; verify with a Standard Webhooks library; 20 KB payload limit; 5 s budget; retries on 429/503. |

A webhook is not a transaction with the local database. A handler that creates or deletes users must verify first, then act idempotently.

## Correctness, security and performance

**Correctness.** A token is valid only for the environment it was issued for, and for the audience when the token model includes one, and only while the subject exists and is active. Distinguish provider authentication from local authorization. Define what happens when a webhook arrives before the local user exists, after deletion, or twice. Test refresh and logout at the boundaries.

**Security.** Validate issuer, signature and expiry, plus audience when the token model carries `aud`, before reading any claim. Derive user, tenant and role from the verified token plus local membership, never from request parameters. Keep secret keys server-side and least-privileged. Verify webhook signatures and timestamps. Use the user-scoped database client for user requests; reserve elevated clients for explicit admin paths. Never log tokens, codes or full claims.

**Performance.** Cache JWKS with a bounded TTL and refresh on an unknown `kid` with rate limiting. A provider call per request adds latency and an outage dependency. Webhook handlers should acknowledge quickly and queue slow work. Session refresh should happen in one place, not in every component.

**Operability.** Monitor verification failures by reason, webhook failures and drift, token refresh errors and key age. Record SDK versions and the upgrade path. Provide a runbook for provider outage, key rotation, webhook backlog and tenant misconfiguration.

**Version and plan dependence.** Provider SDKs and APIs change continuously. Clerk token verification depends on `@clerk/backend` version for newer key sizes; Firebase session cookies have a bounded duration and cannot be used with other Firebase services; Supabase is replacing legacy `anon`/`service_role` keys with publishable/secret keys. Discover and record the actual versions.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Secret in the client | Service-role or management key in a bundle. | Rotate, move server-side, rescan artifacts. |
| Decoded token trusted | Claims read without verification. | Use the SDK verifier; audit access. |
| Wrong audience | A token for another API is accepted (only for token models that carry `aud`). | Pin `aud` when present; test a wrong-audience token. |
| Wrong environment | Staging token works in production. | Pin issuer; audience only when carried; separate tenants. |
| Client-supplied identity | `userId`/`orgId` from the request is trusted. | Derive from the verified token and membership. |
| Provider session as authorization | Valid login reaches another tenant's data. | Add resource checks; test direct IDs. |
| Unsigned or unverified webhook | Anyone can create or delete users. | Verify signature and timestamp; replay test. |
| Webhook ordering/loss | Deleted user recreated; stale access. | Idempotency, timestamps, reconciliation. |
| Duplicate email | Two local users or a wrong merge. | Subject mapping and explicit merge. |
| Stale custom claims | Role changed but token remains valid. | Short lifetime, force refresh, local re-evaluation. |
| Service-role misuse | Every request bypasses RLS. | User-scoped client; explicit admin paths. |
| Plan assumption | Required feature is unavailable. | Verify plan/region; document the gap. |
| Production identity test | Real users or tenant used. | Test tenant and synthetic users. |

Report blocked work explicitly: the method you could not confirm for the installed SDK, the tenant setting you could not read, and the residual risk.

## Verification and completion criteria

- **Detection:** provider, SDK versions, environment and tenant owner are recorded.
- **Configuration:** separate applications/tenants; exact redirects; only required identity methods; plan constraints recorded.
- **Keys:** client bundle and source maps contain no secret, service-role or management credential; server reads are named.
- **Token:** expired, wrong issuer, bad signature and revoked tokens are rejected; wrong-audience is rejected only when the token model carries `aud`; a valid token resolves the intended local user.
- **Identity:** duplicate email, provider email change, deletion and re-creation have defined outcomes.
- **Organizations:** a client-selected organization cannot access a foreign tenant; roles are mapped locally.
- **Webhooks:** unsigned, replayed, stale and out-of-order events are handled; reconciliation repairs a missed event.
- **Sessions:** refresh has one owner; logout clears the local session and the provider session where supported; revocation behavior is documented.
- **Tests:** sign-up, sign-in, verification, MFA challenge, organization switch, expired/revoked token, webhook replay, duplicate email and direct unauthorized API access.

Complete when the provider and versions are recorded, environments are separate, keys are server-only, tokens are verified with issuer, signature, expiry and audience only when the token model carries it, identity mapping is stable, webhooks are signed and idempotent, authorization is local, logout and revocation are defined, and no production tenant was changed by the agent.

## Related first-party skills

- `identity-providers` — parent; load when provider choice or the broader trust boundary is still open.
- `identity-providers-migration` — only when existing identities or sessions move.
- `authentication`, `authentication-oauth-oidc` — canonical identity and protocol validation.
- `authentication-sso-gateway` — Authelia as a forward-auth/SSO gateway in front of self-hosted apps.
- `authentication-sessions` — local session lifecycle, refresh and revocation.
- `authentication-authorization` — roles, ownership and tenant checks.
- `authentication-credentials` — password/MFA policy when the provider stores credentials.
- `authentication-service-auth` — service callers and management API access.
- `security-secrets` — key storage, rotation and leak response.
- `security-web-security` — cookies, CSRF, redirects and XSS around the callback.
- `backend-http-api`, `api-design-webhooks` — verification middleware and webhook contracts.
- `database`, `database-security` — local identity tables, RLS and service-role boundaries.
- `nextjs-authentication`, `nextjs-middleware`, `react` — detected framework integration.
- `testing`, `testing-integration`, `testing-end-to-end` — provider flow and denial tests.
- `observability`, `observability-logging` — auth and webhook monitoring.
- `security-privacy` — provider data, residency and deletion.

Load only the detected provider's reference. Do not present four parallel integrations as one task. When the provider is self-hosted, start with [Self-hosted IdP](references/self-hosted-idp.md) and then the protocol-specific reference that applies.

## External recommendations

None. Provider SDKs, plans and security guidance change frequently. Use the provider's current official documentation and the detected SDK's types. Any third-party wrapper, starter or community plugin is an unreviewed dependency and must be checked for maintenance, scope and secret handling.

## Sources

- Clerk, *verifyToken()*, https://clerk.com/docs/reference/backend/verify-token — audience, issuer, authorized parties and JWKS; accessed 2026-12-08.
- Clerk, *Webhooks overview*, https://clerk.com/docs/webhooks/overview — Svix headers, retries and ordering; accessed 2026-12-08.
- Auth0, *Validate Access Tokens*, https://auth0.com/docs/secure/tokens/access-tokens/validate-access-tokens — audience and scope; accessed 2026-12-08.
- Auth0, *Log users out*, https://auth0.com/docs/authenticate/login/logout/log-users-out-of-auth0 — RP-initiated logout and allowed URLs; accessed 2026-12-08.
- Firebase, *Manage session cookies*, https://firebase.google.com/docs/auth/admin/manage-cookies — creation, verification, revocation; accessed 2026-12-08.
- Firebase, *Custom claims*, https://firebase.google.com/docs/auth/admin/custom-claims — size and propagation; accessed 2026-12-08.
- Supabase, *API keys*, https://supabase.com/docs/guides/api/api-keys — publishable/secret keys and RLS; accessed 2026-12-08.
- Supabase, *SSR clients*, https://supabase.com/docs/guides/auth/server-side/nextjs — `getClaims`, cookies and caching; accessed 2026-12-08.
- Supabase, *Auth Hooks*, https://supabase.com/docs/guides/auth/auth-hooks — Standard Webhooks and limits; accessed 2026-12-08.
- RFC 8725, *JWT Best Current Practices*, April 2020 — accessed 2026-12-08.
- OWASP, *ASVS*, https://owasp.org/www-project-application-security-verification-standard/ — accessed 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| [Clerk](references/clerk.md) | Detected Clerk: middleware, session token, JWT templates, organizations, webhooks and backend API |
| [Auth0](references/auth0.md) | Detected Auth0: applications versus APIs, audience, actions, organizations, management API and logout |
| [Firebase](references/firebase.md) | Detected Firebase Auth: ID tokens, custom claims, session cookies, tenants and revocation |
| [Supabase](references/supabase.md) | Detected Supabase Auth: key model, SSR clients, RLS, hooks and admin boundaries |
| [Self-hosted IdP](references/self-hosted-idp.md) | Authelia, Keycloak or an LDAP directory is the provider; compare with managed options and plan HA, backups and key custody |
| [Sources](references/sources.md) | Confirming a provider claim and recording versions and review evidence |
