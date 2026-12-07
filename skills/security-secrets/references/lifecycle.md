# Secret lifecycle

## When to load this reference

Load when inventorying credentials, choosing a store and injection path, reducing privilege, or defining generation, retirement and developer workflow. It covers the steady-state lifecycle; use [rotation](rotation.md) for overlap sequences and [redaction](redaction.md) for telemetry.

## Lifecycle stages

| Stage | Question | Evidence |
|---|---|---|
| Classify | What capability does disclosure grant, to whom, for how long? | Capability, blast radius, consumer list, environment |
| Generate | Was the value produced by a CSPRNG or the provider's generator? | Generation method and entropy source |
| Store | Which managed store holds it, who can read it, is it encrypted at rest? | Store, key, access policy |
| Inject | How does the workload obtain it at runtime, under which identity? | Workload identity, mount or API, cache TTL |
| Use | Which code paths consume it, and is the scope minimal? | Grants, scopes, audience, read/write split |
| Rotate | What is the overlap and the proof the old value stopped working? | Sequence, timestamps, denial test |
| Revoke | What happens on compromise, and what depends on it? | Revocation runbook, dependents, session invalidation |
| Retire | How is an unused credential removed without breaking a consumer? | Owner sign-off, scan, store deletion, inventory update |

A credential with no retirement step is permanent by accident.

## Generation

- Use the secret manager's generator or a vetted CSPRNG. Do not derive secrets from predictable values, timestamps, names or passwords.
- Use the length and format the consuming system requires; do not truncate a generated value to fit a column.
- Prefer asymmetric keys or short-lived tokens where the protocol supports them, so the verifier does not hold a shared secret.
- Record the algorithm, key size and key ID with the credential. Never invent a cryptographic construction.
- Generate distinct values per environment and per consumer, even when the scope is identical.
- For test fixtures and examples, use obvious placeholders and ephemeral credentials; never copy production values.

## Storage options

| Store | Good for | Boundary to state |
|---|---|---|
| Cloud secret manager | Application secrets, versions, rotation hooks, IAM-scoped access | Region, plan limits, audit-log availability |
| KMS or HSM-backed key store | Encryption and signing keys, envelope keys | Key usage policy and who can decrypt |
| Vault or equivalent | Dynamic credentials, leases, multiple backends | Availability, unseal procedure, token lifecycle |
| Sealed secrets or SOPS with a managed key | GitOps manifests and encrypted config | The decryption key is the real secret; where does it live? |
| CI secret store | Pipeline-only values, deployment tokens | Fork and pull-request exposure, log masking, environment scoping |
| OS keychain | Developer workstation credentials | Device security, backup and sync behavior |
| Plain file or `.env` | Local development only | Not a storage boundary; must not reach production or a repository |

An environment variable delivered by a manager can be acceptable; an environment variable pasted into a dashboard is not a manager.

## Injection patterns

| Pattern | Use when | Risk |
|---|---|---|
| Runtime fetch with workload identity | Default for services on a cloud or cluster with identity | Cold-start latency and store availability |
| Sidecar or init container | Platform injects and refreshes files | Stale file, permission scope, extra component |
| Restricted file mount | Application expects a file or keystore | World-readable permissions, backup inclusion |
| Environment injection from a manager | Simple runtimes without an SDK | Visible in process environment and crash dumps |
| Build-time bake | Never for secrets | Layer, cache and artifact persistence |
| Client-side delivery | Never for server capabilities | Full disclosure to any user |

Define cache duration, refresh behavior and the failure mode when the store is unreachable. Fail closed for a new connection if the credential is required; do not fall back to a checked-in default.

## Inventory fields

At minimum: name, purpose, capability, consumer, environment, store and path, owner, created date, last rotated, rotation interval, revocation procedure, dependent systems, scope or audience, and verification status. Add a `kid` or version where the system supports multiple active values.

Detect:

- Credentials with no consumer (orphans).
- The same value in more than one store or environment.
- Permanent keys where a dynamic credential exists.
- A consumer using a broader credential than its function requires.
- A rotation date in the past with no recorded completion.
- A secret that appears in more than one repository or team's pipeline.

## Least privilege

- One credential per consumer and environment; no shared production key across services.
- Narrow scopes, audiences and permissions to the operation, not the product.
- Separate read and write database roles; separate migration and runtime roles where possible.
- Use short TTLs and dynamic credentials for databases and cloud APIs.
- Restrict who can read the secret, not only who can use the workload.
- Remove unused permissions on a schedule, not only at creation.
- Document exceptions with an owner, a reason and a review date.

## Key hierarchy

- Encrypt data with data encryption keys; wrap those with a KMS key; keep the wrapped key with the ciphertext and the root key in the KMS.
- Store the key ID with the ciphertext so decryption can select the right key after rotation.
- Let the library manage nonces; never reuse a nonce with the same key.
- Plan re-wrapping and re-encryption separately: rotating the wrapping key does not re-encrypt the data.
- Keep signing keys and encryption keys separate; a key used for two purposes widens the blast radius.

## Developer workflow

- Commit a `.env.example` with placeholders and comments, never real values.
- Give each developer their own credentials with the minimum scope, or use an ephemeral local identity.
- Keep production credentials out of laptops, notebooks and test suites; use a sandbox project for integration work.
- Automate offboarding: revoke personal credentials and rotate shared ones when someone leaves.
- Make break-glass access time-boxed, justified, alerted and reviewed; it is not a shared admin key.
- Provide a documented way to run the app locally without production secrets.

## Sources

- OWASP, *Secrets Management Cheat Sheet*, living page — lifecycle, storage, rotation and detection. https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — accessed 2026-12-07.
- NIST, *SP 800-57 Part 1 Rev. 5*, 2020-05-04 — key lifecycle, cryptoperiods and key separation. https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final — accessed 2026-12-07.
- NIST, *SP 800-53 Rev. 5 including Update 1*, 2020-12-10 — IA and SC controls. https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final — accessed 2026-12-07.
- NIST, *SP 800-218*, 2022-02-03 — protecting credentials in the software lifecycle. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-07.
- HashiCorp, *Vault documentation*, living — dynamic secrets and leases. https://developer.hashicorp.com/vault/docs — accessed 2026-12-07.
- AWS, *Secrets Manager documentation*, living — rotation and resource policies. https://docs.aws.amazon.com/secretsmanager/ — accessed 2026-12-07.
- Google Cloud, *Secret Manager documentation*, living — versions and IAM. https://cloud.google.com/secret-manager/docs — accessed 2026-12-07.
- Microsoft, *Azure Key Vault documentation*, living — keys, secrets and access model. https://learn.microsoft.com/en-us/azure/key-vault/ — accessed 2026-12-07.
