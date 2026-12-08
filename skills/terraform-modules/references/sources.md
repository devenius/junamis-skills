# Sources

A dated register for the module capability. Version anchors are orientation; the installed tool and provider decide test syntax, constraints and behavior.

## When to load this reference

Load when you need to confirm a source, resolve a version boundary, or explain why a module claim is gated on discovery.

## Version boundary

| Component | Orientation anchor | What it means |
|---|---|---|
| Terraform | 1.17.3, checked 2026-12-08 | Orientation only. Test framework, mocks, `const` variables and provider behavior vary by release. |
| OpenTofu | 1.13.11, checked 2026-12-08 | Orientation only. Module and test features may differ from Terraform; verify the CLI. |
| Providers | Versionless here | Read the provider documentation and changelog for supported arguments and constraints. |
| Registries | Continuously changing | Verify namespace, version, provenance, license and retention for the detected registry. |

## Primary sources

| Source | Used for | Opened |
|---|---|---|
| Terraform modules: https://developer.hashicorp.com/terraform/language/modules | Module model, root versus child, composition entry point | 2026-12-08 |
| Terraform module configuration: https://developer.hashicorp.com/terraform/language/modules/configuration | `module` block, source, version, `count`/`for_each`, outputs, removal, `const` variables | 2026-12-08 |
| Terraform module development: https://developer.hashicorp.com/terraform/language/modules/develop | Structure, when to write a module, refactoring | 2026-12-08 |
| Terraform providers within modules: https://developer.hashicorp.com/terraform/language/modules/develop/providers | Inheritance, aliases, no provider blocks in reusable modules | 2026-12-08 |
| Terraform module composition: https://developer.hashicorp.com/terraform/language/modules/develop/composition | Flat composition, dependency inversion, assumptions and guarantees | 2026-12-08 |
| Terraform module sources: https://developer.hashicorp.com/terraform/language/modules/sources | Local, registry, Git, archive sources | 2026-12-08 |
| Terraform provider requirements: https://developer.hashicorp.com/terraform/language/providers/requirements | Source addresses, constraints, lock file | 2026-12-08 |
| Terraform version constraints: https://developer.hashicorp.com/terraform/language/expressions/version-constraints | Operators and best practices | 2026-12-08 |
| Terraform variables: https://developer.hashicorp.com/terraform/language/values/variables | Types, defaults, validation, sensitivity | 2026-12-08 |
| Terraform sensitive data: https://developer.hashicorp.com/terraform/language/manage-sensitive-data | Sensitive and ephemeral values in state and plan | 2026-12-08 |
| Terraform tests: https://developer.hashicorp.com/terraform/language/tests | Test file syntax, run blocks, assertions, mocking | 2026-12-08 |
| Terraform `test` command: https://developer.hashicorp.com/terraform/cli/commands/test | Filters, directories, output, cleanup | 2026-12-08 |
| OpenTofu modules: https://opentofu.org/docs/language/modules/ | Module model and compatibility | 2026-12-08 |
| OpenTofu `test`: https://opentofu.org/docs/cli/commands/test/ | Test command availability and options | 2026-12-08 |
| SLSA specification: https://slsa.dev/spec/v1.2/ | Provenance vocabulary for external modules and releases | 2026-12-08 |
| NIST SP 800-218: https://csrc.nist.gov/pubs/sp/800/218/final | Secure development and dependency practice | 2026-12-08 |

## Source-selection guidance

1. Prefer the installed release's module and test documentation for syntax and feature availability.
2. Prefer the provider documentation for argument constraints and replacement behavior.
3. Prefer the registry's own page for version, provenance and license, not a search result.
4. Record the tool, provider, module and registry versions with every claim.
5. Do not cite a page as reviewed until it has been opened and dated.

## What this register does not cover

- State layout, import and moves, which belong to `terraform-state`.
- Plan approval and apply, which belong to `terraform-changes`.
- Cloud service design, which belongs to `cloud`.
- Pipeline implementation, which belongs to `devops-ci-cd`.
- Registry account administration and publishing credentials, which belong to the platform owner.

## Sources

This file is the source register. Each row records a page opened on 2026-12-08. Confirm the installed Terraform or OpenTofu release, the provider version and the registry before relying on a version-specific claim.
