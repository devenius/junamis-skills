# Credentials and MFA migration

## When to load this reference

Load when deciding whether users keep passwords, how hashes are imported, whether a lazy rehash or forced reset is required, or how MFA factors are re-enrolled without a silent downgrade.

## Hash inventory

For each source hash, record:

| Property | Why it matters |
|---|---|
| Algorithm family | bcrypt, scrypt, Argon2, PBKDF2, SHA family, HMAC, LDAP or proprietary. |
| Cost/parameters | Iterations, memory, parallelism, rounds, key length. |
| Salt format | Embedded, separate, prefix/suffix, encoding. |
| Encoding | hex, base64, utf8; padded or unpadded. |
| Truncation | bcrypt's 72-byte input limit matters for long passwords. |
| Count | How many users per format. |

Do not export plaintext. Do not "normalize" a hash by re-hashing it with a different algorithm; that changes verification.

## Target support

| Target | Evidence to verify |
|---|---|
| Auth0 | Bulk import schema: `password_hash` for bcrypt `$2a$`/`$2b$` with 10 rounds; `custom_password_hash` for argon2, bcrypt, hmac, ldap, md4, md5, sha1, sha256, sha512, pbkdf2 and scrypt. Current limits and job behavior in the bulk-import docs. |
| Firebase | `auth:import` supports BCRYPT, SCRYPT, STANDARD_SCRYPT, HMAC_SHA512/256/1/MD5, MD5, SHA512/256/1, PBKDF_SHA1 and PBKDF2_SHA256 with the matching parameters. |
| Supabase | The official Firebase migration tool imports into `auth.users`; verify hash preservation for the source format and test a real login in staging. |
| Clerk | The CLI migration docs state that Better Auth, Firebase and Supabase exports keep hashes; Auth0 hashes require a support request; Auth.js and WorkOS users reset. Verify the current source list. |
| Better Auth | Verify the installed adapter and password verification support; a custom hash verifier may be needed. |

A provider may rehash on first successful login. That is desirable, but it means the first login must reach the source-format verifier. Confirm the path before cutover.

## Strategy selection

| Strategy | User impact | Use when |
|---|---|---|
| Direct import | None if the format is supported. | Target confirms the exact algorithm and parameters. |
| Import + lazy rehash | None; rehash on next login. | Target can verify the old format and write the new one. |
| Lazy verification against source | None during the overlap. | Hashes cannot be exported; source stays reachable. |
| Forced reset | Every user resets. | Hashes are unavailable or unsupported. |
| Restricted interim state | Limited product access until reset. | Privileged accounts need a safe bridge. |

Never choose "store the old hash as a plain field and check it later" without a reviewed verifier and a plan to remove it.

## Forced reset design

- Use a single-use, expiring token; never email a password.
- Rate-limit reset requests and make responses enumeration-resistant.
- Explain the reason and the deadline in the notice.
- Provide a support path for users who lost access to the email.
- Do not allow a reset to bypass MFA for a privileged account; re-enroll the factor first.
- Track completion by cohort; do not disable the old path until the target is ready.

## MFA inventory and portability

| Factor | Portable? | Plan |
|---|---|---|
| TOTP | Sometimes; target must accept the seed in its format. | Verify import; otherwise re-enroll with a QR and a grace period. |
| WebAuthn/passkey | Generally no. | Re-register on the target; keep a fallback. |
| SMS | Usually re-verify the phone. | Send a verification challenge; do not trust the old flag. |
| Email OTP | Re-verify the email. | Send a verification challenge. |
| Recovery codes | Usually not portable. | Issue new codes after enrollment. |

Rules:

1. Do not silently drop a factor. A user who had MFA must either keep an equivalent factor or enter a restricted state until re-enrollment.
2. Prioritize privileged accounts: admin, support, finance, break-glass.
3. Give a bounded grace period with a clear deadline; after it, require enrollment for privileged access.
4. Audit factor reset and re-enrollment; never log the seed or code.
5. Test a user with multiple factors and a user with a lost device.

## Dry-run checks

For each hash/factor class:

1. Import a synthetic user with the same parameters.
2. Attempt login with the correct password; expect success.
3. Attempt login with a wrong password; expect failure.
4. Confirm the stored hash is rehashed or preserved as designed.
5. Confirm the user's MFA challenge appears, or that re-enrollment is required.
6. Confirm a privileged user without a factor is restricted.
7. Record the exact commands and results, with secrets redacted.

## Sources

- Auth0, *User Data JSON Schema for Bulk User Imports*, https://auth0.com/docs/manage-users/user-migration/bulk-user-import-schema — accessed 2026-12-08.
- Firebase, *Import and export users with the CLI*, https://firebase.google.com/docs/cli/auth — accessed 2026-12-08.
- Supabase, *Migrate from Firebase Auth to Supabase*, https://supabase.com/docs/guides/platform/migrating-to-supabase/firebase-auth — accessed 2026-12-08.
- Clerk, *Migrate to Clerk*, https://clerk.com/docs/guides/development/migrating/overview — accessed 2026-12-08.
- OWASP, *Password Storage Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html — accessed 2026-12-08.
- NIST, *SP 800-63B-4*, 2025 — authenticator and reauthentication requirements; accessed 2026-12-08.
