# Sources and version notes

## When to load this reference

Load when confirming an export/import capability, recording provider limits, or deciding whether a migration claim is safe to make.

## Version register

| Component | What to record | Why |
|---|---|---|
| Source provider | Product, tenant/project, region, plan, API version | Export and hash support are plan-dependent. |
| Target provider | Product, tenant/project, region, plan, API version | Import limits and formats differ. |
| Source SDK/CLI | Version | Export commands and fields change. |
| Target SDK/CLI | Version | Import commands and fields change. |
| Database | Engine and version | Direct `auth.users` imports are schema-specific. |
| Runtime | Node/Python/Go and version | Batch tooling and crypto libraries. |
| Contract | Termination date, data-return clause | Determines the rollback and deletion window. |

## Provider pages reviewed

| Provider | Page | Reviewed |
|---|---|---|
| Clerk | https://clerk.com/docs/guides/development/migrating/overview | 2026-12-08 |
| Auth0 | https://auth0.com/docs/manage-users/user-migration/bulk-user-import-schema | 2026-12-08 |
| Auth0 | https://auth0.com/docs/manage-users/user-migration/bulk-user-imports | 2026-12-08 |
| Firebase | https://firebase.google.com/docs/cli/auth | 2026-12-08 |
| Supabase | https://supabase.com/docs/guides/platform/migrating-to-supabase/firebase-auth | 2026-12-08 |
| Supabase | https://supabase.com/docs/guides/auth | 2026-12-08 |

## Verified claims and limits

| Claim | Status | Notes |
|---|---|---|
| Clerk CLI supports Auth0, Auth.js, Better Auth, Firebase, Supabase, WorkOS and Clerk-to-Clerk sources | Verified 2026-12-08 | Check the current list before planning. |
| Clerk keeps Better Auth, Firebase and Supabase hashes; Auth0 hashes require a support request; Auth.js/WorkOS reset | Verified 2026-12-08 | Per the current migration overview. |
| Auth0 bulk import supports bcrypt `password_hash` and `custom_password_hash` algorithms listed in the schema | Verified 2026-12-08 | Limits and job behavior are separate; read the bulk-import page. |
| Auth0 bulk schema supports email, SMS and TOTP MFA factors | Verified 2026-12-08 | TOTP must be unpadded Base32. |
| Firebase `auth:export` exports only scrypt-hashed passwords; other hashes export empty until first sign-in | Verified 2026-12-08 | Rehash-on-login behavior matters. |
| Firebase `auth:import` supports the documented hash algorithms | Verified 2026-12-08 | Supply the matching parameters. |
| Supabase publishes a Firebase migration tool importing into `auth.users` | Verified 2026-12-08 | Verify hash preservation for the exact source format. |

Anything not in this table is unverified. Do not turn a provider's marketing page into a format guarantee.

## Questions to ask before quoting

1. Does the target accept the exact source algorithm and parameters, or only a family name?
2. Is the salt embedded, separate, prefixed or suffixed?
3. What encoding does the target expect (hex, base64, utf8, URL-safe)?
4. Does the target rehash on first login, and what happens if it cannot verify?
5. What are the job size, concurrency, timeout and result-retention limits?
6. Are MFA factors imported or re-enrolled?
7. Can the target preserve the source ID, or is a mapping table required?
8. What is the provider's deletion and export commitment at contract end?

## Standards

| Source | Use | Reviewed |
|---|---|---|
| OpenID Connect Core 1.0 | Issuer, subject and claim semantics | 2026-12-08 |
| RFC 9700, January 2025 | Token and issuer handling during overlap | 2026-12-08 |
| NIST SP 800-63B-4, 2025 | Authenticator and reauthentication | 2026-12-08 |
| OWASP Password Storage Cheat Sheet | Hash handling | 2026-12-08 |
| OWASP Authentication Cheat Sheet | Reset and enumeration | 2026-12-08 |
| GDPR (EU) 2016/679 | Personal-data handling; counsel interprets | 2026-12-08 |

## Review record

```text
Review date:
Source provider/tenant/plan:
Target provider/tenant/plan:
Source/target SDK versions:
Export format and hash parameters:
Import format and limits verified:
MFA factor handling:
ID strategy:
Dry-run commands and results (secrets redacted):
Rollback window and owner:
Data deletion date:
Unverified items:
```

Never record a hash, seed, password, token or full user record in the review note.

## Sources

- Clerk, *Migrate to Clerk*, https://clerk.com/docs/guides/development/migrating/overview — accessed 2026-12-08.
- Auth0, *User Data JSON Schema for Bulk User Imports*, https://auth0.com/docs/manage-users/user-migration/bulk-user-import-schema — accessed 2026-12-08.
- Auth0, *Bulk Import User Data*, https://auth0.com/docs/manage-users/user-migration/bulk-user-imports — accessed 2026-12-08.
- Firebase, *Import and export users with the CLI*, https://firebase.google.com/docs/cli/auth — accessed 2026-12-08.
- Supabase, *Migrate from Firebase Auth to Supabase*, https://supabase.com/docs/guides/platform/migrating-to-supabase/firebase-auth — accessed 2026-12-08.
- OpenID Connect Core 1.0, https://openid.net/specs/openid-connect-core-1_0.html — accessed 2026-12-08.
- RFC 9700, https://www.rfc-editor.org/rfc/rfc9700 — accessed 2026-12-08.
