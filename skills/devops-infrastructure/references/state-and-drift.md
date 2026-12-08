# State and drift

State is the binding between configuration and real objects. Treat it as sensitive production data and as the source of truth for what the tool believes it manages — not as a file to hand-edit.

## When to load this reference

Load for backend design, encryption, locking, workspace or stack layout, import, state moves, drift investigation, state recovery or a partial apply.

## State purpose and sensitivity

- State records resource identities, attributes, dependencies and outputs. It is required to plan and apply.
- State can contain credentials, personal data, internal endpoints and full resource attributes. Encrypt it at rest, restrict readers, and never paste it into a ticket, chat or model prompt.
- Sensitive variable and output markings redact CLI display; they do not encrypt state. Terraform documentation states that sensitive values are stored in state and plan files, and that `terraform output` with `-json` or `-raw` can print them in plain text.
- Saved plan files can contain the full configuration and planned values in cleartext. Store and delete them like state.
- State is not a backup of the data inside a database, bucket or volume. It records the resource, not its contents.

## Backend selection

| Backend type | Locking | Encryption | Versioning/backup | Review notes |
|---|---|---|---|---|
| Local file | Filesystem-dependent | Filesystem or disk encryption | Manual copies | Acceptable only for isolated experiments; not for shared or production use. |
| Object storage (S3, GCS, Azure Blob and equivalents) | Depends on backend support and configuration | Server-side encryption plus access policy | Enable object versioning and retention | Verify locking support, state access policy, versioning and recovery in the installed tool. |
| Managed automation backend (HCP Terraform or equivalent) | Managed | Managed | Run history and state versions | Verify workspace permissions, run approval and who can access state. |
| Consul or another KV store | Backend-dependent | Backend-dependent | Backend-dependent | Confirm locking, access control and backup; do not assume object-store features. |

Requirements for any shared backend:

1. Encryption at rest and in transit.
2. Access limited to the pipeline identity and named operators; no broad human read access.
3. Versioning or backups with a tested restore.
4. Locking enabled; `-lock=false` is an exception, not a default.
5. One state per environment and lifecycle boundary, with the account or subscription named in the configuration.
6. State access logged and reviewed.

## Locking

- Locking happens automatically on operations that can write state, when the backend supports it. Not all backends support locking.
- A failed lock acquisition stops the operation. Find the holder; do not disable locking to get past it.
- `force-unlock` requires the lock ID and is intended for your own stale lock after automatic unlock failed. Using it while another writer holds the lock can corrupt state.
- Concurrent applies against the same state are a state-loss incident waiting to happen. Use CI concurrency controls and separate state by environment.

## Workspace and stack separation

| Layout | Use when | Risk |
|---|---|---|
| One state per environment | Default for production and non-production | Cross-environment changes need separate approvals; that is the point. |
| Workspaces in one backend | Small, similar environments with identical permissions | A workspace switch can target the wrong environment; state access is shared. |
| One state per account or subscription | Strong blast-radius and permission boundary | More wiring and outputs to share; keep references explicit. |
| One state for everything | Almost never | One plan can destroy unrelated environments; a lock blocks all work. |

Separate state by lifecycle and ownership, not by resource type alone. A network shared by many services may need its own state and a published output contract.

## Import

Import binds an existing remote object to a resource address. It mutates state; the user runs it after review.

| Situation | Preferred approach | Check |
|---|---|---|
| Resource exists and should be managed | `import` block, reviewed in a plan, or the documented `import` command | Configuration matches the real object; no duplicate address; no unintended replacement after import |
| Resource exists but configuration is unknown | Generate or write configuration, then plan | Generated configuration is reviewed, not applied blindly |
| Resource is managed by another state | Do not import into two states | Agree ownership and move or reference it through a data source |
| Resource is a duplicate or obsolete | Decide explicitly: forget, delete or keep unmanaged | Deletion needs data and recovery evidence |

Rules:

- One remote object must map to one resource address. Importing the same object twice causes undefined behavior.
- Import does not prove the configuration matches. Plan after import and review every proposed change.
- CLI import changes state immediately; the plan/import-block workflow is reviewable before apply.
- Never import into production state without a state backup and a named operator.

## State moves and removal

| Intent | Mechanism | Why |
|---|---|---|
| Rename or move a resource in configuration | `moved` block, planned and reviewed | Renames the binding without destroying the object |
| Move between modules or addresses interactively | `state mv`, with a backup and a coordination window | Retains the object under a new address; requires the same object kind and resource type |
| Stop managing but keep the object | `removed` block with `destroy` set to false inside its `lifecycle` block, or the documented state-removal command | Forgets the object without deleting it |
| Remove and destroy | Normal configuration removal with an approved destroy plan | Deletion is explicit and reviewed |
| Replace a degraded object | Replacement plan or the documented replace operation | Forces replacement; treat stateful resources as a migration |

After a state move, re-plan immediately. If someone plans against the old configuration in the gap, they can propose destroying the old address and creating a new object.

## Drift

Drift is a difference between the real object and the configuration or state. Confirm the difference before choosing a response.

| Observation | Likely cause | Safe response |
|---|---|---|
| Attribute differs but provider default explains it | Provider normalization or a new provider version | Align configuration, pin the provider, or document `ignore_changes` with justification. Do not replace. |
| A desired console change is missing from code | Manual change or emergency fix | Codify it, plan the delta, and keep the manual change until the code is applied. |
| An undesired console change | Unauthorized or accidental change | Assess dependents, revert or reconcile through an approved plan; treat suspicious identity or network changes as a security event. |
| Resource exists but is absent from state | Created outside the tool | Import after ownership is agreed; check for duplicates and cost. |
| State lists a resource that no longer exists | Manual deletion or a failed apply | Remove the stale binding or recreate after confirming data and dependents; do not leave it to surprise the next plan. |
| Plan targets an unexpected account or region | Wrong workspace, provider alias or credentials | Stop; correct the target and re-plan. Never "fix" by applying. |
| Tags, labels or descriptions only | Normalization or manual metadata change | Reconcile through configuration if ownership is clear; do not destroy for metadata. |
| Large unexplained diff after a provider upgrade | Provider schema or default change | Pin back, read the provider changelog, test the upgrade in non-production, then re-plan. |

Drift workflow:

1. Run a read-only refresh or plan against the named state and account.
2. Capture the before value, the after value and the resource address.
3. Classify: normalization, intentional manual change, unmanaged resource, stale binding, wrong target or unauthorized change.
4. Decide: codify, import, move, remove, reconcile or record an exception.
5. Re-plan and confirm the diff is only the intended reconciliation.
6. Record the owner and the exception expiry if the difference remains.

A refresh-only plan updates state and outputs to match remote objects; it does not change infrastructure. Use it to gather evidence, then decide separately whether to change code or the real object.

## Recovery

| Incident | Immediate action | Recovery |
|---|---|---|
| Local state deleted | Stop all writes; look for backups, editor history or another operator's copy | Restore the newest verified state, then plan; do not import blindly. |
| Backend object deleted or corrupted | Stop writes; check versioning, snapshots and backend logs | Restore a version, verify with a plan, and re-enable versioning and retention. |
| Concurrent writers | Stop; identify both operations and the lock history | Restore from backup if state is inconsistent; add CI concurrency control. |
| Stale lock | Confirm no operation is running | Use the documented force-unlock with the lock ID only for your own stale lock. |
| Partial apply | Do not retry immediately | Inspect state and real objects, fix the cause, re-plan; the failed run may have created resources. |
| State moved to the wrong address | Stop and preserve a backup | Move it back with the reviewed mechanism, or restore the backup, then re-plan. |
| Suspected secret in state | Restrict access and preserve evidence | Rotate the exposed credential, then clean copies and outputs; do not print the value. |

## Checklist

- Backend, encryption, locking, versioning and access are named.
- State is separated by environment and account.
- Import, move and removal have a backup and a named operator.
- Drift was classified before any reconciliation.
- No stateful resource is destroyed to silence drift.
- The next plan after any state operation was reviewed.
- State and plan artifacts were not shared or pasted.

## Sources

- HashiCorp, Terraform state, remote state, locking, sensitive data, import, `state mv`, `moved` and `removed` documentation, v1.17.x (latest at access): https://developer.hashicorp.com/terraform/language/state and https://developer.hashicorp.com/terraform/cli/state — accessed 2026-12-08.
- HashiCorp, Terraform `plan` and saved-plan sensitivity, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/plan — accessed 2026-12-08.
- OpenTofu, state and `tofu plan` documentation, v1.13.x (latest at access): https://opentofu.org/docs/language/state/ — accessed 2026-12-08.
- Pulumi, state and backends: https://www.pulumi.com/docs/iac/concepts/state-and-backends/ — accessed 2026-12-08.
- AWS, CloudFormation drift detection: https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/detect-drift-stack.html — accessed 2026-12-08.
