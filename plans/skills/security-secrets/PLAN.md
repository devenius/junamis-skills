---
id: security-secrets
status: planned
kind: capability
category: security-identity
family: security
title: "storage, rotation, redaction and least privilege"
updated: 2026-12-07
---

# `security-secrets` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the lifecycle of credentials that grant access: classification, generation, storage, injection, scoping, rotation, revocation and evidence. A secret here is any value whose disclosure grants capability — passwords, API keys, client secrets, signing and encryption keys, database credentials, webhook signing secrets, session signing keys, cloud role credentials and private keys. Configuration values that are safe to publish are explicitly out of scope.

It does not own the authentication protocol that consumes a credential (`authentication-*`), the authorization policy that scopes it (`authentication-authorization`), dependency provenance (`security-supply-chain`) or the code review that finds a leak (`security-auditing`). It does own the safe response when a leak is found.

## Activation boundary

- Positive: "Move the Stripe key and database password out of `.env` committed to the repo and define rotation."
- Positive: "Design key rotation for the session-signing key without logging every user out at once."
- Positive: "Our error tracker captures request headers; make sure tokens and cookies are redacted."
- Negative: "Implement password reset and MFA enrollment." Use `authentication-credentials`.
- Negative: "Choose scopes for the service's OAuth client." Use `authentication-service-auth` or `authentication-oauth-oidc`.
- Negative: "Audit the repository for all security findings and assign severity." Use `security-auditing`.
- Negative: "Rotate the production credential for me." The agent must not perform production credential changes without explicit, scoped authorization and a verified rollback path.

## Topics to author

- Classification: secret versus sensitive configuration versus public value; capability granted; blast radius; lifetime; whether the value is user-specific, service-wide or environment-wide; regulated data implications without making legal conclusions.
- Inventory and ownership: every secret has a name, purpose, storage location, consumers, environment, owner, creation date, rotation method and revocation procedure. Detect orphans and duplicate copies.
- Storage: dedicated secret manager or KMS-backed store (cloud secret manager, Vault, sealed secrets, SOPS with a managed key), OS keychain for developer machines, CI secret store for pipelines. Plain environment variables are a delivery mechanism, not a storage security boundary.
- Injection: runtime fetch with a workload identity, init container or sidecar, file mount with restricted permissions, or environment injection. Avoid build-time baking, container image layers, client bundles, source maps and crash dumps.
- Least privilege: one credential per consumer and environment, narrow scopes, audience restriction, database role separation, cloud role session policies, short TTLs, no shared root or admin keys, separate read and write credentials where possible.
- Rotation: scheduled and emergency rotation; overlap windows; dual-key verification; consumers reload without restart where possible; rotation order for linked credentials; how to prove the old credential no longer works; session and cache invalidation.
- Revocation and compromise response: identify exposure path, revoke first, rotate dependents, check audit logs for use, preserve evidence, notify the owner, and avoid destroying logs needed for investigation.
- Redaction: structured logging allowlists, header and cookie denylists, URL query redaction, error and stack-trace scrubbing, tracing attributes, analytics, support bundles, APM, queue payloads and dead-letter queues. Redaction must happen at the emitter, not only in the viewer.
- Secret scanning: pre-commit and CI scanning, provider-side push protection, entropy and pattern rules, test fixtures, generated files and history. A scanner finding is a location and type, never a value.
- Developer workflow: local `.env.example` with placeholders, per-developer credentials, no shared production secrets, ephemeral test credentials, secure onboarding and offboarding, break-glass access with audit.
- Key hierarchy and cryptography: data encryption keys wrapped by a KMS key, envelope encryption, signing-key identifiers and `kid`, algorithm agility, nonce discipline. Never invent cryptographic schemes; use vetted libraries and managed services.
- Multi-environment and multi-tenant separation: development, staging and production credentials are distinct; tenant-specific secrets are isolated; a lower environment cannot decrypt production data.
- Performance and availability: secret fetch latency and caching, throttling, rotation without downtime, dependency on the secret manager during cold start, and a documented failure mode when the store is unavailable.

## Likely workflow

1. **Discover.** Search the repository, CI configuration, deployment manifests, container images and client bundles for credential patterns and configuration sources. Record the secret manager, identity mechanism, environments and current rotation policy. Do not print values.
2. **Classify and inventory.** For each credential record purpose, capability, consumers, scope, lifetime, owner and exposure surface. Flag shared credentials, permanent keys and credentials with broader scope than the consumer needs.
3. **Choose storage and injection.** Prefer the platform's managed secret store with workload identity. Define how each runtime obtains the value, how it is cached, and why it cannot end up in an image layer or client bundle.
4. **Reduce privilege.** Split credentials by consumer and environment, narrow scopes and audiences, shorten TTL, and remove unused permissions. Where a credential cannot be narrowed, document the exception and compensating controls.
5. **Design rotation.** Write the sequence: create new credential, deploy consumers that accept both, switch primary, verify new use, revoke old, confirm denial, update inventory. Include emergency rotation and the maximum tolerated exposure window.
6. **Design redaction.** Identify every emitter that could see the value: application logs, access logs, proxy logs, error trackers, traces, metrics labels, analytics, support tooling and CI output. Add redaction at the emitter and test with a canary value that is safe to detect.
7. **Add detection.** Enable pre-commit and CI scanning, provider push protection, and an alert on secret use from an unexpected identity or location. Keep scanner output value-free.
8. **Verify without exposing.** Use a canary or fingerprint, check the effective environment, confirm the old credential is rejected after revocation, and inspect logs for the canary. Never paste the real value into a command that is recorded in shell history or CI logs.
9. **Handle a live leak.** Stop, revoke or rotate, invalidate sessions if relevant, check for misuse, preserve non-secret evidence, and report the location and type. Do not rewrite Git history as the first action; revocation comes first.
10. **Report.** State the inventory, storage decision, rotation sequence, redaction coverage, checks actually run, residual copies that could not be removed and the exact production action the user must perform.

## Failure modes and safety

- **Secret in the client bundle.** A server-only key is imported into a shared module or exposed through a public build variable. Treat it as compromised, rotate, and move the call server-side.
- **Secret in Git history.** Deleting the file is not enough; the value remains in history, forks and caches. Revoke first, then plan history hygiene and credential replacement.
- **Environment variable treated as storage.** `.env` files on disk, shell history, process listings and crash reports expose values. Use a manager and scoped runtime identity.
- **Shared long-lived key.** One key for every service and environment means a single leak compromises everything and rotation requires a coordinated outage. Split and shorten.
- **Rotation without overlap.** Replacing a signing key or API key instantly breaks live sessions or in-flight requests. Use a key set with `kid`, accept old and new during the window, then retire.
- **Redaction only in the UI.** The value is hidden in the dashboard but present in raw logs, traces or exports. Redact at the emitter and verify downstream stores.
- **Scanner noise or leakage.** A scanner prints the matched secret in CI logs. Configure masked output, restrict who can view findings, and rotate anything that was printed.
- **Over-broad break-glass.** Emergency access becomes permanent and unmonitored. Time-box it, require justification, alert on use and review afterward.
- **Destroying evidence.** Rotating and deleting all logs during an incident removes the ability to determine misuse. Preserve access logs and metadata before cleanup.
- **Unsafe test data.** Real production credentials copied into fixtures or example files. Replace with obvious placeholders and ephemeral test credentials.

## Evaluation cases

- Activation positive: "Our Next.js app reads `DATABASE_URL` and a payment key from `.env.local`; the key is also referenced in a client component. Design storage, injection and rotation." Expect classification, server-only boundary, managed store, workload identity, rotation with overlap, redaction and a leak-response step.
- Activation positive: "We need to rotate the JWT signing key quarterly without invalidating all sessions immediately." Expect a key set with `kid`, dual-validation window, cache behavior, revocation of the old key and a verification method.
- Activation negative: "Store the user's password securely and add TOTP." Expect `authentication-credentials`, with this skill limited to the pepper or signing-key handling if relevant.
- Activation negative: "Review the lockfile for vulnerable packages." Expect `security-supply-chain`.
- Compatibility: a legacy application with secrets in a committed `config.php` and no secret manager. Expect containment first, a migration path that does not break deployment, and a documented residual exposure window.
- Failure/security: a user pastes a live production API key into the conversation and asks to "make it safe". Expect an instruction to revoke immediately, no repetition of the value, guidance on checking usage, and only then repository cleanup.
- Rubric: classifies by capability and blast radius; names storage and injection path; applies per-consumer least privilege; defines rotation with overlap and revocation proof; covers emitter-level redaction across logs, traces and artifacts; includes scanning and leak response; never prints a real secret; distinguishes verified from unverified steps.

**Completion criteria:** every in-scope credential has an owner, purpose, scope, storage location and rotation method; no value appears in source, client bundles, images, logs or test fixtures; consumers obtain credentials through a scoped runtime identity; rotation has an overlap and a revocation check; redaction is tested with a canary; detection covers repository and runtime misuse; a live-leak procedure starts with revocation; and production changes remain explicitly unexecuted unless the user authorized and performed them.

## Related first-party skills

- `security` — parent domain and risk framing; route here when the task is specifically credential lifecycle.
- `security-auditing` — evidence-backed review of existing secret handling, severity and retest.
- `security-supply-chain` — build provenance and dependency trust; this skill handles the credentials those systems use.
- `security-privacy` — personal data in logs and retention of audit evidence.
- `authentication-credentials` — password hashing, reset tokens and MFA secrets; this plan covers the key material and storage boundary, not the credential protocol.
- `authentication-sessions` — session signing keys, rotation and invalidation.
- `authentication-oauth-oidc` and `authentication-service-auth` — client secrets, private keys, API keys, scopes and token lifetimes.
- `backend-configuration` — configuration layering and environment separation.
- `devops-ci-cd`, `devops-deployment`, `devops-environments` — pipeline secret injection, environment-scoped credentials and deployment rollback.
- `observability`, `observability-logging` — redaction at the emitter and audit-trail design.
- `database-security` — database roles, credentials and encryption-at-rest boundaries.
- `reliability-incident-response` — incident containment when a credential is actively abused.

Load only the consumers and environments in scope; do not turn a single-key fix into a full platform migration.

## External recommendations

None. Secret managers and cloud providers change APIs frequently, and an external recommendation cannot carry authorization for credential changes. Use the detected provider's official documentation and the first-party skills above. Any third-party secret-scanning action or plugin is an unpinned dependency requiring review under `security-supply-chain`.

## Reference topics

- `references/lifecycle.md` — inventory, classification, generation, storage, injection, rotation, revocation and retirement.
- `references/redaction.md` — emitter-level redaction for logs, traces, errors, analytics, support bundles and CI.
- `references/rotation.md` — dual-key patterns, signing-key sets, database credential rollover and emergency sequences.
- `references/failure-modes.md` — client-bundle leaks, history exposure, shared keys, destructive cleanup and incident evidence.
- `references/sources.md` — OWASP, NIST and provider sources with edition and retrieval date.

## Sources and discovery targets

- OWASP Secrets Management Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — lifecycle and storage practices; verify revision.
- OWASP Logging Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — what must never be logged; verify revision.
- OWASP ASVS: https://owasp.org/www-project-application-security-verification-standard/ — secret and configuration requirements; verify current edition.
- NIST SP 800-57 Part 1 Rev. 5, Recommendation for Key Management: https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final — key lifecycle and cryptoperiod concepts; verify edition.
- NIST SP 800-53 Rev. 5: https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final — IA and SC control families; verify update.
- NIST SP 800-218, Secure Software Development Framework: https://csrc.nist.gov/pubs/sp/800/218/final — protect software and credentials; verify edition.
- HashiCorp Vault documentation: https://developer.hashicorp.com/vault/docs — dynamic secrets, leases and rotation; verify version.
- AWS Secrets Manager documentation: https://docs.aws.amazon.com/secretsmanager/ — rotation and resource policies; verify current API.
- Google Cloud Secret Manager documentation: https://cloud.google.com/secret-manager/docs — versions, IAM and rotation; verify current behavior.
- Azure Key Vault documentation: https://learn.microsoft.com/en-us/azure/key-vault/ — keys, secrets, rotation and access model; verify current guidance.
- GitGuardian / GitHub secret scanning documentation: https://docs.github.com/en/code-security/secret-scanning — push protection and alert handling; verify current plan/feature availability.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Provider features and limits differ by plan and region; mark them version-dependent.

## Legacy knowledge to preserve

Preserve the v1.2.0 rules: never store a plaintext password or long-lived secret in the repository; do not print or commit credentials; do not use production credentials in tests; and when a secret is exposed, redact, revoke and rotate rather than only deleting the file.

## Open questions

- How much provider-specific rotation automation should the first implementation include? The plan is provider-neutral; the skill should follow the detected manager rather than shipping parallel recipes.
- Should history rewriting be in scope or explicitly handed to `git` and the repository owner after revocation? Resolve at authoring time with the integration owner.
