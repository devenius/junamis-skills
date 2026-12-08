# Sources and version notes

## When to load this reference

Load when confirming a provider claim, recording what was reviewed, or deciding whether a statement is stable enough to quote. Provider behavior is version-, plan- and region-specific.

## Version register

| Component | What to record | Why |
|---|---|---|
| Provider | Clerk, Auth0, Firebase Authentication or Supabase Auth; tenant/project ID (not a secret) | Behavior and defaults differ. |
| SDK | Package names and exact versions from the lockfile | Methods and options change across majors. |
| Framework | Next.js/React/Node or detected equivalent | Middleware and cookie helpers are framework-specific. |
| Provider API | API version or endpoint family | Auth0 Management API and Clerk Backend API are versioned. |
| Plan/region | Current plan and data region | SSO, MFA, audit retention and residency are plan-dependent. |
| Key model | Current publishable/secret/legacy key format | Supabase is deprecating legacy `anon` and `service_role` keys in early 2027. |
| Session model | Provider session, app session or both | Determines verification and logout. |
| Webhook scheme | Signature headers, timestamp window, retry policy | Handlers must match the provider. |

## Provider documentation reviewed

| Provider | Page | Reviewed |
|---|---|---|
| Clerk | https://clerk.com/docs | 2026-12-08 |
| Clerk | https://clerk.com/docs/webhooks/overview | 2026-12-08 |
| Clerk | https://clerk.com/docs/reference/backend/verify-token | 2026-12-08 |
| Auth0 | https://auth0.com/docs | 2026-12-08 |
| Auth0 | https://auth0.com/docs/secure/tokens/access-tokens/validate-access-tokens | 2026-12-08 |
| Auth0 | https://auth0.com/docs/authenticate/login/logout/log-users-out-of-auth0 | 2026-12-08 |
| Firebase | https://firebase.google.com/docs/auth | 2026-12-08 |
| Firebase | https://firebase.google.com/docs/auth/admin/manage-cookies | 2026-12-08 |
| Firebase | https://firebase.google.com/docs/auth/admin/custom-claims | 2026-12-08 |
| Supabase | https://supabase.com/docs/guides/auth | 2026-12-08 |
| Supabase | https://supabase.com/docs/guides/api/api-keys | 2026-12-08 |
| Supabase | https://supabase.com/docs/guides/auth/auth-hooks | 2026-12-08 |
| Supabase | https://supabase.com/docs/guides/auth/server-side/nextjs | 2026-12-08 |

## Claims that must be re-verified

- Exact key names and environment-variable names for the installed SDK.
- Whether a provider session token is a JWT, opaque value or both in the current release.
- Default session lifetime, refresh rotation and global logout behavior.
- Which claims appear in the session token or JWT template by default.
- Whether organizations/tenants are available on the current plan and region.
- Webhook event names, signature headers, timestamp tolerance and retry schedule.
- Whether user export includes password hashes or MFA factors.
- Whether the framework integration uses middleware, proxy or route-level helpers in the installed version.

Do not turn an unchecked item into a claim. Write "unverified" and state what evidence is missing.

## Standards

| Source | Use | Reviewed |
|---|---|---|
| OpenID Connect Core 1.0 | ID token, `sub`, `aud`, `iss`, verification | 2026-12-08 |
| RFC 9700, January 2025 | OAuth security, PKCE, redirect and token handling | 2026-12-08 |
| RFC 8725, April 2020 | JWT validation and algorithm allowlists | 2026-12-08 |
| OWASP ASVS | Authentication and session requirements | 2026-12-08 |
| OWASP Webhook Security Cheat Sheet | Signature, replay and idempotency | 2026-12-08 |
| NIST SP 800-63B-4, 2025 | Authenticator assurance | 2026-12-08 |

## Review record

```text
Review date:
Provider and tenant/project:
Environment:
SDK packages and versions:
Framework and runtime:
Plan and region:
Token/session model:
Key names checked (no values):
Webhook scheme checked:
Documentation URLs opened:
Unverified items:
Owner:
```

Never write a secret, token, cookie value or full user record in the review note.

## Sources

- Clerk documentation pages listed above, accessed 2026-12-08.
- Auth0 documentation pages listed above, accessed 2026-12-08.
- Firebase documentation pages listed above, accessed 2026-12-08.
- Supabase documentation pages listed above, accessed 2026-12-08.
- OpenID Connect Core 1.0, https://openid.net/specs/openid-connect-core-1_0.html — accessed 2026-12-08.
- RFC 9700, https://www.rfc-editor.org/rfc/rfc9700 — accessed 2026-12-08.
- RFC 8725, https://www.rfc-editor.org/rfc/rfc8725 — accessed 2026-12-08.
