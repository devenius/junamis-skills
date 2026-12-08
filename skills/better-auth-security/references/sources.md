# Sources and version notes

## When to load this reference

Load when you need to confirm which official page supports a security claim, record what was reviewed, or decide whether a statement is stable enough to quote. The installed package and the provider's current advisory take precedence over any summary here.

## Version register

| Component | Anchor at authoring | What to verify |
|---|---|---|
| `better-auth` | 1.7.30 stable; 1.8.0 beta.13 | Exact installed version and release notes. |
| Server/client packages | Version independently | Matching package versions in the lockfile. |
| Two-factor plugin | Ships with the core plugin line in current docs | Import path and challenge coverage for the installed version. |
| Passkey plugin | `@better-auth/passkey` in current docs | Package name, `rpID`, origin and registration options. |
| API-key plugin | `@better-auth/api-key` in current docs | Package name, permission model and storage mode. |
| Adapters | Independent | Adapter version and generated schema. |
| Framework integration | Independent | Next.js or other framework adapter version. |

Do not assume the authoring anchors are installed. Read `package.json`, the lockfile and the resolved package metadata. Record the date of the check.

## Better Auth pages used

| Topic | Page | Reviewed |
|---|---|---|
| Trusted origins, CSRF, cookies, rate limits, proxy headers, secret rotation | https://www.better-auth.com/docs/reference/security | 2026-12-08 |
| Account linking, unlinking, `validateUserInfo` | https://www.better-auth.com/docs/concepts/users-accounts | 2026-12-08 |
| Two-factor enrollment, recovery, trusted devices, lockout | https://www.better-auth.com/docs/plugins/2fa | 2026-12-08 |
| Passkey RP ID, origins, user verification | https://www.better-auth.com/docs/plugins/passkey | 2026-12-08 |
| Organization roles, invitations, active organization | https://www.better-auth.com/docs/plugins/organization | 2026-12-08 |
| Admin roles, bans, sessions, impersonation | https://www.better-auth.com/docs/plugins/admin | 2026-12-08 |
| API keys, permissions, expiry, rate limits | https://www.better-auth.com/docs/plugins/api-key | 2026-12-08 |
| Advisories | https://github.com/better-auth/better-auth/security/advisories | 2026-12-08 |

## Advisory watch

The public advisory list at the URL below is the source of truth. Titles observed on 2026-12-08 include unverified provider email treated as verified (GHSA-9hm7-xhfp-cx58), OAuth state usable as a magic link (GHSA-965c-763c-88jm), email-change links remaining valid after the address changes hands (GHSA-hwq2-v29r-p69r), email OTP attempt-limit races (GHSA-2f9c-7xj7-gh55), and an admin `user:update` path that can change another user's phone number (GHSA-g95c-wqvr-8c3j). These are discovery leads, not a statement that the installed version is affected. Open the advisory and read its affected and fixed ranges before making a claim.

## Claims that need the installed version

- Whether a specific option exists (`disableImplicitLinking`, `allowDifferentEmails`, `updateUserInfoOnLink`, `requireEmailVerificationOnInvitation`, `validateUserInfo`).
- Whether `disableOriginCheck` also disables CSRF (current docs say yes for backward compatibility).
- Which sign-in endpoints receive a 2FA challenge by default.
- Default trusted-device duration, lockout thresholds and backup-code behavior.
- Whether the passkey plugin is bundled or a separate package.
- Whether the API-key plugin is bundled or a separate package.
- Secret-rotation format and pending-flow behavior after a key change.

If the installed types do not show the option, do not recommend it. If the behavior cannot be observed, report it as unverified.

## Standards and guidance

| Source | Use | Reviewed |
|---|---|---|
| OWASP, *Cross-Site Request Forgery Prevention Cheat Sheet* | Origin, Fetch Metadata, tokens, SameSite limits | 2026-12-08 |
| OWASP, *Authentication Cheat Sheet* | Enumeration resistance, lockout, recovery | 2026-12-08 |
| OWASP, *Authorization Cheat Sheet* | Deny-by-default, object-level checks | 2026-12-08 |
| OWASP, *Multifactor Authentication Cheat Sheet* | Factor policy and recovery | 2026-12-08 |
| NIST SP 800-63B-4, 2025 | Authenticator assurance and reauthentication | 2026-12-08 |
| RFC 9700, January 2025 | OAuth security for social providers | 2026-12-08 |
| RFC 8725, April 2020 | JWT validation rules | 2026-12-08 |

These are reference targets, not proof that a deployment complies. Confirm the current edition and the deployed versions before quoting a requirement.

## How to record a review

```text
Review date:
better-auth version:
Plugin packages and versions:
Adapter and framework:
Origins checked:
CSRF options checked:
Linking policy:
MFA/passkey policy:
Organization/admin/API-key scope:
Advisory checked (URL, date, affected range):
Unverified items:
Owner:
```

Never record a secret, token, cookie value, TOTP URI or full user export in the review note.

## Sources

- Better Auth documentation pages listed above, accessed 2026-12-08.
- Better Auth GitHub security advisories, accessed 2026-12-08.
- OWASP Cheat Sheet Series pages listed above, accessed 2026-12-08.
- NIST, *SP 800-63B-4*, 2025, https://pages.nist.gov/800-63-4/sp800-63b.html — accessed 2026-12-08.
- IETF, *RFC 9700*, January 2025, https://www.rfc-editor.org/rfc/rfc9700 — accessed 2026-12-08.
- IETF, *RFC 8725*, April 2020, https://www.rfc-editor.org/rfc/rfc8725 — accessed 2026-12-08.
