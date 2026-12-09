# Sources and version notes

## When to load this reference

Load when confirming a provider-specific claim, recording the installed versions, or deciding whether an option or endpoint is safe to recommend.

## Version register

| Provider | What to record | Notes |
|---|---|---|
| Clerk | `@clerk/*` packages, instance type, frontend API hostname | Token verification support for newer signing keys depends on `@clerk/backend` version. |
| Auth0 | SDK, tenant domain, application type, API identifier and signing algorithm | Management API and Actions behavior are tenant/plan-dependent. |
| Firebase | `firebase`, `firebase-admin`, project ID, tenant ID, runtime | Session cookie bounds and Admin SDK methods are version-sensitive. |
| Supabase | `@supabase/supabase-js`, `@supabase/ssr`, project ref, key model | Legacy `anon`/`service_role` deprecation is scheduled for early 2027. |
| Framework | Next.js/React/Node or detected equivalent | Middleware, proxy and cookie helpers differ by version. |

## Provider pages reviewed

| Provider | Page | Reviewed |
|---|---|---|
| Clerk | https://clerk.com/docs/reference/backend/verify-token | 2026-12-08 |
| Clerk | https://clerk.com/docs/webhooks/overview | 2026-12-08 |
| Clerk | https://clerk.com/docs/reference/backend-api | 2026-12-08 |
| Auth0 | https://auth0.com/docs/secure/tokens/access-tokens/validate-access-tokens | 2026-12-08 |
| Auth0 | https://auth0.com/docs/authenticate/login/logout/log-users-out-of-auth0 | 2026-12-08 |
| Auth0 | https://auth0.com/docs/api/management/v2 | 2026-12-08 |
| Firebase | https://firebase.google.com/docs/auth/admin/manage-cookies | 2026-12-08 |
| Firebase | https://firebase.google.com/docs/auth/admin/custom-claims | 2026-12-08 |
| Firebase | https://firebase.google.com/docs/admin/setup | 2026-12-08 |
| Supabase | https://supabase.com/docs/guides/api/api-keys | 2026-12-08 |
| Supabase | https://supabase.com/docs/guides/auth/server-side/nextjs | 2026-12-08 |
| Supabase | https://supabase.com/docs/guides/auth/auth-hooks | 2026-12-08 |
| Supabase | https://supabase.com/docs/guides/database/postgres/row-level-security | 2026-12-08 |

## Claims that need re-verification

- The exact verifier method and its options for the installed SDK.
- Cookie names and whether the SDK stores the session in a cookie, local storage or memory.
- Default access/session token lifetimes and refresh rotation behavior.
- Whether custom claims/roles appear in the token by default or require configuration.
- Webhook event names, signature headers and retry schedule.
- Whether a provider offers a signed user-provisioning webhook at all.
- Session cookie minimum/maximum duration and revocation-check cost.
- Supabase key names and the legacy-key removal date.
- Framework middleware/proxy file name and behavior.

If the installed version does not expose the method or option, do not recommend it. State what could not be verified.

## Shared standards

| Source | Use | Reviewed |
|---|---|---|
| OpenID Connect Core 1.0 | ID token, subject, issuer and audience | 2026-12-08 |
| RFC 9700, January 2025 | OAuth flow and token security | 2026-12-08 |
| RFC 8725, April 2020 | JWT validation | 2026-12-08 |
| OWASP ASVS | Authentication and session controls | 2026-12-08 |
| OWASP Webhook Security Cheat Sheet | Signature, replay and idempotency | 2026-12-08 |
| Authelia OIDC provider/clients | Self-hosted OIDC provider behavior | 4.39.28 (2026-09-17); docs 2026-09-25, viewed 2026-12-09 |
| Keycloak Server Administration Guide | Realms, clients, mappers, LDAP federation | Docs at 26.8.2, viewed 2026-12-09 |
| RFC 4511 | LDAP protocol | June 2006, viewed 2026-12-09 |

## Review record

```text
Review date:
Provider:
Environment and tenant/project:
SDK packages and versions:
Framework and runtime:
Verification method used:
Issuer / audience / JWKS source:
Cookie or token storage:
Webhook scheme and event IDs:
Key names checked (no values):
Unverified items:
Owner:
```

Never record a secret, token, cookie value or user export in the review note.

## Sources

- Clerk documentation pages listed above, accessed 2026-12-08.
- Auth0 documentation pages listed above, accessed 2026-12-08.
- Firebase documentation pages listed above, accessed 2026-12-08.
- Supabase documentation pages listed above, accessed 2026-12-08.
- OpenID Connect Core 1.0, https://openid.net/specs/openid-connect-core-1_0.html — accessed 2026-12-08.
- RFC 9700, https://www.rfc-editor.org/rfc/rfc9700 — accessed 2026-12-08.
- RFC 8725, https://www.rfc-editor.org/rfc/rfc8725 — accessed 2026-12-08.
