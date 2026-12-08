# Sources

A dated register for the change-review capability. Version anchors are orientation; the installed tool, provider and policy engine decide the behavior.

## When to load this reference

Load when you need to confirm a source, resolve a version boundary, or explain why a plan claim is gated on discovery.

## Version boundary

| Component | Orientation anchor | What it means |
|---|---|---|
| Terraform | 1.17.3, checked 2026-12-08 | Orientation only. Plan symbols, flags, saved-plan handling and action behavior vary by release. |
| OpenTofu | 1.13.11, checked 2026-12-08 | Orientation only. Flags such as `-exclude`, `-target-file`, `-exclude-file`, `-json-into` and `-show-sensitive` are release-specific. |
| Providers | Versionless here | Read the provider changelog for replacement causes and schema changes. |
| Policy engine | Versionless here | Record the engine and rule version used for the gate. |

## Primary sources

| Source | Used for | Opened |
|---|---|---|
| Terraform `plan`: https://developer.hashicorp.com/terraform/cli/commands/plan | Planning modes, `-out`, `-detailed-exitcode`, `-replace`, `-target`, `-refresh=false`, `-generate-config-out`, saved-plan sensitivity | 2026-12-08 |
| Terraform `apply`: https://developer.hashicorp.com/terraform/cli/commands/apply | Automatic and saved-plan modes, `-auto-approve`, partial apply, no automatic rollback | 2026-12-08 |
| Terraform `show`: https://developer.hashicorp.com/terraform/cli/commands/show | Human and JSON output, sensitive values in JSON | 2026-12-08 |
| Terraform import: https://developer.hashicorp.com/terraform/cli/commands/import | CLI import semantics and warnings | 2026-12-08 |
| Terraform `moved`: https://developer.hashicorp.com/terraform/language/block/moved | Address moves without replacement | 2026-12-08 |
| Terraform `removed`: https://developer.hashicorp.com/terraform/language/block/removed | Forget with or without destroy; version requirement | 2026-12-08 |
| Terraform sensitive data: https://developer.hashicorp.com/terraform/language/manage-sensitive-data | Values stored in state and plan | 2026-12-08 |
| Terraform module configuration: https://developer.hashicorp.com/terraform/language/modules/configuration | Module removal, `removed` version note, state transfer | 2026-12-08 |
| OpenTofu `plan`: https://opentofu.org/docs/cli/commands/plan/ | Plan options, saved plans, additional targeting and output flags | 2026-12-08 |
| OpenTofu `show`: https://opentofu.org/docs/cli/commands/show/ | JSON plan/state output, `-plan=FILE`, `-show-sensitive` | 2026-12-08 |
| OpenTofu `apply`: https://opentofu.org/docs/cli/commands/apply/ | Apply behavior and options | 2026-12-08 |
| OpenTofu import and state: https://opentofu.org/docs/language/import/ and https://opentofu.org/docs/language/state/backends/ | Import and migration context | 2026-12-08 |
| Open Policy Agent policy language: https://www.openpolicyagent.org/docs/latest/policy-language/ | Rego policy structure | 2026-12-08 |
| Open Policy Agent Terraform: https://www.openpolicyagent.org/docs/latest/terraform/ | Plan JSON as policy input | 2026-12-08 |
| NIST SP 800-218: https://csrc.nist.gov/pubs/sp/800/218/final | Change control and secure development evidence | 2026-12-08 |

## Source-selection guidance

1. Prefer the installed release's command reference for flags and exit codes.
2. Prefer the provider changelog for replacement causes and schema changes.
3. Prefer tool documentation for plan semantics and cloud documentation for account, region and service behavior.
4. Record the policy engine and rule version with every gate result.
5. Do not cite a page as reviewed until it has been opened and dated.

## What this register does not cover

- Backend, locking, encryption and state recovery, which belong to `terraform-state`.
- Module contracts and versioning, which belong to `terraform-modules`.
- Cloud topology and service selection, which belong to `cloud`.
- Pipeline implementation details, which belong to `devops-ci-cd`.
- Incident command and rollback execution, which belong to `reliability-*`.

## Sources

This file is the source register. Each row records a page opened on 2026-12-08. Confirm the installed Terraform or OpenTofu release and the provider and policy versions before relying on a version-specific claim.
