# Account linking, MFA and passkeys

## When to load this reference

Load when a provider account can attach to an existing user, when duplicate emails appear, when MFA or passkeys must be required by role, or when factor recovery and unlinking need a policy.

## Identity keys

Better Auth stores each linked method as an account record. The record's `id` identifies the local account row; the pair `providerId` + `accountId` identifies the external identity, where `accountId` is the provider's stable subject. Use that pair for identity resolution. Email is mutable, can be re-assigned by some providers and can collide across providers.

| Field | Authority | Notes |
|---|---|---|
| Local user ID | Application | Stable primary key for local data. |
| `providerId` | Provider configuration | Names the provider, not the person. |
| `accountId` | Provider subject | Stable per provider; the linking key. |
| Email | Provider claim plus local verification | Mutable; never sufficient alone for automatic linking. |
| `emailVerified` | Provider claim | Only meaningful for the provider that asserted it. |
| Name, image | Provider profile | Display data; refresh policy is a product decision. |

## Linking policy

Better Auth enables account linking by default and links an OAuth account when the provider confirms a verified email. Decide explicitly between:

| Policy | Behavior | Choose when |
|---|---|---|
| Implicit linking on verified email | Same-email OAuth sign-in attaches to the existing user. | Low-risk consumer product with trusted providers and verified email. |
| Disable implicit linking | Same-email OAuth sign-in is rejected with `account_not_linked`; the user links from settings. | Accounts hold money, admin power or sensitive data. |
| Trusted providers | Listed providers link even without verified email. | Only for providers that are authoritative for the same identity domain. |
| Different emails allowed | A provider with a different address can be linked. | The product has a deliberate secondary-identity use case. |

Rules:

1. Require an authenticated session before starting a manual link.
2. Show the provider, the provider account email and the local account being linked.
3. Re-authenticate or step up before linking a new factor or provider.
4. Do not link on a provider email that is unverified or absent.
5. Keep at least one usable method. Better Auth blocks unlinking the only account unless `allowUnlinkingAll` is enabled; leave it disabled.
6. `updateUserInfoOnLink` updates display fields but not email or verification; do not assume it rebinds identity.
7. Treat a provider email change as a profile update, not a new identity. Re-check domain or organization policy on the next provider sign-in.

## The takeover test

1. Create a local victim with a verified email and a password.
2. Create an attacker-controlled provider account that asserts the victim's email as unverified.
3. Attempt OAuth sign-in and implicit linking.
4. Expected: no session for the victim; no account attached; an explicit error or a link prompt.
5. Repeat with a verified provider email but without an authenticated link step; expected depends on policy, and the decision must be written down.
6. Repeat after the victim changes email; the old provider subject must still resolve to the same local user if it was linked.

## MFA policy

The two-factor plugin provides mechanics: TOTP, email/SMS OTP, backup codes and trusted devices. It does not define who must use them.

| Decision | Recommendation |
|---|---|
| Who must enroll | Admins, support, finance, break-glass and anyone who can change auth settings. |
| When challenged | At sign-in for the role, and step-up before sensitive actions. |
| Trusted device | Default 30 days in the plugin; shorten for high assurance. |
| Recovery | Backup codes plus a verified support process; never a silent reset. |
| Reset | Re-authenticate, notify the verified address and audit. |
| Lockout | Keep the built-in lockout; tune it so an attacker cannot lock every account cheaply. |

Critical coverage gap: by default the plugin challenges credential sign-in endpoints (`/sign-in/email`, username, phone). Social/OAuth, magic link, email OTP, passkey and anonymous sign-in are not gated by 2FA by default. If the policy says "admins must use a second factor", add a server-side gate after those flows or require enrollment and a step-up before privileged actions. Write the exception down if the product accepts it.

The plugin discards the pending session while a 2FA challenge is in flight. Server hooks that read `newSession` must handle it being null.

## Passkeys

- Set `rpID` to the registrable domain that will own the credential. A passkey registered for `example.com` cannot be used for an unrelated domain.
- `origin` must be an exact list of origins where registration and authentication run, without a trailing slash. Wildcards in `baseURL.allowedHosts` or `trustedOrigins` do not count for passkey origin trust.
- `authenticatorSelection: { userVerification: "required" }` rejects responses without biometric/PIN verification. Use it for high-assurance actions.
- `residentKey` and authenticator attachment are product choices; do not claim a passkey is hardware-bound unless attestation and policy support it.
- Registration normally requires a session. Passkey-first registration (`requireSession: false`) needs a server-verified `resolveUser` context and a deliberate account-creation policy.
- Provide a fallback and a recovery path. A lost synced passkey is not automatically recoverable by support.
- Do not let passkey enrollment bypass an existing MFA requirement. A passkey can be one factor; whether it satisfies a two-factor policy is an explicit decision.

## Recovery and support

| Event | Required evidence | Audit |
|---|---|---|
| MFA reset | Re-authentication or verified support case with identity proof | Actor, target, reason, ticket, result. |
| Backup-code regeneration | Fresh session or password re-entry | Count issued, not the codes. |
| Provider unlink | Fresh session; another method exists | Provider and account ID. |
| Email change | Verification to the new address; optional confirmation to the old | Old and new domain, not full address in logs if avoidable. |
| Trusted-device revoke | Session management UI | Device label, timestamp. |

Never send a factor secret, backup code or recovery link through an unverified channel. Never print a TOTP URI: it contains the shared secret.

## Sources

- Better Auth, *User & Accounts*, https://www.better-auth.com/docs/concepts/users-accounts — linked accounts, `disableImplicitLinking`, `trustedProviders`, `allowDifferentEmails`, unlinking; accessed 2026-12-08.
- Better Auth, *Two-Factor Authentication*, https://www.better-auth.com/docs/plugins/2fa — TOTP/OTP, backup codes, trusted devices, lockout, challenge scope; accessed 2026-12-08.
- Better Auth, *Passkey*, https://www.better-auth.com/docs/plugins/passkey — RP ID, origins, user verification, passkey-first registration; accessed 2026-12-08.
- NIST, *SP 800-63B-4*, 2025 — authenticator assurance and reauthentication; accessed 2026-12-08.
- OWASP, *Multifactor Authentication Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html — accessed 2026-12-08.
