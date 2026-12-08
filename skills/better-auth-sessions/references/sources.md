# Session sources and version notes

## When to load this reference

Load when you need the exact Better Auth session page, cookie page, plugin page or standard behind a claim about expiry, caching, revocation or verification, or when recording what was reviewed. It also states which claims this capability does not own.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [Session management](https://www.better-auth.com/docs/concepts/session-management) | Session table, `expiresIn`, `updateAge`, `freshAge`, cookie cache, secondary storage, stateless mode, revocation calls | Living docs; version selector applies | 2026-12-08 |
| [Cookies](https://www.better-auth.com/docs/concepts/cookies) | `session_token`, `session_data`, prefix, attributes, cross-subdomain, Safari ITP | Living docs | 2026-12-08 |
| [Options reference](https://www.better-auth.com/docs/reference/options) | `session`, `emailAndPassword`, `emailVerification`, `account`, `advanced` | Living docs | 2026-12-08 |
| [Email and password](https://www.better-auth.com/docs/authentication/email-password) | Verification, reset and enumeration protection | Living docs | 2026-12-08 |
| [Two-Factor Authentication](https://www.better-auth.com/docs/plugins/2fa) | Challenge state, passwordless caveat, trusted devices, backup codes | Living docs | 2026-12-08 |
| [Organization](https://www.better-auth.com/docs/plugins/organization) | Active organization, membership, roles and session hook | Living docs | 2026-12-08 |
| [Admin](https://www.better-auth.com/docs/plugins/admin) | Impersonation and `impersonatedBy` | Living docs | 2026-12-08 |
| [Multi-session](https://www.better-auth.com/docs/plugins/multi-session) | Device sessions, switching, revoke and `maximumSessions` | Living docs | 2026-12-08 |
| [Releases](https://github.com/better-auth/better-auth/releases) | Exact tags and revocation-related fixes | v1.7.30 stable, v1.8.0-beta.13 pre-release, both 2026-12-07 | 2026-12-08 |
| [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) | Idle/absolute timeout, renewal, logout | Living document | 2026-12-08 |
| [OWASP CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) | Cookie and origin interaction | Living document | 2026-12-08 |
| [RFC 6265](https://www.rfc-editor.org/rfc/rfc6265) | Cookie attributes and scope | April 2011 | 2026-12-08 |
| [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) | Reauthentication and session requirements by assurance level | Final, July 2025 | 2026-12-08 |

## Claims and their evidence

| Claim | Source | Caveat |
|---|---|---|
| The session table stores `id`, `token`, `userId`, `expiresAt`, `ipAddress` and `userAgent` | Session management | Additional fields and naming can be customised. |
| `expiresIn` defaults to 7 days and `updateAge` to 1 day | Session management; Options reference | Confirm in the installed version; the values are defaults, not requirements. |
| `freshAge` defaults to one day and can be disabled with `0` | Session management | Disabling freshness removes a re-authentication gate. |
| `cookieCache` is disabled by default and delays revocation until `maxAge` | Session management | The page states the trade-off explicitly; quote it with the window. |
| Cache strategies are `compact`, `jwt` and `jwe` | Session management | All are tamper-proof; readability and size differ. |
| `disableCookieCache` forces a database read | Session management | Use for high-assurance reads, not as a global default without measuring. |
| Secondary storage is the session store when configured | Session management | `storeSessionInDatabase` changes durability; eviction behaviour matters. |
| `revokeSessionsOnPasswordReset` defaults to false | Options reference | A stolen session can survive a reset unless enabled. |
| Reset and verification tokens expire in 3600 seconds by default | Options reference | Configurable; short is better for a bearer link. |
| 2FA discards the pending session until verification | 2FA plugin | Some sign-in methods are not challenged by default. |
| Organization active state is stored on the session | Organization plugin | Membership changes may not refresh another device's session. |
| Multi-session default maximum is five sessions per device | Multi-session plugin | Confirm the installed version; it is a product choice. |
| Cookies are `HttpOnly` and `Secure` in production with `SameSite=Lax` | Cookies; Security reference | Observe the deployed response; proxies and frameworks can alter it. |

## Status notes

- **Documentation is living and describes the current release.** Use the version selector or the repository tag; prefer installed types on conflict.
- **The 1.7.x line is the stable anchor; 1.8.0 is beta.** Session and revocation behavior can differ between them; do not mix examples.
- **Revocation bugs have been fixed in patch releases.** Read the changelog for the installed patch and test the denial rather than trusting a success response.
- **Cookie cache is a design trade, not a default.** The parent skill requires a stated staleness bound.
- **OWASP cheat sheets are living documents.** Record the access date; do not present them as a certification.
- **NIST SP 800-63B-4 sets assurance-based requirements.** Reauthentication intervals must be read from the final text, not inferred from a summary.

## Discovery order

1. The observed `Set-Cookie`, the session record and the revocation response in a non-production environment.
2. Installed `better-auth` and plugin versions and their changelogs.
3. The versioned session-management and cookies pages.
4. The specific plugin page for any session field or challenge behaviour.
5. The OWASP/NIST baseline for the intended assurance level.
6. A tutorial only as an unreviewed lead.

## What this capability does not source

- Session fixation, refresh-family design and protocol-neutral cookie theory: `authentication-sessions`.
- Password hashing, reset-token generation and TOTP mechanics: `authentication-credentials`.
- OAuth/OIDC token validation and provider logout: `authentication-oauth-oidc`.
- Application authorization and tenancy: `authentication-authorization`.
- Secret custody and signing-key rotation: `security-secrets`.
- Session schema migration and handler mounting: `better-auth-setup`.

Version note: all session claims are tied to the documentation read on 2026-12-08 and the release tags above. Re-verify defaults, cookie names and plugin fields for a different install.

## Sources

- Better Auth documentation: session management, cookies, options, email/password and the two-factor, organization, admin and multi-session plugin pages — living pages, accessed 2026-12-08.
- Better Auth GitHub releases: v1.7.30 stable and v1.8.0-beta.13 pre-release, both released 2026-12-07, https://github.com/better-auth/better-auth/releases — accessed 2026-12-08.
- OWASP, *Session Management Cheat Sheet* and *Cross-Site Request Forgery Prevention Cheat Sheet*, living documents — accessed 2026-12-08.
- IETF, *RFC 6265, HTTP State Management Mechanism*, April 2011 — accessed 2026-12-08.
- NIST, *SP 800-63B-4, Digital Identity Guidelines*, final, July 2025 — accessed 2026-12-08.
