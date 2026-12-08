# Email verification, password reset and change-email

## When to load this reference

Load when configuring verification or reset mail, when unverified accounts can reach protected features, when a reset does not end other sessions, or when a change-email flow needs review. Token mechanics that are credential policy belong to `authentication-credentials`; this file covers the Better Auth configuration and its session effects.

## Configuration surface

| Option | Purpose | Default to verify |
|---|---|---|
| `emailVerification.sendVerificationEmail` | Sends the verification mail | Must be provided for the flow to work |
| `emailVerification.sendOnSignUp` | Send after sign-up | `undefined` follows `requireEmailVerification` |
| `emailVerification.sendOnSignIn` | Resend on sign-in when unverified | `false` |
| `emailVerification.autoSignInAfterVerification` | Create a session after verifying | Verify for the installed version |
| `emailVerification.expiresIn` | Verification token lifetime, seconds | 3600 (1 hour) |
| `emailAndPassword.requireEmailVerification` | Block session creation until verified | `false` |
| `emailAndPassword.sendResetPassword` | Sends the reset mail | Must be provided |
| `emailAndPassword.resetPasswordTokenExpiresIn` | Reset token lifetime, seconds | 3600 (1 hour) |
| `emailAndPassword.revokeSessionsOnPasswordReset` | Revoke sessions on reset | `false` |
| `emailAndPassword.onPasswordReset` | Callback after reset | Runs after save and revocation |
| `user.changeEmail` | Change-email flow and confirmation | Disabled unless configured |

Confirm each name and default in the installed version; these are the surface, not a copy-paste block.

## Verification checklist

- [ ] Verification is required where the product depends on a verified address for recovery or linking.
- [ ] The token is single-use and expires quickly; a resend invalidates or replaces the previous value as documented.
- [ ] Resend is rate-limited per account and per IP.
- [ ] The verification link uses the canonical base URL and an allowlisted redirect target.
- [ ] Unverified users cannot reach protected features or link accounts by email.
- [ ] The link is not logged, indexed or leaked through `Referer`.
- [ ] `autoSignInAfterVerification` is a deliberate choice, not a side effect.
- [ ] Changing an email requires confirmation at the old address where the risk requires it.

If `requireEmailVerification` is false, the application still has to decide what an unverified account may do. A common defect is a product that checks verification only in the UI.

## Reset checklist

- [ ] The reset request returns a uniform response whether or not the account exists.
- [ ] The token is single-use, short-lived and invalidated by a successful reset.
- [ ] The reset link uses the canonical origin and an allowlisted redirect.
- [ ] Other sessions are revoked, or the omission is an explicit accepted risk.
- [ ] The account owner is notified after a successful reset.
- [ ] Repeated requests are throttled and monitored.
- [ ] The new password meets the product policy and hashing stays in the library.
- [ ] A reset for an unverified address does not grant a verified state.

Better Auth protects against email enumeration on sign-up and change-email when verification or delayed sign-in is configured; reset should follow the same uniform-response principle. Do not add a "no such user" error to help the UI.

## Change-email flow

| Step | Requirement |
|---|---|
| Request | Authenticated user asks to change the address |
| Confirmation | Token sent to the new address, and optionally the old one |
| Freshness | Require a fresh session or re-authentication for the change |
| Apply | Only after confirmation; update the verified flag deliberately |
| Sessions | Revoke other sessions or require re-authentication |
| Notice | Inform the old address so a takeover is visible |
| Rollback | Support path for a mistaken or malicious change |

An email change is a credential-adjacent event. Treat it like a password change for session and notification purposes.

## Session effects

| Event | Session effect to verify |
|---|---|
| Sign-up with verification required | No session until verified, or a limited session depending on config |
| Verification success | Session created only if `autoSignInAfterVerification` is set |
| Resend verification | Old token invalidated or reused per the installed behaviour |
| Password reset | Other sessions revoked only when configured; current session handling must be explicit |
| Password change | Other sessions revoked when `revokeOtherSessions` is passed |
| Email change | Other sessions revoked or step-up required |
| Account deletion | Sessions revoked and data handled per policy |

## Token and link safety

- Keep tokens out of analytics, logs and third-party scripts.
- Set a referrer policy on pages that receive a token in the URL.
- Prefer a short expiry over a long one; a reset link is a bearer credential.
- Do not put personal data in the token payload.
- Do not reuse a token after a successful action; test the second use.
- Do not send a link to an address the user has not proven control of.

## Test matrix

| Test | Expected |
|---|---|
| Sign up with verification required | Account exists; protected access denied until verified |
| Use a verification link twice | Second use rejected |
| Use an expired verification link | Rejected with a safe message |
| Request reset for an unknown address | Same response shape as a known address |
| Use a reset link twice | Second use rejected |
| Reset with revocation enabled | Other sessions denied on the next request |
| Reset with revocation disabled | Finding recorded; risk owner named |
| Change email | Old address notified; sessions handled per policy |
| Replay a reset after password change | Rejected |

Version note: option names, defaults and token semantics change between releases. Verify the installed version and test single use and expiry rather than assuming them.

## Sources

- Better Auth, *Options reference* — `emailVerification`, `emailAndPassword`, `user.changeEmail`, https://www.better-auth.com/docs/reference/options — accessed 2026-12-08.
- Better Auth, *Email and password* — verification, reset and enumeration protection, https://www.better-auth.com/docs/authentication/email-password — accessed 2026-12-08.
- Better Auth, *Session management* — password-change revocation and secondary-storage behavior, https://www.better-auth.com/docs/concepts/session-management — accessed 2026-12-08.
- Better Auth, *Security reference* — email enumeration protection, https://www.better-auth.com/docs/reference/security — accessed 2026-12-08.
- OWASP, *Forgot Password Cheat Sheet*, living document, https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html — accessed 2026-12-08.
