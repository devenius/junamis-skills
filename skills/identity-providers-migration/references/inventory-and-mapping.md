# Inventory and identity mapping

## When to load this reference

Load when counting the population, writing the source-to-target mapping, deciding whether to preserve IDs, or handling duplicate, unverified, suspended and deleted accounts.

## Inventory sheet

Produce one row per identity class, not one aggregate number.

| Class | Count | Source query or export | Notes |
|---|---|---|---|
| Active with verified email | | | |
| Active with unverified email | | | |
| Active with no email | | | Phone-only or provider-only. |
| Invited / pending | | | Expire or carry forward. |
| Suspended / blocked | | | Preserve state, not just profile. |
| Soft-deleted | | | Do not resurrect inadvertently. |
| Duplicate email | | | List each collision. |
| Password credential | | | Hash algorithm breakdown. |
| Social-only | | | Provider + subject. |
| Enterprise SSO | | | Connection/domain. |
| MFA: TOTP | | | Seed portability question. |
| MFA: WebAuthn/passkey | | | Usually not portable. |
| MFA: SMS/email | | | Re-verification needed. |
| Organization owner/admin | | | Privileged review. |
| Active sessions | | | Usually invalidated. |
| API keys / service accounts | | | Separate inventory. |

Cross-check totals: active + invited + suspended + deleted should equal the export count, allowing for duplicates and records excluded by policy.

## Canonical record

| Field | Required | Rule |
|---|---|---|
| `local_user_id` | Target-generated or preserved | Stable application key. |
| `source_subject` | Yes | Source provider's stable subject. |
| `target_subject` | After import | Target provider's stable subject; may differ. |
| `email` | If present | Normalize consistently; record original. |
| `email_verified` | Yes | Carry only if the source verified it; re-verify if unsure. |
| `display_name` | Optional | Last-write policy. |
| `status` | Yes | active, invited, suspended, deleted. |
| `organization_memberships` | Yes | IDs, roles, invitation state. |
| `mfa_state` | Yes | Factors present, re-enrollment required. |
| `legacy_id` | Optional | Source ID for traceability. |

## ID strategy

| Strategy | Use when | Cost |
|---|---|---|
| Preserve IDs | IDs appear in URLs, foreign keys, audit logs or external contracts. | Target must accept the ID format and uniqueness. |
| Mapping table | IDs cannot be preserved or formats differ. | Every lookup must resolve; joins and exports need the mapping. |
| Rewrite foreign keys | The application can migrate all references atomically. | High risk; requires a full schema and data review. |

Do not let the target generate a new ID and silently break an external reference. Search the codebase and database for the old ID before deciding.

## Duplicate and merge rules

1. Match on source subject first, then on a deterministic mapping key.
2. Email is a comparison signal, never the sole merge key.
3. A verified email collision requires review: the same person, a shared mailbox, an alias or an attacker.
4. Record the evidence, the decision and the actor for every merge.
5. Preserve both audit trails; do not delete the losing record's history.
6. After a merge, invalidate sessions and re-check organization memberships.
7. Never merge an admin account automatically.

## Exceptions

| Exception | Default handling |
|---|---|
| No email | Import with a null email if the target allows; otherwise a support path. |
| Invalid email syntax | Quarantine; do not silently drop. |
| Unverified email | Import as unverified; do not grant email-based access. |
| Suspended user | Import as suspended/blocked; preserve the reason where policy allows. |
| Deleted user | Do not import unless legally required; retain a tombstone. |
| Duplicate subject | Block the batch; investigate. |
| Missing hash | Import profile with a reset/re-enrollment path. |
| Unknown role | Deny by default; map to the least privilege role and review. |

## Mapping verification

- Count source records versus target records per class.
- Compare a deterministic hash of normalized `(subject, email, status)` sets.
- Spot-check at least one record per class and per provider.
- Verify a privileged account's role twice, by export and by target query.
- Confirm every foreign key resolves after the chosen ID strategy.

## Sources

- Clerk, *Migrate to Clerk*, https://clerk.com/docs/guides/development/migrating/overview — identity fields and migration behavior; accessed 2026-12-08.
- Auth0, *Bulk User Import Schema*, https://auth0.com/docs/manage-users/user-migration/bulk-user-import-schema — user fields, metadata and MFA factors; accessed 2026-12-08.
- Firebase, *Import and export users*, https://firebase.google.com/docs/cli/auth — UID, email verification and provider info; accessed 2026-12-08.
- OpenID Connect Core 1.0, https://openid.net/specs/openid-connect-core-1_0.html — `sub` and email claims; accessed 2026-12-08.
