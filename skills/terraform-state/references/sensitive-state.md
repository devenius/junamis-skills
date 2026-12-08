# Sensitive state

State is a database of resource identities and attributes. It can contain credentials, tokens, connection strings, personal data and internal topology. Treat every state file, state version, plan file and JSON rendering as sensitive.

## When to load this reference

Load when state may contain secrets, when choosing or reviewing encryption, when a plan or state artifact is shared, or when responding to a suspected state exposure.

## What is sensitive

| Artifact | Why it is sensitive | Handling |
|---|---|---|
| State file or state version | Full attributes, dependencies and outputs; may include generated passwords and keys. | Encrypt at rest, restrict readers, version and audit. |
| Saved plan | Full configuration, planned values and variables; Terraform documents cleartext storage. | Store as sensitive, limit retention, delete after use. |
| `show -json` output | Machine-readable state or plan, including values redacted in the terminal. | Keep in a controlled pipeline, never in a ticket or chat. |
| `output -json` or `output -raw` | Terraform documents that sensitive values are printed in plain text. | Do not run for review; use key names only. |
| `state pull` output | Complete remote state serialized to stdout. | Avoid; if required, redirect to an access-controlled file and delete it. |
| Logs and CI output | Provider errors can echo request bodies or attributes. | Redact at the emitter; restrict log access. |
| Backend configuration | Can contain credentials or key references. | Prefer environment or workload identity; do not commit secrets. |

## Marking is not encryption

- `sensitive = true` on a variable or output redacts CLI display and propagates sensitivity to expressions that reference it.
- It does not remove the value from state or plan files. Anyone with state access can read it.
- `ephemeral` variables and outputs, the `ephemeral` block and write-only resource arguments can omit values from state and plan files where the installed version and provider support them. They have reference restrictions and do not clean existing state.
- A redacted plan is evidence about display, not about storage. Check the backend, not the terminal.

## Terraform encryption

Terraform relies on the backend for state encryption. There is no built-in Terraform state encryption configuration.

| Backend | Documented control | Verify |
|---|---|---|
| S3 | `encrypt` for server-side encryption; `kms_key_id` for a KMS key | Bucket policy, key policy, `kms:Encrypt`, `kms:Decrypt`, `kms:GenerateDataKey`, and whether the lock object is covered. |
| GCS | Customer-supplied or customer-managed encryption keys | Key access, bucket default encryption and rotation. |
| Azure Blob | Storage service encryption and customer-managed keys | Key vault access, storage firewall and soft delete. |
| HCP Terraform | Encryption at rest, TLS in transit, optional customer-managed keys | Workspace access, key custody and audit. |
| Local | Filesystem or disk encryption | File permissions, backup location and host access. |

Encryption at rest does not protect against a reader with the key. Separate key access from state read access where the platform allows it.

## OpenTofu state and plan encryption

OpenTofu 1.13 documents a `terraform { encryption { ... } }` configuration with:

- `key_provider` blocks such as PBKDF2 or a cloud KMS provider.
- `method` blocks such as AES-GCM.
- `state` and `plan` blocks that select the method.
- `enforced = true` to refuse unencrypted writes when configuration comes from the environment.
- `fallback` blocks for key or method rollover.
- An `unencrypted` method used only for migration to or from encryption.

Operational rules:

1. Back up the unencrypted state and every key before enabling encryption.
2. Exercise the disaster-recovery procedure first; losing the key makes state unrecoverable.
3. Use a separate key per state where the provider supports it.
4. Do not rename key providers or methods after data is encrypted; use a fallback or a fixed metadata alias.
5. Roll out `enforced` only after every writer can decrypt and encrypt.
6. Plan encryption and state encryption are separate settings; do not assume one covers the other.
7. Remove the `unencrypted` fallback only after the migration is verified.

## State exposure response

1. Stop distributing the artifact. Do not paste the value into a ticket, chat, prompt or scanner.
2. Preserve non-secret evidence: artifact name, location, access log, time and identities.
3. Restrict state and plan access; revoke shared links and cached copies.
4. Rotate every credential that could be in the state, starting with the highest capability.
5. Confirm the old credential is denied, then clean copies and outputs.
6. Add a prevention control: narrower access, encryption, plan retention, redaction or a state-free secret pattern.
7. Record what remains exposed and who accepted the risk.

## Design rules

- Prefer secret-manager references over generated secrets stored in state where the provider supports it.
- Do not put long-lived credentials in variables merely because they are marked sensitive.
- Keep state out of repositories, build artifacts, image layers and chat.
- Give humans read access only when their role requires it; prefer pipeline read access.
- Delete saved plans after apply and restrict who can download them.
- Treat state backups and exported JSON with the same controls as the live state.

## Checklist

- State and plan artifacts have an owner, location, retention and access list.
- Encryption at rest is enabled and key access is documented.
- No secret value appears in a report, review, ticket or example.
- Marked-sensitive values are assumed to be in state unless proven otherwise.
- Ephemeral or write-only handling is used only where the version and provider support it.
- Exposure response starts with access restriction and rotation, not deletion.
- Recovery from a lost encryption key was tested or explicitly accepted as a risk.

## Sources

- HashiCorp, Terraform sensitive data, state security and saved-plan sensitivity, v1.17.x: https://developer.hashicorp.com/terraform/language/manage-sensitive-data and https://developer.hashicorp.com/terraform/cli/commands/plan — accessed 2026-12-08.
- HashiCorp, Terraform `show` JSON output warning, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/show — accessed 2026-12-08.
- OpenTofu, state and plan encryption, v1.13.x: https://opentofu.org/docs/language/state/encryption/ — accessed 2026-12-08.
- NIST, SP 800-57 Part 1 Rev. 5, key management, 2020-05-04: https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final — accessed 2026-12-08.
- OWASP, Secrets Management Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — accessed 2026-12-08.
