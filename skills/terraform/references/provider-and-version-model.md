# Provider and version model

Terraform and OpenTofu are close enough to look interchangeable and different enough to break a plan. The version of the CLI, the provider set and the lock file are part of the configuration's identity.

## When to load this reference

Load when choosing between Terraform and OpenTofu, reading or setting `required_version` and `required_providers`, investigating a lock-file conflict, planning a CLI or provider upgrade, or evaluating a migration.

## Tool choice

| Dimension | Terraform | OpenTofu | What to verify |
|---|---|---|---|
| Governance | HashiCorp product | Linux Foundation project | Current license, charter and support model |
| License | Business Source License terms | MPL-2.0 | Whether your use and redistribution fit the current terms |
| CLI | `terraform` | `tofu` | Installed version and command or flag differences |
| Default registry | `registry.terraform.io` | `registry.opentofu.org` | Provider availability and source addresses |
| State and plan encryption | Backend or platform dependent | Built-in state and plan encryption | Key management, rotation and recovery |
| Release cadence | Upstream reference | Independent fork | Feature parity for the blocks and providers in use |
| Migration | Baseline | Documented path from Terraform | State, providers, lock file, CI and encryption |

Do not choose a tool from a feature list alone. State the constraint that decides it: existing estate and support, license policy, registry availability, encryption requirement, CI integration or a specific feature. A migration is a project with a rollback plan, not a binary swap.

## Version constraints

| Constraint | Meaning | Use |
|---|---|---|
| `= 1.2.3` | Exactly that version | Rare; reproducible pin |
| `!= 1.2.3` | Any version except that one | Excluding a known-bad release |
| `>`, `>=`, `<`, `<=` | Comparison against a version | Minimum or maximum boundary |
| `~> 1.2` | Pessimistic: allows the rightmost specified component to increment | Root module minor-range pin |
| `~> 1.2.3` | Pessimistic: allows patch releases within the specified minor | Root module patch-range pin |
| Comma-separated | Logical AND of constraints | Combining a minimum and a maximum |

Rules:

- Set `required_version` in the root module so an old CLI fails clearly instead of producing a misleading plan.
- Declare every provider in `required_providers` with an explicit source and a version constraint.
- Root modules may set a maximum; reusable modules should normally declare a minimum and document known incompatibilities rather than forcing every consumer onto one version.
- Avoid unbounded provider constraints in a root module. An unpinned provider makes the next `init` a change to the configuration.
- Do not widen a constraint just to silence a resolution error. Find which module requires the conflicting range.

## Provider identity

A provider source address is `[hostname/]namespace/type`. The hostname defaults to the public registry for the tool, so the same short address can resolve differently under Terraform and OpenTofu.

- Use the preferred local name where possible; it usually matches the resource prefix.
- Use `provider` aliases when one configuration needs multiple regions, accounts or roles, and pass them explicitly to modules.
- Check the provider version's documentation for resource arguments, import syntax and authentication. The Terraform language does not define provider behavior.
- Prefer a private registry or filesystem mirror for in-house providers; record the hostname and trust path.
- Treat a provider upgrade as executable-code change: read the changelog, check deprecations and test a plan in a non-production state.

## Dependency lock file

The lock file records selected provider versions and checksums. Commit it with the configuration.

- A lock file makes provider selection reproducible across machines and CI.
- A conflict usually means different platforms, providers or constraints, not a corrupt file. Resolve the cause; do not delete the file to make init pass.
- When the project must support multiple platforms, record the platform selections deliberately and verify checksums.
- A lock file is not a module lock. Module sources and versions still need explicit constraints.
- Review lock-file diffs like code. A provider version jump can change plan behavior.

## Upgrade sequence

1. Read the CLI upgrade guide and the provider changelog for the target versions.
2. Record the current CLI, provider and module versions and the last known-good plan.
3. Upgrade one layer at a time: CLI, then providers, then modules.
4. Run formatting and validation, then a plan against a non-production state or a copy.
5. Review every replacement, destroy and "known after apply" change; a provider upgrade can alter defaults.
6. Apply only with the normal approval path and observe the result.
7. Keep the previous version and lock file available for rollback.

Do not combine a CLI upgrade, a provider major upgrade and a resource refactor in one change. When a plan fails after an upgrade, restore the lock file and isolate the layer that broke.

## OpenTofu migration checklist

- [ ] Record the Terraform CLI, provider, module and backend versions in use.
- [ ] Read the current OpenTofu migration guide and release notes for the target version.
- [ ] Confirm every provider is available from the configured registry or mirror; adjust source addresses deliberately.
- [ ] Copy configuration and state to a non-production environment; never experiment on the only state copy.
- [ ] Verify lock-file handling and provider checksums under `tofu`.
- [ ] Configure state and plan encryption, including key storage, rotation and recovery, if it will be used.
- [ ] Run `tofu init`, `tofu validate` and `tofu plan`; compare the plan with the Terraform baseline.
- [ ] Check CI commands, policy tooling, wrappers and documentation that assume the `terraform` binary.
- [ ] Define cutover, rollback and the period both tools must not write the same state.
- [ ] Record unresolved provider or feature gaps and keep the migration reversible until the first successful apply.

A successful `tofu plan` is evidence about one configuration and state, not proof that every workspace will behave the same.

## Sources

Opened 2026-12-08.

- HashiCorp, *Provider requirements*, v1.17.x: https://developer.hashicorp.com/terraform/language/providers/requirements
- HashiCorp, *Terraform state*, v1.17.x: https://developer.hashicorp.com/terraform/language/state
- OpenTofu, *Provider requirements*, v1.13.x: https://opentofu.org/docs/language/providers/requirements/
- OpenTofu, *State and plan encryption*, v1.13.x: https://opentofu.org/docs/language/state/encryption/
- OpenTofu, *Migrating to OpenTofu from Terraform*, v1.13.x: https://opentofu.org/docs/intro/migration/

Constraint semantics and registry behavior are version-dependent. Verify the installed CLI and provider documentation before acting.
