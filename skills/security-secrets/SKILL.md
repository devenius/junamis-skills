---
name: security-secrets
description: "Engineer the lifecycle of credentials and key material: inventory and classification, generation, scoped storage and injection, rotation with overlap, revocation, and emitter-level redaction across logs, traces, errors, support bundles and CI. Use when moving keys out of committed config, rotating a signing or database credential, stopping a leak, or removing tokens from telemetry."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: security
  category: security-identity
  kind: capability
---

# Secrets management

## Purpose and activation

Own every value whose disclosure grants capability: API keys, client secrets, passwords, database credentials, signing and encryption keys, webhook secrets, session-signing keys, private keys and cloud role credentials. The deliverable is an inventory with owner and blast radius, a storage and injection path backed by workload identity, per-consumer least privilege, a rotation sequence with a verified denial of the old value, redaction at every emitter, and a leak procedure that revokes before it cleans.

Activate this skill when:

- A key, password or token lives in a committed file, an image layer, a client bundle, a build variable or shell history.
- A signing, session, API or database credential needs scheduled or emergency rotation.
- Logs, traces, error trackers, metrics, support bundles or CI output may capture credentials.
- Credentials are shared across services, environments or tenants, or have broader scope than the consumer needs.
- A secret scanner reports a finding, or a value is pasted into a chat, ticket, prompt or commit.
- You need an inventory, ownership model or break-glass procedure for credentials.
- A database role or password must roll over without downtime.

The task belongs here when the question is **how a credential is stored, delivered, scoped, rotated or revoked**. It does not belong here when the question is how a user authenticates or what a role may do.

## When not to use

- **Password hashing, reset tokens, TOTP, passkeys, MFA recovery.** Use `authentication-credentials`; this skill covers the pepper or signing key, not the credential protocol.
- **Session cookie flags, expiry, idle timeout or logout semantics.** Use `authentication-sessions`; this skill rotates the signing key material.
- **OAuth/OIDC flows, PKCE, scopes, audiences or provider client registration.** Use `authentication-oauth-oidc` and `authentication-service-auth`.
- **Authorization policy, roles, tenant membership or row-level rules.** Use `authentication-authorization`.
- **Dependency, lockfile, SBOM, provenance or registry trust.** Use `security-supply-chain`; a scanner action is itself a dependency to review.
- **Auditing existing handling for findings, severity and retest.** Use `security-auditing`; this skill designs and executes the remediation pattern.
- **Active credential abuse, fraud or account takeover response.** `reliability-incident-response` runs the incident; this skill performs revocation and rotation.
- **Legal or certification claims about key custody, FIPS validation or residency.** Compliance and counsel decide; implement the verified requirement.
- **Changing a production credential without explicit, scoped authorization and a rollback path.** Not permitted by this skill alone.

## Project discovery

Do not print values while discovering. Record names, locations, types and consumers.

| Area | Evidence to collect |
|---|---|
| Secret stores | Cloud secret manager, Vault, sealed secrets, SOPS with a managed key, CI secret store, OS keychain, plain files |
| Runtime identity | Workload identity, service account, instance role, pod identity, OIDC federation, static user |
| Consumers | Services, jobs, CLIs, frontends, mobile apps, third parties and humans that read each value |
| Configuration | Env files, config maps, deployment manifests, image build args, framework public-variable prefixes |
| Delivery | Runtime fetch, sidecar, init container, file mount, environment variable, build-time bake |
| Database | Roles, grants, authentication method, connection pool, password source, read/write split |
| Key material | Signing, encryption, session, webhook and TLS keys; algorithm, key ID, lifetime, custody |
| Rotation | Current policy, owner, overlap mechanism, last rotation, proof of revocation, dependent systems |
| Telemetry | Logger, proxy, APM, error tracker, metrics labels, analytics, support bundle, CI log settings |
| History and artifacts | Git history, forks, caches, container layers, build artifacts, source maps, release assets |
| Detection | Pre-commit and CI scanners, provider push protection, runtime anomaly alerts, access audit logs |
| Environments | Development, staging, production and tenant separation; who can read each; break-glass path |

## Workflow

1. **Discover without exposing.** Search source, CI configuration, deployment manifests, image metadata and client bundles for credential patterns and configuration sources. Report locations and types only, never values.
2. **Classify by capability and blast radius.** Distinguish public configuration, sensitive configuration, scoped credential, powerful credential and root or break-glass material. Ask what an attacker gains, from where, for how long.
3. **Inventory.** For each secret record name, purpose, capability, consumers, environment, store, owner, creation date, rotation method, revocation procedure and last verification. Detect orphans and duplicate copies.
4. **Choose storage and injection.** Prefer the platform's managed secret store with workload identity and short-lived credentials. Use file mounts or runtime APIs over baked environment values where the platform supports it. An environment variable is a delivery mechanism, not a storage boundary.
5. **Reduce privilege.** One credential per consumer and environment, narrow scopes and audiences, separate read and write database roles, short TTLs, no shared admin or root keys. Document every exception that cannot be narrowed and its compensating control.
6. **Design rotation with overlap.** Create the new credential, deploy consumers that accept both, switch the primary, verify new use, revoke the old value, confirm denial, then update the inventory. Define the maximum tolerated exposure window and the emergency path.
7. **Redact at every emitter.** Logs, access and proxy logs, traces, error payloads, metrics labels, analytics, queue payloads, dead letters, support bundles and CI output. Redact before the value leaves the process; hiding it in a viewer is not redaction. See [redaction](references/redaction.md).
8. **Add detection.** Pre-commit and CI scanning with masked output, provider push protection where available, and alerts on credential use from an unexpected identity, region or time. A finding is a location and type, never a value.
9. **Handle a live leak.** Stop using the value, revoke first, rotate dependents, check access logs for misuse, preserve non-secret evidence, notify the owner, and only then clean the repository. Do not rewrite history as the first action.
10. **Report.** State the inventory, storage and injection decision, rotation sequence and proof, redaction coverage, checks actually run, residual copies that could not be removed, and the exact production action the owner must perform.

### Classification guide

| Class | Examples | Default handling |
|---|---|---|
| Public configuration | API base URL, feature flag, publishable key | May ship in the client; still reviewed for abuse |
| Sensitive configuration | Internal hostnames, tenant IDs, pricing rules | Server-side, access-controlled, not a credential |
| Scoped credential | Per-service API key, read-only database role, webhook secret | Managed store, narrow scope, rotation, per-consumer |
| Powerful credential | Write database role, cloud admin, payment key, signing key | Managed store, short TTL or split roles, approval to use |
| Root or break-glass | Account root, recovery key, emergency admin | Offline or strongly gated, time-boxed, alerted, reviewed |

## Correctness and security

- **Server-only boundaries.** A value reachable by a browser, mobile binary, source map or public build variable is disclosed. Treat it as compromised, rotate it, and move the call server-side. Framework public prefixes are a disclosure boundary, not a naming convention.
- **Storage.** Use a dedicated secret manager or KMS-backed store. Plain `.env` files on disk, process listings, shell history and crash dumps expose values. Encrypt at rest and restrict read access to the workload identity that needs it.
- **Injection.** Fetch at runtime with a workload identity, or mount a restricted file. Avoid baking into image layers, build args, CI artifacts and client bundles. Cache with a bounded TTL and a documented behavior when the store is unavailable.
- **Least privilege.** Scope by consumer and environment, restrict audience, separate roles, and prefer dynamic or short-lived credentials. A shared long-lived key turns one leak into a platform incident and one rotation into a coordinated outage.
- **Rotation.** For signing keys, publish a key set with a `kid`, sign with the new key, accept old and new during the window, then retire. For databases, use overlapping roles or dual passwords supported by the detected engine. For API keys, create-then-switch-then-revoke. Never revoke before the new path is proven.
- **Redaction.** Use structured allowlists at the emitter. Scrub headers, cookies, query strings, bodies, exception locals and tracing attributes. Test with a canary that is safe to detect; verify downstream stores, not only the console.
- **Key hierarchy.** Use envelope encryption with data keys wrapped by a KMS key, managed rotation where available, and explicit `kid` values. Never invent a cryptographic scheme; use vetted libraries and managed services, and keep nonce discipline in the library's hands.
- **Performance and availability.** Secret fetch adds cold-start latency and a dependency. Document caching, retry, timeout and fail-closed or degraded behavior when the store is unavailable. Do not silently fall back to a hardcoded value.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Secret in client bundle | Key referenced from a shared module or public variable | Treat as disclosed, rotate, move the call server-side, rebuild and purge artifacts |
| Secret in Git history | File deleted but value remains in history, forks or caches | Revoke first, rotate, then plan history and cache cleanup; assume the old value is public |
| Environment variable as storage | `.env` on disk, shell history, process list, crash dump | Move to a manager, use workload identity, rotate exposed values |
| Shared long-lived key | One key for all services and environments | Split by consumer and environment, shorten TTL, rotate with overlap |
| Rotation without overlap | Instant replacement breaks sessions or in-flight requests | Key set with `kid`, dual validation, cache refresh, then retire |
| Redaction only in the viewer | Raw logs, traces or exports still contain the value | Redact at the emitter, purge affected stores, re-test with a canary |
| Scanner leaks the finding | CI prints the matched value | Mask output, restrict findings access, rotate anything printed |
| Over-broad break-glass | Emergency access becomes permanent and unmonitored | Time-box, require justification, alert on use, review afterward |
| Destroyed evidence | Logs deleted during cleanup | Preserve access logs and metadata before rotation cleanup |
| Unsafe test data | Real credentials in fixtures or examples | Replace with obvious placeholders and ephemeral test credentials |
| Unverified rotation | "Rotated" but the old value still works | Test authentication with the old credential and record the denial |

For a live leak: do not repeat the value, do not test it against a live service, and do not paste it into a scanner or ticket. Revocation is the first action; repository cleanup is later.

## Verification and completion criteria

- **Inventory coverage:** every credential in the changed scope has an owner, purpose, scope, store and rotation method; orphans are listed.
- **Effective environment:** read the deployed or staged environment variables and mounted files, not only the repository; assert the expected source and no fallback value.
- **Artifact scan:** scan the built client bundle, image layers and source maps for the credential name and value pattern; assert absence.
- **Redaction canary:** place a synthetic canary in the path that would log the value, exercise success and error paths, and assert it is absent from logs, traces, errors, metrics, analytics and support bundles.
- **Rotation overlap:** during the window, assert both old and new credentials work where intended; after retirement, assert the old one is denied.
- **Database rollover:** assert the new role or password connects, the application pool refreshes, and the old credential is rejected; test a rollback.
- **Scanner quality:** assert findings are masked and value-free, and that a seeded dummy value in the test fixture is detected without printing it.
- **Leak response:** rehearse revoke, dependent rotation, misuse check and evidence preservation on a synthetic credential.

Complete when every in-scope credential has an owner and a scoped store; no value appears in source, client bundles, images, logs or fixtures; consumers use a scoped runtime identity; rotation has overlap and a denial check; redaction is canary-tested; detection covers repository and runtime misuse; a leak starts with revocation; and production changes remain unexecuted unless the user authorized and performed them.

## Related first-party skills

- `security` — parent domain and risk framing; route here for credential lifecycle.
- `security-auditing` — evidence-backed review of existing secret handling, severity and retest.
- `security-privacy` — personal data in telemetry and retention of audit evidence.
- `security-supply-chain` — provenance and dependency trust for scanners and build systems.
- `security-secure-design` — isolation, blast-radius reduction and fail-closed defaults around credential stores.
- `authentication-credentials` — password hashing, reset tokens and MFA secrets; this skill covers key material and storage.
- `authentication-sessions` — session signing keys, rotation and invalidation behavior.
- `authentication-oauth-oidc`, `authentication-service-auth` — client secrets, private keys, API keys, scopes and token lifetimes.
- `backend-configuration` — configuration layering and environment separation.
- `devops-ci-cd`, `devops-deployment`, `devops-environments` — pipeline injection, environment-scoped credentials and rollback.
- `observability`, `observability-logging` — redaction at the emitter and audit-trail design.
- `database-security` — database roles, grants and encryption-at-rest boundaries.
- `reliability-incident-response` — containment when a credential is actively abused.

Load only the consumers and environments in scope; do not turn a single-key fix into a full platform migration.

## External recommendations

None. Secret managers and cloud providers change APIs and defaults frequently, and no external recommendation can carry authorization for credential changes. Use the detected provider's official documentation and the primary sources below. Any third-party scanner action or plugin is an unpinned dependency to review under `security-supply-chain`.

## Sources

- OWASP, *Secrets Management Cheat Sheet*, living page — lifecycle, storage, rotation and detection. https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Logging Cheat Sheet*, living page — values that must never enter logs. https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Application Security Verification Standard 5.0*, 2025-05-30 — secret and configuration requirements. https://owasp.org/www-project-application-security-verification-standard/ — accessed 2026-12-07.
- NIST, *SP 800-57 Part 1 Rev. 5, Recommendation for Key Management*, 2020-05-04 — key lifecycle and cryptoperiods. https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final — accessed 2026-12-07.
- NIST, *SP 800-53 Rev. 5 including Update 1*, 2020-12-10 — IA and SC control families. https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final — accessed 2026-12-07.
- NIST, *SP 800-218, Secure Software Development Framework*, 2022-02-03 — protecting credentials in the development lifecycle. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-07.
- HashiCorp, *Vault documentation*, living — dynamic secrets, leases and rotation. https://developer.hashicorp.com/vault/docs — accessed 2026-12-07.
- AWS, *Secrets Manager documentation*, living — rotation and resource policies. https://docs.aws.amazon.com/secretsmanager/ — accessed 2026-12-07.
- Google Cloud, *Secret Manager documentation*, living — versions, IAM and rotation. https://cloud.google.com/secret-manager/docs — accessed 2026-12-07.
- Microsoft, *Azure Key Vault documentation*, living — keys, secrets, rotation and access model. https://learn.microsoft.com/en-us/azure/key-vault/ — accessed 2026-12-07.
- GitHub, *Secret scanning and push protection documentation*, living — feature availability and alert handling. https://docs.github.com/en/code-security/secret-scanning — accessed 2026-12-07.

Provider features and limits differ by plan and region. Confirm current behavior before making a version-dependent claim.

## Reference map

| File | Load when |
|---|---|
| [Lifecycle](references/lifecycle.md) | You are inventorying, classifying, storing, injecting, rotating or retiring a credential. |
| [Redaction](references/redaction.md) | You must remove credentials from logs, traces, errors, support bundles, analytics or CI. |
| [Rotation](references/rotation.md) | You are designing dual-key, signing-key, session-key or database credential rollover. |
| [Failure modes](references/failure-modes.md) | A leak, shared key, failed rotation or destructive cleanup is in front of you. |
| [Sources](references/sources.md) | You need the dated register or the provider and standard boundaries. |
| [Gitleaks](references/gitleaks.md) | You configure secret scanning, triage a Gitleaks finding, or choose between history and working-tree coverage. |
