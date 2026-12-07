# Credential failure modes and recovery

## When to load this reference

Load when a credential flow is producing a suspicious symptom, when a review found a weakness, or when a leak or lockout must be handled. Use it to diagnose the cause and choose a bounded fix; use [hashing](hashing.md), [reset-and-mfa](reset-and-mfa.md) and [abuse](abuse.md) for the control detail.

## Diagnosis table

| Symptom | Likely cause | Immediate action | Durable fix |
|---|---|---|---|
| Hashes crack quickly in an audit | MD5, SHA-1, single SHA-256 or one global salt | Treat as compromised; freeze the export; plan a reset | Argon2id with per-password salt and versioned format |
| Login gets faster after a "performance fix" | Hash cost lowered | Restore parameters; audit who changed them | Capacity planning and a change record |
| Two users with the same password have identical hashes | Shared salt or static pepper used as salt | Rotate on next login; force reset if exposed | Per-password random salt |
| Reset link works twice | Token not marked used or not bound to state | Revoke outstanding tokens; force reset affected accounts | Transactional single-use consumption |
| Reset link still works after 7 days | TTL not enforced or not stored | Expire all older tokens | Short TTL and expiry check |
| Reset link points at an unexpected host | URL built from request `Host` | Disable the flow; rotate tokens if mailed | Canonical origin from configuration |
| Token appears in analytics or `Referer` | Token in query string and third-party content | Remove token from those pages; purge logs if possible | Fragment-free POST, no-referrer, no third-party content |
| Unknown user logs in faster than a real one | No dummy hash work | Add comparable work | Uniform verification test with timing |
| Attacker can lock any account | Hard lockout on failed attempts | Temporarily disable lockout for targeted accounts | Progressive delay and risk challenges |
| MFA removed by support without evidence | Weak support script | Freeze the capability; review recent resets | Identity evidence, second check, audit, notification |
| TOTP code accepted twice | No replay counter | Reject codes at or below the last counter | Persist counter per factor |
| Passkey works from a sibling domain | RP ID or allowed origins too broad | Narrow the RP ID; re-register credentials | Origin review and deployment test |
| TOTP secrets readable in a dump | Seeds stored plaintext or in a shared column | Rotate seeds; notify users | Field-level encryption and secret-manager keys |
| Legacy users cannot log in after cutover | Old verification removed too early | Re-enable dual verification temporarily | Staged cutover, monitoring, reset path |
| Password change leaves other sessions alive | Invalidation not wired to the change | Revoke sessions for the account | Explicit invalidation matrix and test |
| Audit log contains passwords or codes | Request/response logging captures the body | Purge per policy; rotate exposed values | Field allowlist and redaction at the logger |

## Leaked credential material

If a password, TOTP seed, reset token, recovery code or pepper appears in a chat, ticket, log, fixture or repository:

1. **Stop and contain.** Do not repeat the value. Remove it from the artifact if the platform allows, and restrict access to the location.
2. **Classify.** Password and recovery codes are credentials; a TOTP seed is a factor; a reset token is a time-boxed credential; a pepper compromises every hash it protects.
3. **Rotate.** Force a password reset for the affected account, regenerate recovery codes and TOTP seeds, invalidate outstanding reset tokens, and rotate a leaked pepper or encryption key.
4. **Check exposure.** Search logs, analytics, error trackers and build artifacts for the value and its siblings. Assume anything shipped or indexed is public.
5. **Notify.** Tell the account owner and, where required, the security or privacy owner. Record what was exposed, for how long, and to whom.
6. **Fix the path.** Add redaction at the logger, a fixture policy, or a secret scan so the same path does not recur.
7. **Do not debug with live credentials.** Reproduce with synthetic accounts and synthetic tokens.

A password that was logged is not made safe by deleting the log line. Treat it as compromised.

## Recovery-specific traps

- **Email-only recovery of an MFA-protected account.** If possession of the email inbox removes the second factor, the second factor is decorative. Require the factor, a recovery code or verified support.
- **Reset link as login.** A reset link that signs the user in without setting a new password turns a mail compromise into a session compromise. Keep the two steps distinct.
- **Recovery code reuse.** A code that remains valid after use is a permanent second password. Mark it used atomically.
- **Silent factor downgrade.** A user with MFA who recovers by email now has one factor. Record the change, notify, and require re-enrollment within a window.
- **Support impersonation.** Public data is not identity evidence. Use a recent transaction, a registered device or a document check, and require a second agent for privileged accounts.
- **Unbounded token issuance.** An attacker who can request unlimited reset mails can spam a victim and exhaust provider quota. Cap outstanding tokens and resend rate.

## Migration traps

- Removing legacy verification before the last active user has logged in locks people out silently. Keep dual verification until the legacy volume reaches the agreed floor.
- Rehashing inside a read-only replica or a background job without a write path can appear successful while the old hash remains. Verify the stored value changed.
- Changing Unicode normalization between registration and verification makes valid passwords fail. Pin normalization and test with combining characters.
- Increasing bcrypt cost without checking the input length limit will reject or truncate long passwords. Test a 100-byte password.
- Switching libraries can change the accepted hash prefix (`$2a$` vs `$2b$`). Verify cross-compatibility before deleting the old verifier.

## Blocked or unverified work

Report rather than guess:

- A hash format that cannot be identified from the stored value.
- A provider that does not expose factor status or reset events.
- A support process you cannot inspect.
- A rate limiter whose shared store is unavailable in the test environment.
- A WebAuthn origin you cannot confirm for the deployment.

State the gap, the risk it leaves, and what access or decision would close it. Never present an unrun test as passed.

## Sources

- OWASP, *Password Storage Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Forgot Password Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Credential Stuffing Prevention Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Credential_Stuffing_Prevention_Cheat_Sheet.html — accessed 2026-12-07.
- NIST SP 800-63B-4, July 2025. https://pages.nist.gov/800-63-4/sp800-63b.html — accessed 2026-12-07.
- W3C, *Web Authentication Level 3*, Recommendation 2026-08-25. https://www.w3.org/TR/webauthn-3/ — accessed 2026-12-07.
