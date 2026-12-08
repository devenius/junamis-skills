# Failure modes and recovery

## When to load this reference

Load when a Better Auth security review found a defect, an incident is suspected, or a configuration "works" only because a control was weakened. Each row states the signal, the immediate containment and the durable fix.

## Account takeover

| Signal | Containment | Durable fix |
|---|---|---|
| OAuth login attached to an existing user by email | Disable implicit linking; revoke sessions for affected users; review account and link events. | Key identity on `providerId` + `accountId`, require verified email, and use explicit linking. |
| Provider asserts an unverified email | Reject the link; force verification. | Treat provider email as a claim, not ownership. |
| Duplicate local users for one person | Freeze automated merging; review each with evidence. | Stable subject mapping plus a documented merge runbook. |
| Provider email changed and the user inherited another account | Disable automatic linking; audit sessions created around the change. | Do not key on email; re-check domain/org policy on provider sign-in. |
| Last sign-in method unlinked | Restore access through support with identity proof. | Block unlinking the last method; keep a recovery factor. |

Never "fix" a takeover by deleting audit evidence. Preserve account, session and link events; revoke first.

## Origin and CSRF

| Signal | Containment | Durable fix |
|---|---|---|
| `trustedOrigins: ["*"]` or a broad wildcard | Remove the wildcard; rotate secrets if exposure is plausible; review sessions created from unexpected origins. | Exact origins per environment and a controlled preview allowlist. |
| `disableCSRFCheck: true` | Re-enable; treat state-changing auth routes as exposed; review recent changes. | Fix the client request shape. |
| `disableOriginCheck: true` | Remove it; audit redirect and callback URLs. | Explicit redirect allowlist; no global disable. |
| Custom route calls `auth.api` without checks | Add an origin/Fetch Metadata check and validate redirect parameters. | Route browser mutations through `auth.handler` where possible. |
| `trustedProxyHeaders` with a spoofable proxy | Disable or fix the proxy to overwrite headers. | Pin `baseURL` or trust only the proxy. |
| Subdomain cookie sharing | Narrow or remove `crossSubDomainCookies`; revoke sessions. | Host-only cookies unless every subdomain is trusted. |

## MFA and recovery

| Signal | Containment | Durable fix |
|---|---|---|
| Admin signs in with password only | Require enrollment and deny privileged actions until enrolled. | Role-based enforcement plus step-up. |
| Social or passkey sign-in skips 2FA | Gate those flows server-side or require step-up. | A single post-authentication assurance check. |
| Factor reset without proof | Freeze support resets; audit recent resets. | Re-authentication, verified support case and notification. |
| Backup codes shown again to a stale session | Require a fresh session; regenerate. | Fresh-session rule and one-time display. |
| Lockout used to deny service | Tune counters and add per-account cooldown, not permanent lock. | Layered per-IP, per-account and per-tenant limits. |
| Trusted device lasts too long | Reduce the window; revoke trusted devices. | Policy by role and sensitivity. |

## Authorization

| Signal | Containment | Durable fix |
|---|---|---|
| Valid session reads another tenant | Add the missing resource check immediately; assess exposure. | Deny-by-default decision function on every path. |
| Client sends `organizationId` | Ignore request value; derive membership. | Tenant from verified context in every query and cache key. |
| Export or background job skips the check | Disable the path until fixed. | One shared policy function across UI, API, export and jobs. |
| API key reaches admin endpoints | Revoke or narrow the key; review its use. | Explicit permissions, tenant ownership and callee check. |
| Impersonation crosses tenants silently | Disable impersonation; audit sessions. | Scoped support role, reason, expiry and audit. |
| Stale role after removal | Invalidate caches; shorten TTL. | Versioned cache keys and event-driven invalidation. |

## Secrets and version claims

| Signal | Containment | Durable fix |
|---|---|---|
| Auth secret in a client bundle or repository | Rotate first; invalidate sessions if forgery is plausible; then clean artifacts. | Server-only secret store and build-time scanning. |
| Secret rotation broke pending OAuth/SAML flows | Restart those flows; keep the old key for verification where supported. | Planned rotation window and purpose-specific key rollout. |
| "We are on the latest, so we are safe" | Stop the claim; read the advisory for the exact version. | Record version and advisory review date. |
| Invented CVE or fixed-version claim | Remove it; cite the advisory or say unknown. | Evidence-backed reporting. |
| Real users used to test linking or MFA reset | Stop; use synthetic identities. | Staging database and a test tenant. |

## Incident order

1. Stop the exposure: disable the weak option, revoke keys or sessions, or turn off the affected path.
2. Preserve non-secret evidence: timestamps, account IDs, event types, correlation IDs.
3. Assess scope: which identities, sessions, tenants and keys were affected.
4. Rotate dependent secrets and invalidate sessions where forgery or theft is plausible.
5. Notify the owner and, where required, affected users or authorities.
6. Fix the root cause and add the regression test that would have caught it.
7. Record residual risk and the exact production actions the user performed.

## Sources

- Better Auth, *Security*, https://www.better-auth.com/docs/reference/security — disable options, cookies, rate limits; accessed 2026-12-08.
- Better Auth, *User & Accounts*, https://www.better-auth.com/docs/concepts/users-accounts — linking behavior; accessed 2026-12-08.
- Better Auth, *Two-Factor Authentication*, https://www.better-auth.com/docs/plugins/2fa — challenge scope and lockout; accessed 2026-12-08.
- OWASP, *Authentication Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *Authorization Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — accessed 2026-12-08.
