# Reset tokens, MFA and step-up

## When to load this reference

Load when designing or reviewing a password reset, email verification, MFA enrollment, recovery-code issuance, lost-device path or step-up authentication. Load it with `authentication-sessions` when the change must revoke sessions.

## Password reset tokens

A reset token is a bearer credential: assume it can appear in mail logs, browser history and forwarded messages. Treat it with the same care as a password.

| Property | Requirement |
|---|---|
| Entropy | At least 128 bits from a CSPRNG; 32 random bytes encoded URL-safe is a practical default |
| Storage | Store only a hash (for example SHA-256 of the token) with account id, purpose and expiry |
| TTL | 15–60 minutes is typical; longer requires a documented reason and extra verification |
| Use | Single use; mark consumed atomically before changing the password |
| Binding | Account id and purpose (`reset`, `verify-email`, `change-email`) are part of the record |
| Supersession | Issuing a new token invalidates every older token for that account and purpose |
| Transport | HTTPS only; no token in a query string that reaches analytics, logs or third-party scripts |
| Origin | Build the link from a configured canonical origin, never from the request `Host` or `X-Forwarded-Host` |
| Redirect | If a post-reset destination exists, accept only a relative path or an allowlisted origin |
| Revocation | On success, revoke active sessions, refresh tokens and trusted devices per policy |
| Notification | Email the account owner on request and on completion, without including the token |

Flow rules:

1. Accept the request without revealing whether the address exists; always show the same confirmation, throttle by account and source, and cap outstanding tokens.
2. Consume the token in a transaction: check hash, purpose, expiry and unused state, then set used and update the password.
3. Do not let a reset link authenticate the user directly; require the new password in the same flow.
4. If MFA is enrolled, decide explicitly whether reset removes it. Default: password reset does not remove MFA; a factor reset needs separate verification.
5. Invalidate the token on password change, email change, suspension and a newer request, and log the event without the token or full address.

## Email verification and address change

- An unverified address cannot be used for login, recovery or implicit account linking.
- Verification tokens follow the same hashed, single-use, short-TTL rules as reset tokens.
- Changing an address requires re-authentication and verification of the new address; notify the old address and allow a short reversal window.
- Resending is throttled and capped; repeated requests must not extend an old token's TTL, and sign-up must not disclose whether an address exists.

## TOTP enrollment and verification

| Step | Control |
|---|---|
| Generate secret | 160-bit random secret, Base32 encoded for the authenticator URI |
| Label | Issuer and account name in the `otpauth://` URI; do not include secrets in the label |
| Delivery | Show once over an authenticated, re-authenticated session; never email or log it |
| Storage | Encrypt at rest with a key from the secret manager; store factor id, created time and last counter |
| Confirm | Require a valid code before marking the factor active |
| Verify | Accept the current time step plus a small skew (commonly ±1 step of 30 s) |
| Replay | Persist the last accepted counter and reject a code at or below it |
| Recovery | Issue recovery codes at the same time; do not make TOTP the only backup |
| Reset | Require re-authentication and identity evidence; notify and audit |

Enrollment must be gated by a recent primary authentication. Replacing an existing factor is a sensitive operation: require the current factor or a recovery code, not only a session cookie.

## WebAuthn and passkeys

WebAuthn binds a credential to a relying party (RP) and origin. Verify the ceremony server-side; a successful browser prompt is not proof.

| Check | Detail |
|---|---|
| Challenge | Server-generated, single-use, bound to the session and ceremony, and expired |
| Origin | Exact match against the allowed production origin; no wildcard subdomains |
| RP ID hash | Matches the configured RP ID in authenticator data |
| Type and flags | `webauthn.create` or `webauthn.get`; user presence set; user verification per policy |
| Signature | Verify with the stored public key over authenticator data and client data hash |
| Credential ID | Look up the stored credential; do not trust an unknown id |
| Sign counter | If the authenticator reports a counter, treat a non-increasing value as suspicious; decide per authenticator type |
| Backup flags | Record `BE`/`BS`; a synced passkey is not a hardware-bound authenticator |
| Attestation | Usually `none`; validate it only with a stated assurance policy and trust store |

Operational rules:

- Set the RP ID to the registrable production domain and list only the origins actually served.
- Store credential id, public key, transports, AAGUID, counter and created/last-used timestamps.
- Offer passkeys where the product can accept synced credentials; state the assurance difference for high-risk roles.
- Provide a lost-device path that does not fall back to email-only; use another factor, recovery codes or verified support.

## Recovery codes

- Generate at least 8–10 codes, each with 128 bits of entropy, displayed once.
- Store only a hash; compare in constant time and mark a code used atomically. One code authenticates one recovery event.
- Regenerating codes invalidates the previous set.
- A recovery code satisfies the second factor only after the primary factor or an equivalent verified step, and never bypasses a required identity check.

## Step-up authentication

| Operation | Suggested requirement | Freshness |
|---|---|---|
| Change email or password | Current password or a fresh factor | Within the session, re-prompt |
| Add or replace MFA | Current factor and recent primary auth | 5–15 minutes |
| Reset MFA / lost device | Recovery code plus support verification | Per event |
| Payout or bank detail change | Phishing-resistant factor where available | 5 minutes |
| Admin grant or role escalation | MFA plus authorization policy | 5–15 minutes |

Enforce step-up server-side at the operation, record the authentication time in the session, and reject stale freshness. Hiding controls is not enforcement.

## Invalidation matrix

Define the outcome before writing code. A common default:

| Event | Other sessions | Refresh tokens | API keys | Trusted devices | Recovery codes |
|---|---|---|---|---|---|
| Password change | Revoke | Revoke | Keep or revoke by policy | Revoke | Keep |
| Password reset | Revoke | Revoke | Revoke for user-owned keys | Revoke | Keep |
| MFA added | Keep current, revoke others | Rotate | Keep | Keep | Issue new set |
| MFA reset | Revoke | Revoke | Revoke | Revoke | Regenerate |
| Email change | Revoke others | Revoke | Keep | Keep | Keep |
| Account recovery | Revoke | Revoke | Revoke | Revoke | Regenerate |

Notify the account owner after each event, including the factor or address affected and a support path. Notification must not contain a token or full secret.

## Review checklist

- [ ] Reset and verification tokens are random, hashed, single-use, short-lived and purpose-bound.
- [ ] Tokens never appear in logs, analytics, `Referer` or third-party scripts.
- [ ] The link origin is configured, not derived from the request.
- [ ] Reset completion revokes the documented sessions and tokens.
- [ ] TOTP secrets are encrypted, confirmed before activation and replay-protected.
- [ ] WebAuthn challenges, origin, RP ID, flags and signature are verified server-side.
- [ ] Synced and hardware-bound credentials are distinguished in policy.
- [ ] Recovery codes are hashed, single-use and regenerated on reset.
- [ ] Step-up is enforced at the operation with a freshness window.
- [ ] The invalidation matrix and notifications are documented and tested.

## Sources

- OWASP, *Forgot Password Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Multifactor Authentication Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Authentication Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html — accessed 2026-12-07.
- NIST SP 800-63B-4, July 2025, §3.1.2–3.1.5 and §4.2 (recovery). https://pages.nist.gov/800-63-4/sp800-63b.html — accessed 2026-12-07.
- RFC 6238, *TOTP*, May 2011. https://www.rfc-editor.org/rfc/rfc6238 — accessed 2026-12-07.
- W3C, *Web Authentication Level 3*, Recommendation 2026-08-25, §7.1–7.2. https://www.w3.org/TR/webauthn-3/ — accessed 2026-12-07.
