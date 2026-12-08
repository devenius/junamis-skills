# Sources

A dated register for the state capability. Use it to separate what was checked from what must be re-verified against the installed tool, provider and cloud.

## When to load this reference

Load when you need to confirm a source, resolve a version boundary, or explain why a claim is gated on discovery rather than assumed.

## Version boundary

| Component | Orientation anchor | What it means |
|---|---|---|
| Terraform | 1.17.3, checked 2026-12-08 | Orientation only. Confirm `terraform version`; state, import, `removed` and locking behavior vary by release. |
| OpenTofu | 1.13.11, checked 2026-12-08 | Orientation only. Confirm `tofu version`; encryption and backend behavior vary by release. |
| Providers | Versionless in this skill | Read the provider and backend documentation for the detected version. Do not infer state format or ID syntax. |
| Cloud backends | Continuously changing | Verify encryption, versioning, locking and IAM behavior for the detected service and region. |

## Primary sources

| Source | Used for | Opened |
|---|---|---|
| Terraform state overview: https://developer.hashicorp.com/terraform/language/state | Purpose, sensitivity, state as a mapping | 2026-12-08 |
| Terraform backend overview: https://developer.hashicorp.com/terraform/language/backend | Backend block, partial configuration, migration prompts | 2026-12-08 |
| Terraform S3 backend: https://developer.hashicorp.com/terraform/language/backend/s3 | `use_lockfile`, DynamoDB deprecation, encryption, lock-object permissions, workspaces | 2026-12-08 |
| Terraform state locking: https://developer.hashicorp.com/terraform/language/state/locking | Automatic locking, `-lock=false`, force-unlock and lock ID | 2026-12-08 |
| Terraform workspaces: https://developer.hashicorp.com/terraform/language/state/workspaces | Workspace support and the warning against using workspaces for separate credentials | 2026-12-08 |
| Terraform sensitive data: https://developer.hashicorp.com/terraform/language/manage-sensitive-data | Sensitive values in state and plan, ephemeral and write-only values, backend encryption | 2026-12-08 |
| Terraform import command: https://developer.hashicorp.com/terraform/cli/commands/import | CLI import, one-object-one-address warning, provider ID dependency | 2026-12-08 |
| Terraform `moved`: https://developer.hashicorp.com/terraform/language/block/moved | Address change without destroy | 2026-12-08 |
| Terraform `removed`: https://developer.hashicorp.com/terraform/language/block/removed | Forget with or without destroy; `removed` requires 1.7+ | 2026-12-08 |
| Terraform `state mv`: https://developer.hashicorp.com/terraform/cli/commands/state/mv | Same-kind moves, `-dry-run`, coordination warning | 2026-12-08 |
| Terraform `init`: https://developer.hashicorp.com/terraform/cli/commands/init | `-migrate-state`, `-reconfigure`, `-force-copy`, `-backend-config` | 2026-12-08 |
| Terraform `plan`: https://developer.hashicorp.com/terraform/cli/commands/plan | Refresh modes, `-refresh=false`, `-detailed-exitcode`, `-generate-config-out`, saved-plan sensitivity | 2026-12-08 |
| Terraform `show`: https://developer.hashicorp.com/terraform/cli/commands/show | JSON output can expose sensitive state values | 2026-12-08 |
| OpenTofu state storage and locking: https://opentofu.org/docs/language/state/backends/ | Backend responsibility, manual pull/push warning | 2026-12-08 |
| OpenTofu S3 backend: https://opentofu.org/docs/language/settings/backends/s3/ | Native S3 locking and DynamoDB locking both supported, no deprecation | 2026-12-08 |
| OpenTofu state and plan encryption: https://opentofu.org/docs/language/state/encryption/ | Key providers, methods, `state`, `plan`, `enforced`, fallback, migration | 2026-12-08 |
| AWS S3 versioning: https://docs.aws.amazon.com/AmazonS3/latest/userguide/manage-versioning-examples.html | Recovery through object versions | 2026-12-08 |
| AWS S3 access control: https://docs.aws.amazon.com/AmazonS3/latest/userguide/s3-access-control.html | Bucket and object access policy | 2026-12-08 |
| NIST SP 800-57 Part 1 Rev. 5: https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final | Key lifecycle and cryptoperiods | 2026-12-08 |

## Source-selection guidance

1. Prefer the installed release's own documentation over the latest page when a feature is version-gated.
2. Prefer the backend and provider documentation over generic tutorials for lock names, permissions and ID formats.
3. Treat cloud documentation as authoritative for versioning, encryption and IAM, and tool documentation as authoritative for state semantics.
4. Record the access date and the version shown by the page. Do not cite a page as reviewed if it was not opened.
5. When Terraform and OpenTofu differ, state both behaviors and gate the advice on discovery. Do not assume parity.

## What this register does not cover

- Provider-specific resource import IDs and state attributes.
- Cloud account, region or organization policy.
- Database or object-store data backup.
- Secret rotation procedure, which belongs to `security-secrets`.
- Plan approval and apply execution, which belong to `terraform-changes`.

## Sources

This file is the source register. Each row records a page opened on 2026-12-08. Version anchors are orientation only and must be confirmed against the installed tool before use.
