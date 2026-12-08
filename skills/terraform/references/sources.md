# Sources

A dated register of the primary Terraform, OpenTofu and related pages used to build this family. It is a re-check list, not a substitute for reading the installed version's documentation.

## When to load this reference

Load when you need the authoritative page for a Terraform or OpenTofu language, CLI, state, module, provider, import, moved or sensitive-data claim; when a statement in this skill conflicts with the current documentation; or when recording provenance for a review.

## How to use this register

- Prefer the versioned language or CLI page for the detected Terraform or OpenTofu release. The latest page can describe behavior the installed binary does not have.
- Read the provider's own documentation for resource arguments, import IDs, authentication and version-specific bugs. The core language docs do not cover provider behavior.
- Record the page title, URL, version selector and access date.
- Treat a successful plan as evidence about one configuration and state, not proof of provider correctness or production safety.
- If a page is unavailable, mark the dependent claim unverified. Do not substitute a blog or memory for the primary documentation.

## Terraform language and CLI

| Topic | Page | Use |
|---|---|---|
| Provider requirements | https://developer.hashicorp.com/terraform/language/providers/requirements | Source addresses, constraints, lock file, root versus reusable module guidance |
| State | https://developer.hashicorp.com/terraform/language/state | State purpose, storage, inspection and mapping |
| Modules | https://developer.hashicorp.com/terraform/language/modules | Root and child module model, sources and composition |
| Plan command | https://developer.hashicorp.com/terraform/cli/commands/plan | Plan modes, saved plans, targeting and output |
| Import block | https://developer.hashicorp.com/terraform/language/import | Declarative import, configuration requirement and follow-up plan |
| Moved block | https://developer.hashicorp.com/terraform/language/block/moved | Address changes without recreation |
| Sensitive data | https://developer.hashicorp.com/terraform/language/state/sensitive-data | State and plan sensitivity, redaction limits and backend handling |

## OpenTofu

| Topic | Page | Use |
|---|---|---|
| Provider requirements | https://opentofu.org/docs/language/providers/requirements/ | Registry, source addresses and constraints for `tofu` |
| State and plan encryption | https://opentofu.org/docs/language/state/encryption/ | Key model, encrypted state and plan, recovery caveats |
| Migration from Terraform | https://opentofu.org/docs/intro/migration/ | Supported migration path, provider and state considerations |

## Related primary sources

| Topic | Page | Use |
|---|---|---|
| AWS provider | https://registry.terraform.io/providers/hashicorp/aws/latest/docs | Resource arguments, import syntax and authentication for the detected provider version |
| Azure provider | https://registry.terraform.io/providers/hashicorp/azurerm/latest/docs | Resource arguments, import syntax and authentication for the detected provider version |
| Google provider | https://registry.terraform.io/providers/hashicorp/google/latest/docs | Resource arguments, import syntax and authentication for the detected provider version |
| OpenTofu registry | https://search.opentofu.org | Provider availability and source addresses under OpenTofu |

Registry pages are moving targets. Pin the provider version first, then read the matching documentation.

## Version and date boundary

- All pages above were opened 2026-12-08.
- Terraform 1.17.3 and OpenTofu 1.13.11 are orientation anchors recorded during authoring, not assumptions about what is installed.
- Feature parity, state encryption, provider registry behavior and CLI flags vary by release. Verify the installed versions before making a version-dependent claim.
- No init, validate, plan, apply, import, state operation or migration was executed for this revision.

## Sources

Opened 2026-12-08.

- HashiCorp, *Terraform provider requirements*, v1.17.x: https://developer.hashicorp.com/terraform/language/providers/requirements
- HashiCorp, *Terraform state*, v1.17.x: https://developer.hashicorp.com/terraform/language/state
- HashiCorp, *Terraform modules overview*, v1.17.x: https://developer.hashicorp.com/terraform/language/modules
- HashiCorp, *terraform plan command*, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/plan
- HashiCorp, *Import block reference*, v1.17.x: https://developer.hashicorp.com/terraform/language/import
- HashiCorp, *Moved block reference*, v1.17.x: https://developer.hashicorp.com/terraform/language/block/moved
- HashiCorp, *Sensitive data in configuration*, v1.17.x: https://developer.hashicorp.com/terraform/language/state/sensitive-data
- OpenTofu, *Provider requirements*, v1.13.x: https://opentofu.org/docs/language/providers/requirements/
- OpenTofu, *State and plan encryption*, v1.13.x: https://opentofu.org/docs/language/state/encryption/
- OpenTofu, *Migrating to OpenTofu from Terraform*, v1.13.x: https://opentofu.org/docs/intro/migration/
- HashiCorp, *AWS provider documentation*: https://registry.terraform.io/providers/hashicorp/aws/latest/docs
- HashiCorp, *AzureRM provider documentation*: https://registry.terraform.io/providers/hashicorp/azurerm/latest/docs
- HashiCorp, *Google provider documentation*: https://registry.terraform.io/providers/hashicorp/google/latest/docs
- OpenTofu, *Registry*: https://search.opentofu.org
