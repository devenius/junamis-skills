# Data handling for migrations

## When to load this reference

Load when exporting or importing identity data, choosing a staging environment, controlling migration credentials, or deleting exports after cutover.

## Classification

| Data | Sensitivity | Handling |
|---|---|---|
| Email, phone, name | Personal data | Encrypt; minimize; restrict; retention policy. |
| Password hash | Credential | Treat as a secret; encrypted export; no plaintext. |
| TOTP seed | Credential | Encrypted; never log; delete after import or expiry. |
| WebAuthn credential | Credential | Not portable; do not export unless required for audit. |
| Recovery codes | Credential | Do not export; reissue. |
| Session token | Credential | Do not export; invalidate. |
| Organization membership | Personal/contractual | Minimize; retain only what the target needs. |
| Audit events | Evidence | Export per retention/legal hold; redact secrets. |
| API keys / service accounts | Credential | Separate inventory; rotate, do not copy. |

## Export controls

1. Use a dedicated, least-privilege read-only identity for the export.
2. Export only required fields; exclude full provider objects and unused metadata.
3. Write directly to an encrypted, access-controlled location with an audit trail.
4. Record the query, row count, checksum, timestamp and operator.
5. Do not put the export in a repository, chat, ticket, CI artifact or developer laptop.
6. Expire the export credential after the job.
7. Keep a manifest; do not keep a second unmanaged copy.

## Staging

- Use a separate provider tenant/project and database.
- Use synthetic or anonymized data for pipeline development.
- If production-like data is unavoidable, minimize and mask before it leaves the controlled environment; record the legal basis.
- Never point staging at the production tenant or production database.
- Destroy staging data after the rehearsal.

## Import controls

- Validate every field against an allowlist; reject unknown or privileged attributes by default.
- Treat roles, organizations and verification flags as untrusted until mapped and checked.
- Make the import idempotent by stable subject or deterministic mapping key.
- Rate-limit to the provider's documented limits; retry with backoff; record failures.
- Verify counts and checksums after every batch.
- Stop on an unexpected duplicate, missing hash or role mismatch.

## Access and audit

| Control | Requirement |
|---|---|
| Who can read the export | Named migration operators only. |
| Authentication | MFA and short-lived credentials. |
| Network | Private path or approved service; no public bucket. |
| Audit | Every read/write logged with operator and timestamp. |
| Retention | Delete at the documented date, not "later". |
| Incident | If an export leaks, revoke access, rotate credentials, assess exposure, notify. |

## Secure deletion

1. Confirm the rollback window has closed or the owner has authorized deletion.
2. Delete exports, temporary databases, staging copies and local files.
3. Revoke the export credential and any shared links.
4. Empty caches, trash and snapshots that contain the data.
5. Record what was deleted, when and by whom.
6. Keep only the audit evidence required by policy.

Deletion is not a substitute for access control; both are required.

## Privacy and communication

- Tell users what changes, when, and what they must do (reset, re-enroll, re-link).
- Do not send passwords, hashes, seeds or recovery codes.
- Provide a support path for users who lose access.
- Honor deletion and access requests during and after migration.
- Record the legal basis and retention decision with counsel where required.

## Anti-patterns

- Production export on a laptop "for a quick check".
- Full user objects in `user_metadata`, which the user can edit.
- Hash or seed in a log line, error tracker or ticket.
- A public bucket with a "random" name.
- Reusing the source and target secrets.
- Keeping the export "just in case" after the rollback window.
- Importing a role field without an allowlist.

## Sources

- OWASP, *Secrets Management Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *Logging Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — accessed 2026-12-08.
- GDPR (EU) 2016/679, https://eur-lex.europa.eu/eli/reg/2016/679/oj — personal-data handling; interpretation belongs to counsel; accessed 2026-12-08.
- NIST, *SP 800-57 Part 1 Rev. 5*, 2020 — key management; accessed 2026-12-08.
- Clerk, *Migrate to Clerk*, https://clerk.com/docs/guides/development/migrating/overview — migration run storage and cleanup; accessed 2026-12-08.
