# Composition and versioning

Composition is how modules are assembled. Versioning is how consumers move between assemblies without surprise. Both are architecture decisions, not packaging details.

## When to load this reference

Load when structuring the module tree, choosing between local, registry and Git sources, setting version constraints, planning an upgrade or releasing a breaking change.

## Composition styles

| Style | Shape | Use when | Risk |
|---|---|---|---|
| Flat composition | Root calls several sibling modules and connects outputs | Default for most systems | Root grows, but dependencies are explicit |
| Nested modules | A module calls its own child modules | A genuinely reusable subsystem has internal structure | Deep trees hide ownership and make overrides hard |
| Monolithic module | One module creates network, compute, data and identity | A single product unit with one lifecycle | Hard to reuse, large blast radius, slow plans |
| Data-only module | Reads existing infrastructure and returns outputs | Shared network or platform lookup | Hidden coupling if the source changes |
| Wrapper module | Thin layer over one resource | Rarely justified | Adds a layer without raising abstraction |

Prefer a flat tree with dependency inversion: the root supplies the network ID, cluster name and account context to the modules that need them. A module should not create a second copy of a shared dependency because it was convenient.

## Dependency inversion

Instead of a module creating its own VPC, database or cluster, accept the object or its identifier as an input.

```hcl
variable "network" {
  description = "Existing network identifiers supplied by the caller."
  type = object({
    vpc_id     = string
    subnet_ids = list(string)
  })
}
```

Benefits:

- The same module works in different network and account layouts.
- The shared dependency has one owner and one lifecycle.
- A refactor can move the dependency without rewriting the module.
- Tests can supply fixtures instead of creating a whole platform.

Do not accept an entire resource object if a small object with the needed attributes is enough.

## Source selection

| Source | Reproducibility | Update path | Best use |
|---|---|---|---|
| Local path | Repository commit | Same commit | Repository-owned building blocks |
| Registry with `version` | Version constraint plus lock file | Change constraint, `init -upgrade` | Maintained public or private interface |
| Git with `?ref=tag` | Tag | Change tag | Versioned repository without a registry |
| Git with `?ref=SHA` | Commit | Change SHA | Maximum reproducibility |
| Git with a branch | Moving target | Implicit | Never for production |
| Object storage or HTTP archive | URL plus checksum if supported | Replace URL | Vendored or air-gapped distribution |

Rules:

- A local path has no `version` argument. Version it with the repository and review it like any other code.
- A registry module uses `version`; Git uses `ref`. Do not mix the mechanisms.
- Pin a tag or commit for production. A branch ref is not a version.
- Commit the root module's dependency lock file so provider selection is reproducible.
- Record the module source, version and license in the change record.

## Version constraints

| Constraint | Allows | Typical use |
|---|---|---|
| `= 1.4.2` | Exactly 1.4.2 | Strict reproducibility |
| `>= 1.4.0` | 1.4.0 and newer | Reusable module declaring its minimum |
| `>= 1.4.0, < 2.0.0` | 1.x | Root module with an upper bound |
| `~> 1.4` | 1.x but not 2.0 | Root module allowing minor updates |
| `~> 1.4.2` | 1.4.x | Root module allowing patch updates |
| `!= 1.4.3` | All except 1.4.3 | Avoiding a known-bad release |

Terraform documentation recommends minimum constraints for reusable modules and bounded `~>` constraints for root modules. Follow that split unless the organization has a stronger policy. A shared module with a tight upper bound forces every consumer to upgrade together.

## Breaking-change policy

A change is breaking if a reasonable consumer must edit configuration, state or expectations.

| Change | Classification | Release path |
|---|---|---|
| Remove or rename an input | Breaking | Deprecate, keep both, remove in a major |
| Make an optional input required | Breaking | Safe default or major |
| Narrow a type or add a validation that rejects existing values | Breaking in practice | Document, warn, then major |
| Remove or rename an output | Breaking | Keep both through a deprecation window |
| Change a resource address | Breaking in state | Add `moved`, keep for at least one release |
| Change a default that alters behavior | Breaking | Opt-in first, change default in a major |
| Raise `required_version` or a provider major | Breaking | Document the minimum and test the upgrade |
| Change provider source or alias expectations | Breaking | Document the caller change and test a fixture |
| Add an optional input with a safe default | Usually compatible | Minor |
| Add an output | Compatible | Minor |
| Fix a bug that changes a value consumers rely on | Possibly breaking | Document and test |

Use semantic versioning for the module contract. A patch release must not change addresses, defaults or provider requirements in a way that surprises consumers.

## Deprecation and migration

1. Announce the new input or output and the intended removal.
2. Keep the old interface working for a defined window.
3. Translate the old value to the new one inside the module, or document the caller change.
4. Add `moved` blocks for address changes and keep them for at least one release.
5. Test a consumer fixture from the previous major.
6. Publish the major with a migration section and an example diff.
7. Remove the old interface only after the window and after consumers confirm.

A `moved` block is not a substitute for a versioned release. It prevents a destroy/create during the transition, but consumers still need to upgrade the module and apply the move.

## Consumer rollout

| Step | Evidence |
|---|---|
| Read the module changelog and migration notes | Version and breaking-change list |
| Change the version constraint or ref | Diff and lock file |
| Run `init -upgrade` in a non-production root | Init record |
| Run module tests and a consumer plan | Test and plan artifacts |
| Review address, input and output changes | Plan with no unintended replacement |
| Apply in order of environment criticality | Approval and observation record |
| Remove the old pin after the window | Change record |

Do not upgrade a module and change its inputs, provider major and resource configuration in one unreviewed step. Separate the version change from the behavior change when possible.

## Sources

- HashiCorp, Terraform module composition, module development and refactoring, v1.17.x: https://developer.hashicorp.com/terraform/language/modules/develop/composition and https://developer.hashicorp.com/terraform/language/modules/develop — accessed 2026-12-08.
- HashiCorp, Terraform module sources and versions, v1.17.x: https://developer.hashicorp.com/terraform/language/modules/configuration — accessed 2026-12-08.
- HashiCorp, Terraform version constraints and best practices, v1.17.x: https://developer.hashicorp.com/terraform/language/expressions/version-constraints — accessed 2026-12-08.
- HashiCorp, Terraform provider requirements and lock file, v1.17.x: https://developer.hashicorp.com/terraform/language/providers/requirements and https://developer.hashicorp.com/terraform/cli/commands/init — accessed 2026-12-08.
