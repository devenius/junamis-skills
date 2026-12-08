# Trust boundary and token ownership

## When to load this reference

Load when deciding who authenticates, who issues and validates tokens, where the application session lives, which keys may reach the client, or how a webhook fits into the data flow.

## Four-party model

| Party | Responsibilities | Must not |
|---|---|---|
| Browser or native client | Start the flow, present the credential or token, render the result | Hold a secret key, decide authorization, or assert its own user ID |
| Application server | Validate the token, resolve the local user, issue or validate the app session, authorize the action | Trust a decoded token or a client-supplied tenant/role |
| Identity provider | Authenticate, issue tokens, manage provider session, publish JWKS, emit events | Be the application's authorization engine |
| Local database | Store the canonical user, membership and application roles | Be updated by an unverified webhook or a client assertion |

Draw the arrows. Mark where a token is created, where it is verified, where a session cookie is set, and where the authorization decision happens. If two arrows claim to authenticate, the boundary is ambiguous.

## Token and session choices

| Model | What the server validates | Session owner | Trade-off |
|---|---|---|---|
| Provider session token per request | Provider session token or JWT | Provider | Fewer local session tables; provider outage and revocation semantics apply. |
| Provider ID token exchanged for an app session | ID token once, then an app cookie | Application | Full local control; must implement expiry, rotation and revocation. |
| Provider access token used as app token | Access token on every call | Provider | Audience confusion risk; access tokens are for APIs, not app sessions. |
| Both provider and app sessions | Two validations | Split | Highest complexity; define precedence and logout propagation. |

Rules:

1. Pick one session owner for a given surface. Write down the other system's role.
2. If the app issues its own session, exchange a verified ID token or session token, then create a fresh random session ID. Never reuse a provider token as the app cookie.
3. If the provider session is the session, validate it on every server request with the provider's method; do not trust a cookie's contents because it is present.
4. Logout must invalidate the local session and, where supported, the provider session. One without the other leaves a usable credential.
5. Refresh must be single-owner. Two refresh loops can trigger reuse detection and sign users out.

## Public versus secret values

| Value | May ship to client? | Notes |
|---|---|---|
| Publishable/anon/public key | Yes | Identifies the application; RLS or equivalent still governs data. |
| Frontend API hostname / issuer | Yes | Public metadata, not a credential. |
| Tenant/project ID | Usually yes | Not a secret, but avoid exposing internal tenant names unnecessarily. |
| Secret key, service-role key | No | Full or elevated access; rotate if exposed. |
| Management API token | No | Administrative scope; server-only, short-lived. |
| Client secret | No | Confidential clients only. |
| Webhook signing secret | No | Verify inbound events server-side. |
| Private signing key / service account | No | Server-only; rotate with overlap. |

A framework's "public" environment prefix is a disclosure boundary. If a server key is referenced from a module that the bundler includes in the client, the key is exposed even if the variable name looks private. Scan the built output.

## Server verification checklist

- Use the provider's supported verifier or a maintained JWT library.
- Pin the issuer to this environment.
- Pin the audience to this application or API.
- Enforce an algorithm allowlist; reject `none` and token-supplied keys.
- Validate `exp`, `nbf`, `iat` with a small clock skew.
- For OIDC, validate `azp` when multiple audiences exist and `nonce` where the flow requires it.
- Resolve the local user from the provider subject, not from email or a request field.
- Check that the user is not suspended, deleted or banned in the local store.
- Apply authorization separately, using local roles and membership.

## Webhook path

A webhook is an untrusted HTTP request until verified. It is also not a transaction with the local database.

| Control | Requirement |
|---|---|
| Authentication | Signature over the raw body with the provider's documented scheme. |
| Replay | Timestamp window plus event ID deduplication. |
| Idempotency | Same event twice produces the same state. |
| Ordering | Compare object timestamps or fetch the latest state; do not assume order. |
| Retries | Return success quickly; move slow work to a queue. |
| Loss | Periodic reconciliation for users, memberships and deletions. |
| Deletion | Late create/update events must not resurrect a deleted user. |
| Secret | Server-only; rotation with overlap. |

A webhook handler that creates users from an unsigned payload is a public user-creation endpoint. A handler that deletes on an unsigned payload is worse.

## Environment isolation

- Separate tenant/application per environment, with separate keys and redirect URIs.
- A staging token must fail in production because issuer or audience differs.
- Do not share a production webhook secret with staging.
- Do not point a staging deployment at the production database or tenant.
- Test keys belong in the test environment, not in fixtures committed to the repository.

## Failure behavior

| Dependency fails | Desired behavior |
|---|---|
| Provider JWKS unreachable | Use a bounded cache; fail closed for new tokens; do not accept unverified tokens. |
| Provider API unreachable | Existing verified sessions may continue within policy; admin operations fail closed. |
| Webhook endpoint down | Provider retries; reconciliation repairs the gap. |
| Local DB unavailable | Authentication may succeed but authorization must fail closed. |
| Clock skew | Small allowance; alert on sustained skew. |

## Sources

- Clerk, *verifyToken()*, https://clerk.com/docs/reference/backend/verify-token — issuer, audience, authorized parties, JWKS; accessed 2026-12-08.
- Auth0, *Validate Access Tokens*, https://auth0.com/docs/secure/tokens/access-tokens/validate-access-tokens — audience and scopes; accessed 2026-12-08.
- Firebase, *Manage session cookies*, https://firebase.google.com/docs/auth/admin/manage-cookies — cookie claims and revocation; accessed 2026-12-08.
- Supabase, *SSR clients*, https://supabase.com/docs/guides/auth/server-side/nextjs — `getClaims` versus `getSession`; accessed 2026-12-08.
- RFC 8725, *JWT Best Current Practices*, April 2020 — accessed 2026-12-08.
- OWASP, *Webhook Security Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Webhook_Security_Cheat_Sheet.html — accessed 2026-12-08.
