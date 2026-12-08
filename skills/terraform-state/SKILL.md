---
name: terraform-state
description: "Review Terraform and OpenTofu state as sensitive production data: backend choice, locking, encryption, drift, import, moved and removed blocks, workspaces, state mv/rm and recovery. Use when state is local, shared, locked, drifted, migrating backends, adopting existing resources or recovering from corruption. Read-only; the user runs init, plan, import and state operations."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: terraform
  category: infrastructure-devops
  kind: capability
---

# Terraform and OpenTofu state

## Purpose and activation

Outcome: a state story that names the tool and version, backend, encryption, locking, workspace and account; separates configuration changes from state changes; classifies drift before touching anything; and gives the user a reviewed, backed-up sequence for import, moves, removal or migration. State is treated as sensitive production data, not as a file to hand-edit.

Activate this skill when:

- State is local, unencrypted, unversioned, shared by several environments or reachable by too many people.
- Locking is missing, a lock is stuck, or two writers may target the same state.
- A backend must be added, changed, migrated or removed, including partial configuration.
- Terraform reports drift, a resource exists outside state, or state lists an object that no longer exists.
- Existing resources must be imported, renamed, moved into a module, or handed off unmanaged.
- Workspaces or state-per-environment layout must be chosen.
- State is lost, corrupted, stale or written concurrently, and recovery must be planned.
- OpenTofu state or plan encryption is being introduced, rotated or rolled back.

Read-only boundary: this skill inspects configuration and reviews a plan produced by the user. The user runs `init`, `plan`, `apply`, `import`, `state` and backend changes. This skill never runs them and never prints state or secret values.

## When not to use

- **Reviewing a plan for creates, replacements, destroys and approvals.** Use `terraform-changes`; state review stops at the state model.
- **Designing module variables, outputs, providers or versions.** Use `terraform-modules`.
- **The question is Terraform versus OpenTofu, provider selection or the plan/state model in general.** Use the `terraform` family.
- **General infrastructure change control, identity, network or policy.** Use `devops-infrastructure`; account and topology design belongs to `cloud`.
- **Secret generation, storage, rotation or leak response.** Use `security-secrets`; this skill covers state exposure and access, not the credential lifecycle.
- **Application or database data backup.** State records the resource, not the rows, objects or blocks inside it. Use `database` or `database-migrations` for data.
- **Running the operation.** Never import, move, remove, unlock, pull, push, migrate or apply on the user's behalf.

## Project discovery

Record versions and scope before giving version-specific advice. Terraform 1.17.3 and OpenTofu 1.13.11 are orientation anchors checked 2026-12-08, not assumptions. State encryption, import blocks, `removed` blocks and S3 native locking differ by version and implementation; read the installed release's documentation.

| Area | What to find |
|---|---|
| Tool and version | `terraform version` or `tofu version`; CLI, provider and module versions; lock file present. |
| Backend | `local`, `s3`, `gcs`, `azurerm`, `remote`, `cloud`, `consul`, `kubernetes`, `pg` or another; backend block and partial configuration source. |
| Backend state | Encryption at rest, versioning or backup, retention, access policy, audit logging and who can read or write. |
| Locking | Mechanism, whether enabled, lock timeout, stale-lock history and CI concurrency control. |
| Workspace | Current workspace, workspace count, naming, and whether the same backend holds several environments. |
| Account and region | Target account, subscription or project, region and environment; how the configuration proves it. |
| State contents | Resource count and classes, stateful resources, sensitive attributes, size and age; names and counts only, never values. |
| Configuration | Root modules, module sources, `moved`/`removed` blocks, import blocks, `count`/`for_each`, lifecycle rules. |
| Drift | Last refresh or plan, known console changes, manual fixes and the current exception list. |
| Recovery | Backup location, restore test, versioned object history, state lineage and serial, operator who may restore. |
| Acceptance | The check that closes the task and the owner who accepts residual state risk. |

If state access is unavailable, review the backend contract and mark the state as not inspected. Never infer account, workspace or backend from a resource name.

## Workflow

1. **Freeze the facts.** Record tool and version, provider versions, backend type, workspace, target account, environment and commit. Confirm the working directory is the intended root module.
2. **Bound the question.** Decide whether this is a backend, locking, encryption, drift, import, move, workspace or recovery task. Name the sibling skill that owns plan review or module design.
3. **Protect the current state.** Require a verified backup or a versioned backend before any state-changing step. For local state, copy it outside the repository and record the copy location; for remote state, confirm object versioning or a restore point.
4. **Inspect without exposing.** Ask the user to run `state list` and report addresses and counts. Do not request `state pull`, `state show` or `show -json` output unless a redacted summary is possible; those commands can print sensitive values.
5. **Review the backend contract.** Check encryption, locking, versioning, access scope, audit logging and one-state-per-environment separation. Prefer partial configuration or environment credentials over credentials in the backend block.
6. **Classify drift.** Refresh or plan against the named state and account, then label the difference as normalization, intentional manual change, unmanaged resource, stale binding, wrong target or unauthorized change. Do not reconcile before classification.
7. **Choose the least invasive mechanism.** In order: correct configuration; use `moved` or `removed`; use an `import` block in a reviewed plan; re-create with a migration; only then consider `state mv` or `state rm` with explicit approval and a backup.
8. **Design the sequence and window.** Name who runs each command, the lock holder, the coordination window, the re-plan step and the stop condition. A state move or backend migration is not complete until a post-change plan is reviewed.
9. **Plan recovery.** State what happens if the command fails or targets the wrong address: restore the backup, move back, re-import or re-create. Preserve the failed artifact and record the lineage and serial.
10. **Hand off.** Return the state model, evidence, exact user-run commands, residual risk and what was not inspected. Never present an unrun operation as complete.

## Correctness, security and operations

### Backend and locking decisions

| Situation | Preferred direction | Verify before recommending |
|---|---|---|
| Isolated experiment | Local state is acceptable with disk encryption and manual backup. | That no shared or production resource is involved. |
| Shared cloud state | Object-storage backend with encryption, versioning, narrow access and locking. | Backend locking support, versioning, retention and restore in the installed version. |
| AWS S3 | Prefer `use_lockfile = true` where the installed Terraform supports native S3 locking; Terraform 1.17 documents DynamoDB locking as deprecated. | Installed Terraform version and required `s3:GetObject`, `s3:PutObject`, `s3:DeleteObject` on the lock object. OpenTofu 1.13 supports both mechanisms and does not deprecate DynamoDB. |
| Azure Blob | `azurerm` backend with blob lease locking and versioning or soft delete. | Lease behavior, permissions and recovery settings for the installed version. |
| Google Cloud Storage | `gcs` backend with bucket versioning and CMEK or CSEK where required. | Locking and encryption options in the backend page for the installed version. |
| Managed automation | HCP Terraform or equivalent with managed locking, run history and state versions. | Workspace permissions, run approval and who can read state. |
| Several environments | One state per environment and lifecycle boundary. | That no workspace switch can silently target another environment. |

Locking is not optional for shared state. `-lock=false` is an exception for a named recovery case, not a routine flag. A failed lock means find the holder; `force-unlock` needs the lock ID and is only for the operator's own stale lock.

### Sensitive state and encryption

- State can contain credentials, tokens, personal data, internal endpoints and full resource attributes. Encrypt at rest, restrict readers and enable versioning or backup.
- `sensitive = true` redacts CLI display only. Terraform stores sensitive variable and output values in state and plan files, and `output -json` or `output -raw` can print them in plain text; `show -json` also exposes state values.
- Saved plans can contain the full configuration and planned values in cleartext. Treat them like state. OpenTofu can encrypt plan files when plan encryption is configured.
- Terraform has no built-in state encryption; encryption is a backend property. Verify S3 `encrypt`/`kms_key_id`, GCS CMEK/CSEK, Azure storage encryption or the managed backend's controls.
- OpenTofu supports state and plan encryption through a `terraform { encryption { ... } }` configuration with key providers, methods, `state`, `plan`, `enforced` and `fallback`. Back up the unencrypted state and the keys before enabling it; losing the key makes state unrecoverable.
- `ephemeral` values and write-only arguments can keep some values out of state and plan files in versions that support them, but they do not make existing state safe. Do not treat a redacted plan as proof that state is clean.

### Import, moves and removal

| Intent | Reviewable mechanism | State-changing fallback |
|---|---|---|
| Adopt an existing object | `import` block with `to` and `id`, reviewed in a plan; `-generate-config-out` can draft configuration. | `import ADDRESS ID`, which writes state immediately. Requires a backup and a post-import plan. |
| Rename or move an address | `moved` block, reviewed in a plan. | `state mv SOURCE DESTINATION` with a backup and coordination window. |
| Move a resource into a module | `moved` block from the old to the new address. | `state mv` only when the addresses are equivalent in kind and type. |
| Stop managing but keep the object | `removed` block with `lifecycle { destroy = false }` where supported. | `state rm`, which forgets the object and does not delete it. |
| Delete the object | Remove the configuration and review a destroy plan. | Not a state operation; deletion needs data and recovery approval. |
| Replace a degraded object | Replacement plan reviewed by `terraform-changes`. | Not a state edit. |

Rules: one remote object maps to one address; a second import of the same object is unsafe. Import does not prove configuration matches, so plan immediately afterwards. After any move, re-plan before anyone else plans, or a stale configuration can propose destroying the old address. Never use state surgery to silence drift when configuration or import would do.

### Drift responses

| Observation | Safe response |
|---|---|
| Provider normalization or a new default | Align configuration, pin the provider, or record a justified `ignore_changes`; do not replace. |
| Intentional console change | Codify it, review the delta, and keep the manual value until the code lands. |
| Unauthorized change to identity or network | Treat as a security event, preserve evidence, assess dependents, then reconcile through an approved plan. |
| Object exists but is absent from state | Agree ownership, then import; check for duplicates and cost. |
| State lists an object that no longer exists | Confirm data and dependents, then remove the stale binding or re-create deliberately. |
| Plan targets an unexpected account or region | Stop; correct workspace, provider alias or credentials; never "fix" by applying. |
| Large diff after a provider upgrade | Pin back, read the provider changelog, test in non-production, then re-plan. |

A refresh-only plan updates state and outputs to match remote objects; it does not change infrastructure. Use it for evidence, then decide separately whether to change code or the real object. `-refresh=false` hides external changes and is especially unsafe during provider upgrades.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Local state deleted | No state file, or an old copy on one laptop | Stop writes; find the newest verified backup; restore, then plan. Do not import blindly. |
| Backend object deleted or corrupted | Missing or unreadable remote state | Stop writes; restore a version from versioning or backup; verify with a plan; re-enable versioning and retention. |
| Concurrent writers | Two applies, inconsistent state or lock contention | Stop both; inspect lock history and state; restore if inconsistent; add CI concurrency control. |
| Stale lock | Lock held with no running operation | Confirm no writer, then use `force-unlock` with the lock ID for your own lock only. |
| State moved to the wrong address | Plan shows destroy/create at unexpected addresses | Stop, preserve a backup, move back or restore, then re-plan. |
| Partial apply | Some objects exist, state is out of step | Do not retry blindly; inspect state and real objects, fix the cause, re-plan. The failed run may have created resources. |
| Secret in state | Credential or token visible in state or plan | Restrict access, preserve evidence, rotate the exposed value, then clean copies; never print it. |
| Backend migration failed | State partly copied or prompts unanswered | Stop; keep the source backend intact; restore from backup; retry `init -migrate-state` only with a verified plan and window. |
| Wrong workspace | Plan targets another environment | Stop; select the correct workspace; re-plan; add an account or workspace assertion. |

On suspected exposure, do not repeat the value, do not test it against a live service and do not paste state into a ticket. Restrict access and rotate first.

## Verification and completion criteria

These are commands for the user to run after review; this skill does not execute them. Record the command, environment, workspace and operator. Redact sensitive output.

```bash
terraform version
terraform providers
terraform workspace show
terraform state list
terraform plan -refresh-only
terraform plan -detailed-exitcode
terraform init -migrate-state
tofu version
tofu state list
```

Complete when:

1. Tool, version, provider versions, backend, workspace, account and environment are named.
2. Backend encryption, locking, versioning or backup, access scope and audit logging are documented or listed as unverified.
3. State is separated by environment and lifecycle boundary; workspace use is justified.
4. Drift was classified before any reconciliation, and no stateful resource is destroyed to silence it.
5. Import, move, removal or migration has a backup, a named operator, a coordination window and a post-change plan.
6. State surgery was not the first recommendation, and any `state mv` or `state rm` has explicit approval.
7. No state, plan or secret value was printed, and no init, plan, import, state or backend operation was run by this skill.
8. Recovery, residual risk and what could not be inspected are stated.

## Related first-party skills

- `terraform` — family entry point for Terraform versus OpenTofu, provider and state/plan model.
- `terraform-changes` — plan review, replacement and destroy semantics, approvals and apply ownership.
- `terraform-modules` — variables, outputs, provider constraints and module composition.
- `devops-infrastructure` — vendor-neutral infrastructure change review, identity, network and policy.
- `devops-environments` — environment inventory, parity and account boundaries that state layout must reflect.
- `devops-ci-cd` — pipeline identity, concurrency control and plan/apply separation.
- `security-secrets` — storage, rotation and leak response for credentials found in state.
- `security` and `security-auditing` — exposure review and control evidence.
- `reliability` and `reliability-rollback` — backup, restore and incident execution beyond state.
- `database` and `database-migrations` — the data inside a stateful resource, which state does not back up.
- `cloud` — account, region and service context when state crosses a provider boundary.
- `kubernetes` — cluster-side objects when state manages cluster add-ons rather than cloud resources.
- `linux` — host and filesystem permissions when local state or a self-managed backend is in scope.

Load only the sibling the state task actually crosses. If a named skill is unavailable, apply this skill's method and record the gap.

## External recommendations

None. Backend behavior, locking and encryption differ by tool version, provider and cloud service, and no external skill or state policy can carry the account, backend and recovery context. The first-party fallback is this skill and its references plus the installed tool's official documentation. No third-party modules, backend configurations, state tools or recovery scripts are bundled. Any third-party module or tool that touches state is an unpinned dependency: review its source, pin it, check its license and test it before use.

## Sources

- HashiCorp, Terraform state, backend configuration, S3 backend, state locking, workspaces, sensitive data, import, `moved`, `removed`, `state mv` and `init`, v1.17.x: https://developer.hashicorp.com/terraform/language/state and https://developer.hashicorp.com/terraform/cli/state — accessed 2026-12-08.
- HashiCorp, Terraform `plan` and saved-plan sensitivity, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/plan — accessed 2026-12-08.
- HashiCorp, Terraform `init` backend migration and partial configuration, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/init and https://developer.hashicorp.com/terraform/language/backend — accessed 2026-12-08.
- OpenTofu, state storage and locking, S3 backend and state/plan encryption, v1.13.x: https://opentofu.org/docs/language/state/ and https://opentofu.org/docs/language/settings/backends/s3/ and https://opentofu.org/docs/language/state/encryption/ — accessed 2026-12-08.
- AWS, S3 versioning and access control: https://docs.aws.amazon.com/AmazonS3/latest/userguide/manage-versioning-examples.html and https://docs.aws.amazon.com/AmazonS3/latest/userguide/s3-access-control.html — accessed 2026-12-08.
- NIST, SP 800-57 Part 1 Rev. 5, key management, 2020-05-04: https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final — accessed 2026-12-08.

Version-specific behavior changes. Confirm the installed Terraform or OpenTofu release and the backend provider's documentation before making a claim about a flag, default or state format. These pages were opened for this revision; no state operation was executed.

## Reference map

| File | Load when |
|---|---|
| [Backends and locking](references/backends-and-locking.md) | You are choosing or reviewing a backend, locking, versioning, access or migration. |
| [Sensitive state](references/sensitive-state.md) | You must reason about secrets in state, plan artifacts, encryption or redaction. |
| [Import and moves](references/import-and-moves.md) | You are adopting, renaming, moving, forgetting or removing resources. |
| [Failure modes](references/failure-modes.md) | State is lost, corrupted, locked, drifted, moved or exposed. |
| [Sources](references/sources.md) | You need the dated register and the version boundaries. |
