---
name: identity-providers-migration
description: "Plan and verify a move of users, password hashes, MFA factors, organizations and sessions between identity providers: inventory, stable identity mapping, feature parity, dual-run, cutover, rollback and secure data handling. Use when migrating from Firebase, Auth0, Supabase, Clerk, Better Auth or a custom user table without locking users out."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: identity-providers
  category: security-identity
  kind: capability
---

# Identity provider migration

## Purpose and activation

Own the movement of existing identities from one authentication system to another: quantify the inventory, define a stable mapping, compare credential and factor parity, choose a reversible pattern, prepare the target, dry-run the pipeline, cut over in bounded steps, reconcile, and retire the source. The deliverable is a migration plan with counts, mapping rules, parity gaps, a rehearsal record, a cutover and rollback sequence, and an explicit statement of what the agent did not execute.

Activate when:

- users, password hashes, MFA factors, organizations or sessions must move between providers;
- a custom user table is being replaced by a managed provider;
- two providers will run in parallel for a bounded period;
- a provider exit is required by contract, cost, residency or reliability;
- a previous migration left duplicates, lockouts or stale sessions.

This skill produces plans, scripts and dry-run evidence. The user performs production exports, imports, cutover and deletion with explicit authorization.

## When not to use

- **A fresh integration with no existing identities.** Use `identity-providers-integration`.
- **Choosing a provider.** Use `identity-providers`; migration assumes the target is selected.
- **Application role and tenant design.** Use `authentication-authorization`; migration preserves or maps the existing model.
- **Password policy, reset UX or MFA enrollment design.** Use `authentication-credentials`.
- **Session theft, fixation or revocation theory.** Use `authentication-sessions`.
- **Secret storage and rotation mechanics.** Use `security-secrets`.
- **Running a production import, deleting the source or rotating live keys.** The agent must not execute these; the user does.
- **Legal advice on data transfer or hash export.** Counsel decides; the plan records the constraint.

## Project discovery

Inventory both sides before designing the pipeline. Counts are part of the deliverable.

| Area | Source evidence | Target evidence |
|---|---|---|
| Users | Total, active, invited, suspended, deleted, no email, duplicate email | Account model, ID constraints, required fields |
| Credentials | Hash algorithm, cost/params, salt format, unsupported hashes | Supported import formats and limits |
| MFA | TOTP seeds, WebAuthn/passkeys, SMS/email factors, recovery codes | Import support or re-enrollment path |
| Social links | Provider, subject, email, verification | Connection configuration and linking policy |
| Enterprise | SSO connections, domains, SCIM, directory groups | Connection and provisioning support |
| Organizations | Tenants, memberships, roles, invitations | Organization/tenant model and role mapping |
| Sessions | Active sessions, token issuer/audience, cookie domain | New issuer/audience, cookie domain, refresh |
| API consumers | API keys, service accounts, machine tokens | New key model and scopes |
| Audit | Retention, export format, legal hold | New retention and export |
| Constraints | Residency, contract end, deletion deadline | Region, plan, subprocessors |

## Workflow

1. **Quantify.** Produce counts by identity class, credential type, factor type, organization role and active session. Record accounts with no email, duplicate emails, unverified emails and deleted/suspended state. A migration without counts cannot be reconciled.
2. **Define the mapping contract.** Write the canonical record and the source-to-target mapping. Decide ID preservation, email normalization, duplicate handling and what happens to unverified or suspended accounts. Never merge solely on email.
3. **Assess parity.** Compare hash import, MFA, SSO, organizations, roles, webhooks, session revocation, audit export and deletion against current provider documentation. Record each gap and whether it requires re-enrollment, a reset, a product change or explicit acceptance.
4. **Choose the pattern.** Use the table below. Prefer the most reversible pattern that meets the session and hash constraints.
5. **Build in a non-production environment.** Use synthetic or anonymized data. Validate counts, hashes, membership and login for every identity class. Never copy a production export to a laptop or a shared drive.
6. **Prepare the target.** Exact redirects, keys, MFA policy, organizations, roles, webhooks, email templates and rate limits. Keep target secrets separate from the source.
7. **Dry-run.** Import a sample, compare checksums and counts, test a login for each hash/factor class, measure duration and rate limits, and rehearse rollback. Record commands and results.
8. **Cut over in reversible steps.** Enable dual validation, route a small cohort, monitor login success and support tickets, expand, then disable the old path. Keep source credentials available for the rollback window.
9. **Reconcile and retire.** Compare counts and attributes, replay missed events, revoke old sessions and keys, delete exports, update documentation and notify users. Do not delete the source until the window closes.
10. **Report.** State the mapping, parity gaps, pattern, dry-run evidence, cutover order, rollback limits, data-handling controls and the production actions the user must perform. Never claim a migration ran when only a plan or dry run exists.

### Migration patterns

| Pattern | How it works | Choose when | Main risk |
|---|---|---|---|
| Big-bang | Export, import, switch, done. | Small population, short outage acceptable, hashes portable. | No easy rollback after writes. |
| Phased by cohort | Move groups in sequence behind routing. | Large population, support capacity limited. | Two systems and duplicate provisioning. |
| Dual-run with issuer overlap | Accept both issuers for a bounded window. | Sessions or clients cannot switch at once. | Overlap never closed; token confusion. |
| Lazy migration on login | Verify against source, create target user, rehash. | Hashes are portable or a middleware can verify source. | Source must remain available; edge cases. |
| Forced reset | Import profiles, require password reset. | Hashes are unavailable or unsupported. | User friction and support load. |

### Credential parity

- Verify the target's current import formats, limits and whether a hash is rehashed on first login.
- Auth0 bulk import accepts `password_hash` for bcrypt `$2a$`/`$2b$` with 10 salt rounds, or `custom_password_hash` for argon2, bcrypt, hmac, ldap, md4, md5, sha1, sha256, sha512, pbkdf2 and scrypt. Its schema also supports email, SMS and TOTP MFA factors. Verify limits in the current bulk-import docs.
- Firebase `auth:export` exports passwords hashed with scrypt; accounts imported with other algorithms may export empty `passwordHash`/`salt` until first sign-in. `auth:import` supports BCRYPT, SCRYPT, STANDARD_SCRYPT, HMAC variants, MD5, SHA variants, PBKDF_SHA1 and PBKDF2_SHA256 with the matching hash parameters.
- Supabase publishes a Firebase migration tool that imports users into `auth.users`; verify hash preservation for the source format and test a real login in staging before promising no reset.
- Clerk's CLI supports migration from Auth0, Auth.js, Better Auth, Firebase, Supabase, WorkOS and other Clerk instances. Its current docs state that Better Auth, Firebase and Supabase exports keep password hashes, Auth0 releases hashes only through a support request, and Auth.js/WorkOS users reset or use another method. Verify the current supported list and limits.
- A hash that cannot be imported requires a reset, a lazy verification path or a restricted interim state. Do not store plaintext.

### MFA parity

- TOTP seeds, WebAuthn credentials and recovery codes are often not portable. Confirm the target's actual import support; do not assume.
- If a factor cannot move, require re-enrollment before or at first login. Do not silently drop MFA for an account that had it.
- For privileged accounts, use a restricted interim state until re-enrollment completes.
- Passkeys are device-bound or synced credentials; a target cannot generally import them. Plan a fallback and a communication.
- SMS/email factors depend on verified phone/email; re-verify before enabling.

### Sessions and tokens

- Sessions usually do not transfer. Plan forced re-authentication or a bounded dual-validation window.
- Changing issuer, audience or cookie domain invalidates existing tokens or cookies; tell users what to expect.
- Dual validation must accept exactly two issuer/audience pairs, not "any token that verifies".
- Close the overlap on a dated step; an indefinite second issuer is a permanent attack surface.
- Logout must invalidate both systems during overlap.

## Correctness, security and operations

**Correctness.** Counts must reconcile by identity class, not just in total. The import must be idempotent, and every mapping exception must be visible. A user who appears in the target with the wrong organization, role or verification state is a defect even if the login works.

**Security.** Treat exports, hashes, seeds and recovery codes as credentials. Keep them encrypted, access-controlled and out of logs. Validate imported roles and organization membership instead of trusting the file. Rotate the export credential and delete the export when the window closes. Do not let a migration path create an admin or bypass MFA.

**Performance.** Batch to the provider's documented limits, measure throughput, and keep retries bounded. A slow import can hold a privileged connection open for hours; run it from a controlled job, not a request handler. Reconciliation queries must be indexed enough to complete within the maintenance window.

**Operability.** Emit progress, per-batch counts, failures and reconciliation drift. Give support a script for "cannot log in", "lost my factor" and "wrong organization". Keep a dated go/no-go record, a rollback owner and a communication plan. Report unverified provider behavior rather than filling the gap with an assumption.

## Data handling and migration security

- Encrypt exports in transit and at rest; restrict access to the migration identity; audit every read.
- Minimize: export only the fields needed, not the full provider object.
- Keep production exports out of developer machines, chat, tickets and CI logs.
- Use a dedicated staging project/tenant with synthetic or anonymized data for the pipeline.
- Treat imported attributes as untrusted: a role, organization or `email_verified` flag in the file can create an admin. Validate against an allowlist and map roles explicitly.
- Idempotent import keyed by stable subject or a deterministic mapping; re-running must not duplicate.
- Record checksums and counts before and after each batch.
- Delete the export and temporary files after the rollback window; revoke the export credential.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Email-based merge | Two accounts merge and one user sees another's data. | Freeze, separate data, review with evidence; never merge on unverified email. |
| Lost hashes | Target cannot import the format. | Re-enrollment or reset plan; do not ship plaintext. |
| Silent MFA downgrade | A user with MFA lands without a factor. | Re-enroll or restrict; audit privileged accounts first. |
| Session assumption | Users are logged out unexpectedly or old tokens remain valid. | Define invalidation and a bounded overlap. |
| Token validation gap | API accepts only the new issuer while old clients remain. | Dual validation with a dated close and monitoring. |
| Duplicate provisioning | Dual-run webhooks create two users. | Deduplicate, reconcile, disable one writer. |
| Unverified import | Counts or attributes are wrong. | Reconcile and re-import the missing cohort. |
| Privileged export leak | A full export is in an unencrypted bucket. | Revoke access, rotate credentials, assess exposure, delete. |
| Malicious import | An imported profile carries admin or a forged organization. | Validate and map roles; remove the grant; audit. |
| Irreversible cutover | Source disabled before the rollback window. | Keep a reversible window and a decision owner. |
| Production action by the agent | The agent ran an import or deleted data. | Stop, report, restore from the approved backup; require user execution. |

## Verification and completion criteria

- **Inventory:** counts by identity class, credential, factor, organization and session are recorded; duplicates and missing emails are listed.
- **Mapping:** every source identity maps to one target identity or an explicit exception; ID preservation or rewrite is decided.
- **Parity:** hash, MFA, SSO, organization, role, webhook, audit and deletion gaps are resolved or accepted with an owner.
- **Dry run:** a sample import reproduces counts and checksums; a login succeeds for each hash class; membership and roles match; duration and rate limits are measured.
- **Target:** exact redirects and keys; MFA policy; organizations and roles; webhook signature and reconciliation.
- **Cutover:** dual validation is bounded; cohort routing is tested; monitoring and support are ready; a go/no-go owner is named.
- **Rollback:** reversible steps and irreversible steps are listed; the window and decision owner are explicit; a rehearsal was run.
- **Data:** exports are encrypted, access-controlled, minimized and deleted; no production data in test.
- **Reconciliation:** user, membership and deletion drift are compared and repaired before the source is retired.
- **Honesty:** the report distinguishes plan, dry run and executed production action.

Complete when the inventory and mapping are complete, parity gaps are resolved or accepted, the target is configured, a dry run validates counts and logins for every class, dual-run is bounded, cutover and rollback have owners, exports are protected and deleted, old sessions and keys are retired, and no production migration was executed by the agent.

## Related first-party skills

- `identity-providers` — parent; load when provider choice is still open.
- `identity-providers-integration` — target configuration, token validation and webhooks.
- `authentication`, `authentication-credentials` — password policy, reset and MFA re-enrollment.
- `authentication-sessions` — invalidation, rotation and forced re-authentication.
- `authentication-oauth-oidc` — issuer, audience, state and validation during dual-run.
- `authentication-authorization` — role and tenant mapping, ownership and ID rewriting.
- `security-secrets` — export credentials, target keys and secure deletion.
- `security-privacy` — data handling, retention, deletion and user communication.
- `database`, `database-migrations`, `database-security` — mapping tables, foreign keys, idempotent import and least privilege.
- `backend-background-work` — batched import, retries and reconciliation jobs.
- `api-design-webhooks` — event replay and idempotency during dual-run.
- `testing`, `testing-integration`, `testing-end-to-end`, `testing-test-data` — migration fixtures and login tests.
- `observability`, `observability-logging` — login success, errors and reconciliation metrics.
- `reliability-rollback`, `reliability-incident-response` — rollback execution and incident handling.

Load only the source, target and identity classes in scope; a small self-hosted move does not need enterprise SSO guidance.

## External recommendations

None. Provider export/import capabilities and hash support are version-, plan- and contract-specific. Use the source and target providers' current official documentation, the detected SDK types and the project's data-processing constraints. Any migration script or third-party tool is unreviewed code and must be audited before it touches identity data.

## Sources

- Clerk, *Migrate to Clerk*, https://clerk.com/docs/guides/development/migrating/overview — supported sources, hash handling, dry run and undo; accessed 2026-12-08.
- Firebase, *Import and export users with the CLI*, https://firebase.google.com/docs/cli/auth — hash algorithms, scrypt export limitation, file format; accessed 2026-12-08.
- Supabase, *Migrate from Firebase Auth to Supabase*, https://supabase.com/docs/guides/platform/migrating-to-supabase/firebase-auth — migration tool and hash parameters; accessed 2026-12-08.
- Auth0, *User Data JSON Schema for Bulk User Imports*, https://auth0.com/docs/manage-users/user-migration/bulk-user-import-schema — hash formats, MFA factors, metadata; accessed 2026-12-08.
- Auth0, *Documentation*, https://auth0.com/docs — bulk import and export context; accessed 2026-12-08.
- OpenID Connect Core 1.0, https://openid.net/specs/openid-connect-core-1_0.html — issuer and subject semantics; accessed 2026-12-08.
- RFC 9700, *OAuth 2.0 Security Best Current Practice*, January 2025 — accessed 2026-12-08.
- NIST, *SP 800-63B-4*, 2025 — authenticator and reauthentication requirements; accessed 2026-12-08.
- OWASP, *Authentication Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *Secrets Management Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — accessed 2026-12-08.
- GDPR (EU) 2016/679, https://eur-lex.europa.eu/eli/reg/2016/679/oj — personal-data handling; interpretation belongs to counsel; accessed 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| [Inventory and mapping](references/inventory-and-mapping.md) | Counting identities, defining the canonical record, preserving IDs and handling duplicates |
| [Credentials and MFA](references/credentials-and-mfa.md) | Comparing hash formats, planning lazy rehash or reset, and re-enrolling factors |
| [Cutover and rollback](references/cutover-and-rollback.md) | Choosing a pattern, bounding dual-run, sequencing cutover, reconciling and rolling back |
| [Data handling](references/data-handling.md) | Encrypting and minimizing exports, isolating staging, controlling access and deleting data |
| [Sources](references/sources.md) | Confirming provider import limits and recording versions and review evidence |
