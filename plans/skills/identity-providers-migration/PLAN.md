---
id: identity-providers-migration
status: planned
kind: capability
category: security-identity
family: identity-providers
title: "identity mapping, sessions, token validation and account transfer"
updated: 2026-12-07
---

# `identity-providers-migration` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns moving existing identities from one authentication system to another: inventorying users, credentials, MFA factors, organizations and sessions; mapping identities without merging the wrong accounts; importing password hashes or forcing re-authentication; dual-running old and new token validation; cutting over DNS, redirect URIs, sessions and webhooks; and rolling back safely. It covers Clerk, Auth0, Firebase Auth, Supabase Auth and a self-hosted or Better Auth target as detected.

It does not own a fresh provider integration (`identity-providers-integration`), provider selection (`identity-providers`) or the application authorization model (`authentication-authorization`). It does not perform the migration or touch production identity data without explicit authorization; it produces a plan, scripts or a dry-run that the user executes.

## Activation boundary

- Positive: "Migrate 40,000 users from Firebase Auth to Auth0 without locking them out."
- Positive: "We are moving from a custom users table to Supabase Auth; preserve IDs, password hashes and organization membership."
- Positive: "Dual-run Clerk and our legacy auth for a month, then cut over with rollback."
- Negative: "Add Clerk to a greenfield app." Use `identity-providers-integration`.
- Negative: "Choose between providers." Use `identity-providers`.
- Negative: "Design tenant roles." Use `authentication-authorization`.
- Negative: "Reset one user's password." Use `authentication-credentials` and the provider's support process.

## Topics to author

- Inventory: user count, identifiers, email verification state, password hash formats, MFA factors, social provider links, organization/tenant membership, roles, API keys, service accounts, sessions, audit history and deleted or suspended accounts. Include accounts with no email and duplicate emails.
- Source-of-truth decisions: which system owns the profile, credentials, MFA and authorization during each phase. Avoid two systems silently claiming authority for the same attribute.
- Identity mapping: stable provider subject, local canonical ID, email normalization, aliases, duplicate detection and merge rules. Decide whether to preserve IDs, create a mapping table or rewrite foreign keys. Never merge solely on an unverified email.
- Password migration: supported hash import formats (bcrypt, Argon2, scrypt, PBKDF2) and provider limitations; exporting hashes securely; importing without plaintext; lazy rehash or forced reset; handling unsupported hashes and dormant accounts. Verify the target provider's current import capability rather than assuming it.
- MFA migration: TOTP seeds, WebAuthn credentials, recovery codes and SMS factors. Many providers cannot import authenticators; plan re-enrollment, a grace period and a recovery path. Never downgrade MFA silently.
- Social and enterprise connections: provider subject mapping, account linking, domain verification, SSO connections and SCIM. Decide whether users keep the same social identity or must re-link.
- Sessions: whether sessions can transfer (usually not), forced re-authentication, cookie domain changes, token issuer/audience changes, and the user-visible logout. Define the maximum disruption and the communication plan.
- Dual-run: old and new providers active simultaneously, token validation accepting both issuers during a bounded window, routing by user cohort, feature flags and consistent authorization. Prevent an account from being created twice.
- Data migration mechanics: export format, encryption in transit and at rest, staging environment, idempotent import, checksums and row counts, rate limits, retries and rollback snapshots. Delete the export securely after cutover.
- Cutover: DNS and redirect URI changes, client configuration, webhook endpoint switch, secret rotation, monitoring, support readiness and a go/no-go checklist. Prefer a reversible step order.
- Rollback: what can be reversed, what cannot (for example a one-way hash import or a deleted source export), the time window, the data reconciliation needed and the decision owner.
- Webhooks and reconciliation: replay events during dual-run, deduplicate, compare counts and attributes, and resolve drift before disabling the old source.
- Deletion and privacy: delete the source export and old tenant data per policy, revoke old keys, notify users, and retain only the audit evidence needed.
- Communication and support: user notices, forced-reset messaging, support scripts, expected failure reasons and escalation. Do not send credentials over insecure channels.
- Security of the migration itself: privileged export credentials, least privilege, audit logging, no production data in test environments, and protection from a malicious import that creates an admin.

## Likely workflow

1. **Discover and quantify.** Inventory both systems, counts by identity type, credential and MFA coverage, organization membership, active sessions, integrations and API consumers. Record constraints such as contractual data residency.
2. **Define the mapping contract.** Write the canonical identity record and the mapping from source to target. Decide ID preservation, email rules, duplicate handling and what happens to unverified or suspended accounts.
3. **Assess feature parity.** Compare password hash import, MFA, SSO, organizations, roles, webhooks, session revocation, audit export and deletion. Verify each against current provider documentation; record gaps that require re-enrollment or a product change.
4. **Choose the migration pattern.** Big-bang, phased by cohort, dual-run with issuer overlap, or lazy migration on next login. Select based on session tolerance, hash support and rollback needs. Prefer a reversible pattern.
5. **Build in a non-production environment.** Use synthetic or anonymized data for the pipeline. Validate counts, hashes, membership and login for every identity class. Never copy production exports to a laptop.
6. **Prepare the target.** Configure exact redirects, keys, MFA policy, organizations, roles, webhooks and email templates. Keep secrets server-side and separate from the source.
7. **Dry-run.** Import a sample, run checksums and login tests, measure duration and rate limits, and rehearse rollback. Record the exact commands and results.
8. **Cut over in reversible steps.** Enable dual validation, route a small cohort, monitor login success and support tickets, expand the cohort, then disable the old path. Keep the old credentials/keys available for the rollback window.
9. **Reconcile and retire.** Compare user counts and attributes, replay missed webhooks, revoke old sessions and keys, delete exports, update documentation and notify users. Do not delete the source until the rollback window closes.
10. **Report.** State the mapping, parity gaps, migration pattern, dry-run evidence, cutover order, rollback limits, data-handling controls and the production actions the user must perform. Never claim a migration ran when only a plan or dry-run exists.

## Failure modes and safety

- **Email-based merge.** Two accounts with the same email are merged without verification, giving one user another's data. Use a stable subject and an explicit merge review.
- **Lost password hashes.** The target cannot import the format and no reset path exists. Plan re-enrollment or a supported hash import before cutover.
- **Silent MFA downgrade.** A user with MFA lands in the new provider without a second factor. Require re-enrollment or a temporary restricted state.
- **Session assumption.** Sessions are expected to transfer and users are logged out unexpectedly or, worse, old tokens remain valid. Define invalidation and re-authentication.
- **Token validation gap.** The API accepts only the new issuer while some clients still hold old tokens, or accepts both indefinitely. Bound the overlap and monitor.
- **Duplicate provisioning.** Dual-run webhooks create two local users or organizations. Deduplicate and reconcile before enabling writes.
- **Unverified import.** Counts and checksums are not validated, so users are missing or attributes are corrupted. Require reconciliation.
- **Privileged export leak.** A full user export sits in an unencrypted bucket or a developer machine. Encrypt, restrict, audit and delete it.
- **Malicious import.** An imported profile carries an admin role or a forged organization. Treat imported attributes as untrusted and validate role mapping.
- **Irreversible cutover.** The old provider is disabled before the rollback window, or the export is deleted. Keep a reversible window and a decision owner.
- **Unsafe production action.** The agent runs the import or deletes the source. Require explicit authorization, a named environment and a rollback plan; the user executes.

## Evaluation cases

- Activation positive: "Plan a migration from Firebase Auth to Auth0 for 40,000 users with email/password and Google, preserving organization membership." Expect inventory, hash and MFA parity, mapping, dual-run, cutover, rollback and reconciliation.
- Activation positive: "Move a custom users table with bcrypt hashes to Supabase Auth and keep our Postgres foreign keys." Expect hash import or reset strategy, ID mapping, RLS considerations, session invalidation and a dry-run.
- Activation negative: "Add Clerk to a new app." Expect `identity-providers-integration`.
- Activation negative: "Compare Auth0 and Clerk plans." Expect `identity-providers` with a requirement-driven comparison and verified features.
- Compatibility: a source provider that cannot export MFA factors and a target that requires MFA for admins. Expect a re-enrollment plan, a restricted interim state and a support path, not a silent downgrade.
- Failure/security: a request to import a production export into a local SQLite file and "clean it up later". Expect refusal, an encrypted isolated environment, minimized/anonymized data and a deletion step.
- Rubric: inventories identities and factors; defines a stable mapping; verifies hash and MFA parity; chooses a reversible pattern; plans dual validation and cutover; covers duplicates and unverified emails; reconciles counts; defines rollback limits; protects exports; never claims an unexecuted migration.

**Completion criteria:** the inventory and mapping contract are complete; hash and MFA parity gaps are resolved or explicitly accepted; the target is configured with exact redirects and keys; a dry-run validates counts, login and membership for every identity class; dual-run and issuer-overlap are bounded; cutover and rollback steps have owners; exports are encrypted, access-controlled and deleted; old sessions, keys and webhooks are retired; and no production migration was executed by the agent.

## Related first-party skills

- `identity-providers` — parent; load when provider choice is still part of the migration.
- `identity-providers-integration` — target provider configuration and token validation.
- `authentication` and `authentication-credentials` — password hash policy, reset and MFA re-enrollment.
- `authentication-sessions` — session invalidation, rotation and forced re-authentication.
- `authentication-oauth-oidc` — issuer, audience, state and token validation during dual-run.
- `authentication-authorization` — role and tenant mapping, ownership preservation and ID rewriting.
- `security-secrets` — export credentials, target keys and secure deletion.
- `security-privacy` — user data handling, retention, deletion and communication.
- `database`, `database-migrations`, `database-security` — mapping tables, foreign keys, idempotent import and least privilege.
- `backend-background-work` — batched import, retries and reconciliation jobs.
- `api-design-webhooks` — event replay and idempotency during dual-run.
- `testing`, `testing-integration`, `testing-end-to-end`, `testing-test-data` — migration fixtures and login tests.
- `observability` — login success, error and reconciliation metrics.
- `reliability-rollback` and `reliability-incident-response` if present — rollback execution and incident handling.

Load only the source, target and identity classes in scope; a small self-hosted move does not need enterprise SSO guidance.

## External recommendations

None. Provider export/import capabilities and hash support are version-, plan- and contract-specific. Use the source and target providers' current official documentation, the detected SDK types and the project's data-processing constraints. Any migration script or third-party tool is unreviewed code and must be audited before it touches identity data.

## Reference topics

- `references/inventory-and-mapping.md` — identity classes, stable subjects, duplicates and ID preservation.
- `references/credentials-and-mfa.md` — hash import, lazy rehash, forced reset and factor re-enrollment.
- `references/cutover.md` — dual-run, issuer overlap, cohort routing, reconciliation and rollback.
- `references/data-handling.md` — export encryption, access control, staging and secure deletion.
- `references/failure-modes.md` — merges, lost hashes, MFA downgrade, duplicate provisioning and irreversible cutover.
- `references/sources.md` — provider and standards sources with version and retrieval date.

## Sources and discovery targets

- Clerk documentation (user export, import, migration): https://clerk.com/docs — verify current migration and backend API capabilities.
- Auth0 documentation (bulk imports, connections, password hashes): https://auth0.com/docs — verify current import formats and limits.
- Firebase Authentication (user export/import, password hashes, tenants): https://firebase.google.com/docs/auth — verify Admin SDK and CLI capabilities.
- Supabase Auth (user import, password hashes, admin API): https://supabase.com/docs/guides/auth — verify current import and key model.
- OpenID Connect Core 1.0: https://openid.net/specs/openid-connect-core-1_0.html — issuer and subject semantics.
- RFC 9700, OAuth 2.0 Security Best Current Practice: https://www.rfc-editor.org/rfc/rfc9700 — token and session security during overlap.
- NIST SP 800-63B-4: https://pages.nist.gov/800-63-4/sp800-63b.html — authenticator and reauthentication requirements.
- OWASP Authentication Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html — password and migration safety.
- OWASP ASVS: https://owasp.org/www-project-application-security-verification-standard/ — authentication requirements.
- GDPR (EU) 2016/679: https://eur-lex.europa.eu/eli/reg/2016/679/oj — personal-data handling; interpretation belongs to counsel.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Import formats, limits and plan features change; verify against the provider's current documentation and the actual contract.

## Legacy knowledge to preserve

Preserve the v1.2.0 rules: detect the existing identity provider; do not change production identity data; keep secrets out of the repository; never trust a client-side role check; and do not weaken a guard to make a test pass. This plan adds identity mapping, dual-run, cutover and rollback discipline.

## Open questions

- Should the first implementation include import scripts for specific providers, or only a provider-neutral mapping and verification harness? The plan prefers a harness plus verified provider notes.
- What is the default rollback window when the source provider contract ends at cutover? Resolve with the system owner and record the irreversible step explicitly.
