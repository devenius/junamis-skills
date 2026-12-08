# Backends and locking

A backend decides where state lives, who can read it, whether writers serialize and how recovery works. Review the backend as production infrastructure, not as a configuration detail.

## When to load this reference

Load when choosing or changing a backend, reviewing encryption, locking, versioning, access or audit, planning a backend migration, or deciding between workspaces and separate state.

## Backend contract

Every shared backend needs all six properties. If one is missing, record it as a finding rather than assuming a default.

| Property | Requirement | Evidence |
|---|---|---|
| Location | Named bucket, container, database or managed workspace; one state per environment and lifecycle boundary. | Backend block and workspace listing. |
| Encryption | At rest and in transit; customer-managed keys where required. | Backend encryption setting and key policy. |
| Locking | Supported and enabled; one writer at a time. | Backend documentation and a lock test in non-production. |
| Versioning or backup | Previous versions retained long enough to recover; restore tested. | Versioning, snapshot or backup policy. |
| Access | Read and write limited to the pipeline identity and named operators; separate production access. | IAM or role policy, not a resource name. |
| Audit | Reads and writes logged and reviewable. | Access logs or managed run history. |

## Backend types

| Backend | Typical use | Review focus |
|---|---|---|
| `local` | Isolated experiment or bootstrap | Disk encryption, file permissions, manual backup; never shared production. |
| `s3` | AWS and S3-compatible object storage | Versioning, encryption, `use_lockfile`, lock-object permissions, account guardrails. |
| `gcs` | Google Cloud object storage | Versioning, CMEK or CSEK, locking support, bucket IAM. |
| `azurerm` | Azure Blob Storage | Blob lease locking, soft delete or versioning, storage firewall, Entra ID access. |
| `remote` | HCP Terraform or compatible remote runs | Workspace permissions, run approval, state versions, who can read state. |
| `cloud` | HCP Terraform integration | Cannot be combined with a `backend` block; workspace and project scope. |
| `consul` | KV-backed state | ACLs, locking, backup and availability of the Consul cluster. |
| `kubernetes` | State in a Kubernetes Secret | Namespace RBAC, encryption at rest, backups and cluster dependency. |
| `pg` | PostgreSQL-backed state | Database role scope, TLS, backup and lock table behavior. |

Not every backend supports locking, workspaces or encryption. Confirm the installed tool and backend page; do not infer capability from another backend in the same cloud.

## Locking

- Locking happens automatically on operations that can write state, when the backend supports it. A failed acquisition stops the operation.
- Find the holder before acting. A stale lock is different from an active writer.
- `force-unlock LOCK_ID` is only for your own lock after automatic unlock failed. Using it while another writer holds the lock can cause concurrent writes and state loss.
- `-lock=false` is dangerous and is not a workaround for contention. If a backend cannot lock, serialize writes in CI and document the residual risk.
- CI must enforce one apply per state with a concurrency group, not only a lock timeout.

### S3 locking note

Terraform 1.17 documents S3 native locking through `use_lockfile = true` and marks DynamoDB-based locking (`dynamodb_table`) as deprecated but still supported for migration. Native locking needs `s3:GetObject`, `s3:PutObject` and `s3:DeleteObject` on the lock object, conventionally `<key>.tflock`. OpenTofu 1.13 documents both native S3 locking and DynamoDB locking as supported, with no deprecation of either.

Do not switch a shared S3 backend from DynamoDB to lockfile while old and new configurations can still run. A mixed fleet can hold different locks against the same state. Enable both during a baking period where the tool supports it, then remove the old mechanism after every writer is updated.

## Workspaces and state boundaries

| Layout | Use when | Risk |
|---|---|---|
| One state per environment | Default for production and non-production | Separate approvals and wiring; that is intended. |
| Workspaces in one backend | Small, similar environments with identical access | A workspace switch can target the wrong environment; state access is shared. |
| One state per account or subscription | Strong blast-radius and permission boundary | More outputs and references to maintain. |
| One state for everything | Almost never | One plan can destroy unrelated environments; one lock blocks all work. |

Terraform documentation states that workspaces are not appropriate for system decomposition or deployments requiring separate credentials and access controls. Use separate state and separate accounts for that boundary. `${terraform.workspace}` inside names or sizes makes the target less explicit; prefer separate root modules when the environments differ materially.

## Backend migration

1. Back up state by copying it to a controlled location, or confirm a restorable version.
2. Record the current backend, workspace list, state lineage and serial.
3. Add the new backend or partial configuration; keep credentials in environment or workload identity.
4. Run `init` with the migration option only in a coordinated window. `-migrate-state` attempts to copy state; `-reconfigure` disregards existing configuration and does not migrate. `-force-copy` suppresses prompts and implies migration.
5. Verify the new backend contains the expected workspaces and resources.
6. Run a read-only plan against the new backend and compare it with the last plan from the old backend.
7. Keep the old backend and its versions until the new path has been observed.
8. Remove the old configuration only after the rollback window closes.

For OpenTofu, verify the documented init behavior for the installed release; its backend guidance and migration prompts can differ from Terraform's.

## Review checklist

- Backend type, location, workspace and account are named.
- Encryption, key custody and key access are documented.
- Locking is enabled and tested, or the lack of locking has a named compensating control.
- Versioning or backup exists and a restore was tested.
- Read access is restricted; state is not broadly readable by developers or dashboards.
- State is separated by environment and lifecycle boundary.
- Migration has a backup, a window, an operator and a post-migration plan.
- No credential is stored in the backend block or a committed `.tfbackend` file.

## Sources

- HashiCorp, Terraform backend overview, S3 backend, state locking and workspaces, v1.17.x: https://developer.hashicorp.com/terraform/language/backend, https://developer.hashicorp.com/terraform/language/backend/s3, https://developer.hashicorp.com/terraform/language/state/locking and https://developer.hashicorp.com/terraform/language/state/workspaces — accessed 2026-12-08.
- HashiCorp, Terraform `init` backend options, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/init — accessed 2026-12-08.
- OpenTofu, state storage and locking, S3 backend, v1.13.x: https://opentofu.org/docs/language/state/backends/ and https://opentofu.org/docs/language/settings/backends/s3/ — accessed 2026-12-08.
- AWS, S3 versioning and access control: https://docs.aws.amazon.com/AmazonS3/latest/userguide/manage-versioning-examples.html and https://docs.aws.amazon.com/AmazonS3/latest/userguide/s3-access-control.html — accessed 2026-12-08.
