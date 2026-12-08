---
name: terraform-modules
description: "Design and review Terraform and OpenTofu modules: typed variables and outputs, provider requirements and aliases, composition, version constraints, local versus registry sources, testing and breaking-change policy. Use when extracting or consuming a module, pinning providers, upgrading a module or deciding whether a module is worth writing. Read-only; the user runs init, test, plan and publish."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: terraform
  category: infrastructure-devops
  kind: capability
---

# Terraform and OpenTofu modules

## Purpose and activation

Outcome: a module with an explicit contract. Inputs and outputs are typed, described and safe by default; provider requirements and aliases are declared; the source and version are pinned and reviewable; composition is flat enough to reason about; tests cover the contract and the failure paths; and breaking changes have a version and migration path.

Activate this skill when:

- A repeated resource pattern should become a module, or an existing module should be simplified or split.
- A module is consumed from a registry, Git, object storage or a local path and its version, provenance or trust is unclear.
- Provider versions, aliases or `configuration_aliases` must be declared or reconciled; variables, outputs, defaults or sensitive values need review.
- A module upgrade may rename, remove or retype inputs and outputs.
- Module tests, examples or a registry release must be designed, or the module tree is too deep, duplicated or tightly coupled; a module may also hide environment, account or region assumptions that should be inputs.

Read-only boundary: this skill designs and reviews module code and tests. The user runs `init`, `validate`, `test`, `plan` and any publish step. Never claim a test, plan or publish ran, and never print secret values.

## When not to use

- **Backend, locking, import, state moves or recovery.** Use `terraform-state`.
- **Plan approval, replacement/destroy decisions, apply ownership or policy gates.** Use `terraform-changes`.
- **Terraform versus OpenTofu, provider selection or the general language model.** Use the `terraform` family.
- **Cloud service selection, account topology or network design.** Use `cloud`; the module implements an approved design.
- **Application packaging or deployment.** Use `devops-ci-cd` or `devops-deployment`.
- **Publishing to a registry or signing artifacts.** Use `security-supply-chain` and the registry's own process; this skill defines the contract.
- **Kubernetes manifest packaging with Helm or Kustomize.** Use `kubernetes-operations`.
- **Running the module or publishing it.** The user does that after review.

## Project discovery

Record versions and constraints before giving version-specific advice. Terraform 1.17.3 and OpenTofu 1.13.11 are orientation anchors checked 2026-12-08, not assumptions. Test syntax, mock support, `const` variables and provider behavior differ by release.

| Area | What to find |
|---|---|
| Tool and version | `terraform version` or `tofu version`; `required_version`; test framework availability. |
| Module inventory and sources | Root and child modules, local paths, registry and Git sources, nesting depth, version constraints, `ref` and lock file. |
| Providers | Each module's `required_providers`, sources, constraints and `configuration_aliases`; root configuration and any `provider` block in a child. |
| Inputs and outputs | Types, defaults, nullability, validation, sensitivity, ephemerality, `const`, stability and consumers. |
| Composition and consumers | Dependency direction, shared IDs, `count`/`for_each`, data-only modules and which roots call the module. |
| Tests | `.tftest.hcl` or `.tftest.json`, run modes, mocks, fixtures, cleanup and test accounts. |
| Registry | Public or private registry, namespace, publishing policy, license, provenance and retention. |
| Acceptance | The test or plan that proves the contract and who accepts the residual risk. |

If the module is consumed by configurations you cannot inspect, review the contract and mark consumer impact as unverified.

## Workflow

1. **Discover and bound the contract.** List inputs, outputs, providers, resources, data sources and external assumptions. Confirm the module raises the level of abstraction rather than wrapping one resource; if the name would be the resource type, use the resource directly.
2. **Design the interface first.** Name inputs and outputs from the consumer's perspective. Type every input, describe it, and make the unsafe or ambiguous default impossible.
3. **Declare providers.** Put `required_providers` with an explicit source in every module. Use `configuration_aliases` for non-default configurations. Do not put `provider` blocks in a reusable module.
4. **Pin and constrain versions.** Use a registry `version` for registry modules, a tag or commit `ref` for Git, and no version argument for a local path. Commit the dependency lock file in root configurations.
5. **Compose flat and make the environment explicit.** Prefer one level of child modules assembled by the root. Pass dependencies in as IDs or objects, and make account, region, environment, naming and tags inputs or derived values.
6. **Test the contract.** Add plan-mode tests for logic and validation, apply-mode tests in an isolated account for real behavior, and failure tests for validation and preconditions. Use mocks only where they genuinely isolate provider calls.
7. **Review the breaking-change surface.** Removing or renaming an input or output, narrowing a type, changing a default's behavior or raising a provider or tool constraint is breaking unless proven otherwise.
8. **Version and hand off.** Publish a new major for breaking changes, keep a migration note and `moved` blocks where addresses change, and give consumers the exact upgrade and test commands. Do not run or publish.

## Correctness, security and operations

### Module contract

| Element | Required practice | Failure if skipped |
|---|---|---|
| Input type and description | Explicit type; `any` only with a documented reason; description says what it controls, units and format | Unclear values and late errors |
| Default | Only a safe, environment-neutral value; no account, region, CIDR or secret | Hidden target or exposure |
| Validation and nullability | Rejects impossible or unsafe values; `null` is deliberately unset or rejected | Bad values reach the provider |
| Sensitive and ephemeral | Mark secret-bearing values; use ephemeral only where the version and provider support it | Secret display or false confidence about state |
| Output | Minimal, typed, described and stable; mark sensitive outputs or do not output them | Consumers depend on internals or secrets spread |
| Precondition | Assert cross-resource assumptions | Plan succeeds on invalid assumptions |
| Resource address | Keep addresses stable; use `moved` for changes | Destroy and recreate on refactor |

### Provider requirements

```hcl
terraform {
  required_version = ">= 1.6.0"

  required_providers {
    aws = {
      source                = "hashicorp/aws"
      version               = ">= 5.0"
      configuration_aliases = [aws.replica]
    }
  }
}
```

- `source` is the global provider address; the local name is module-specific. `configuration_aliases` declares the aliases the module expects but does not configure them; the caller passes them.
- A reusable module should constrain the minimum version it needs with `>=`; a root module should set a bounded range such as `~>`. Do not use `~>` in a shared module unless the organization has a deliberate reason.
- Only the root module configures providers. Child modules inherit default configurations and must receive additional aliases through the `providers` argument.
- A module containing its own `provider` block is incompatible with `count`, `for_each` and `depends_on` on the module call. Treat that as a finding.
- `required_version` guards the language and test features the module uses. Do not claim a feature without checking the installed release.

### Version constraints and sources

| Source | Version mechanism | Review focus |
|---|---|---|
| Local path `./` or `../` | None | Same-repository ownership, relative path stability, release coupling. |
| Public registry `namespace/name/provider` | `version` constraint | Provenance, publisher, downloads, license, changelog. |
| Private registry | `version` constraint and host | Authentication, namespace ownership, retention. |
| Git `git::https://...?ref=...` | Tag or commit SHA | Immutable ref, repository trust, submodules, shallow clone. |
| Object storage or HTTP | Archive URL and checksum if supported | Integrity, availability, ownership. |

Version constraint operators:

| Operator | Meaning | Use |
|---|---|---|
| `= 1.2.3` | Exact | Reproducible pin where the ecosystem supports it. |
| `>= 1.2.0` | Minimum | Shared modules that need a feature. |
| `~> 1.2` | Allow 1.x but not 2.0 | Root modules wanting minor upgrades. |
| `~> 1.2.3` | Allow 1.2.x patch releases | Root modules wanting patch-only updates. |

Pre-release versions do not match `>`, `>=`, `<`, `<=` or `~>`; an exact version is needed. Confirm the behavior in the installed release.

### Local versus registry modules

- Local modules suit repository-owned building blocks and private composition; registry modules suit a maintained, versioned interface. Both need a contract, tests and review.
- Git sources are versioned by ref, not by the `version` argument. Use a tag or SHA, not a moving branch, for anything that must be reproducible.
- Do not copy a third-party module into the repository as a shortcut. Review its license, source and update path; pin it instead. A module used by several roots needs a compatibility policy.

### Testing

| Layer | What it proves | Cost and risk |
|---|---|---|
| `fmt -check` and `validate` | Syntax, types, provider schema, references | Cheap; no infrastructure |
| Plan-mode `terraform test` | Logic, defaults, validation, outputs, conditionals | No real resources; provider mocks may hide behavior |
| Apply-mode `terraform test` | Real provider behavior and resource interaction | Creates real infrastructure and cost; needs an isolated account and cleanup |
| Example plan and upgrade test | Consumer usage compiles and plans; old inputs and state survive a version change | Needs representative and previous-major fixtures |

Test rules:

- Test files are `.tftest.hcl` or `.tftest.json`; `run` blocks default to `command = apply`, so set `command = plan` for unit-style checks.
- `assert` checks conditions and reports `error_message`; `expect_failures` tests custom conditions and validation.
- Mocks for provider data are available in newer releases; verify the installed version and do not mock the behavior you are trying to prove.
- Apply-mode tests create real infrastructure and attempt cleanup. Use a dedicated account, quotas, unique names and a cleanup check; review leftovers.
- `-filter` selects test files and `-test-directory` changes the test directory. Confirm flags in the installed CLI; tests do not replace a consumer plan review.

### Breaking changes

| Change | Breaking? | Migration |
|---|---|---|
| Remove, rename or retype an input or output | Yes | Keep the old interface through a deprecation window, then remove in a major |
| Make an optional input required, or narrow a type or validation | Yes in practice | Safe default, documented accepted values, or a major |
| Change a resource address or a default that alters behavior | Yes in state or behavior | Add `moved`; make new behavior opt-in, then change the default in a major |
| Raise `required_version`, a provider major or a provider source assumption | Yes | Document the minimum, test the upgrade path and a consumer fixture |
| Add an optional input with a safe default, or add an output | No | Minor release with documentation |

Use semantic versioning for the module's public contract. A major release may still be safe if the migration is documented and tested; a patch release must not silently change addresses or defaults.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Hidden environment | Account, region or CIDR is a default | Make it an input; add validation; re-plan consumers |
| Provider block in module | Module cannot use `count`, `for_each` or `depends_on` | Remove the block; declare requirements and aliases; pass providers from the root |
| Unpinned source | Branch ref or floating registry range | Pin a tag or exact version; commit the lock file |
| Secret output | Sensitive value crosses module boundaries | Mark sensitive or remove the output; use a secret reference |
| Breaking patch | Address or default changes in a patch release | Revert, release a major, add `moved` and a migration note |
| Test cost or blind spot | Apply tests leave resources; mocks hide real behavior | Isolate the account, clean up, and add an apply test for the critical path |

When blocked, state which module, version, provider or consumer could not be inspected and what would unblock it.

## Verification and completion criteria

These are commands for the user to run after review. Record the module, version, tool version and account.

```bash
terraform fmt -check -recursive
terraform validate
terraform test
terraform test -filter=tests/contract.tftest.hcl
terraform init -upgrade
tofu fmt -check
tofu validate
tofu test
```

Complete when:

1. The module's purpose, inputs, outputs, providers and consumers are named.
2. Every input and output is typed, described and safe by default; sensitive values are marked or removed.
3. Provider requirements, source addresses, constraints and aliases are declared; no reusable module contains a `provider` block.
4. The source is pinned by registry version, Git tag or commit, or reviewed local path; the root lock file is committed.
5. Composition is flat and dependencies are passed in rather than created twice.
6. Plan-mode and, where needed, apply-mode tests cover the contract and failure paths, with cleanup evidence.
7. Breaking changes have a major version, a migration note and `moved` blocks where addresses change; no init, test, plan or publish was performed by this skill, and unchecked consumer impact is stated.

## Related first-party skills

- `terraform`, `terraform-state` and `terraform-changes` — family model plus state, import, plan review and approval context.
- `devops-infrastructure` — vendor-neutral infrastructure review and blast-radius control; `devops-environments` — environment boundaries that module inputs must not hide.
- `devops-ci-cd` — test, plan and publish stages; `security-supply-chain` — provenance, license and dependency trust for external modules and providers.
- `security-secrets` — secret handling when an input or output carries credentials; `testing` — general test strategy and fixture design.
- `cloud` — account, region and service context; `kubernetes` and `kubernetes-operations` — cluster-side packaging when the module manages cluster resources or add-ons.

Load only the sibling the module actually crosses. If a named skill is unavailable, apply this method and record the gap.

## External recommendations

None. Module registries, provider versions and test features change, and no external skill or module pack can carry the contract, consumer and account context. The first-party fallback is this skill and its references plus the installed tool's documentation. No third-party modules, provider configurations, tests or publishing scripts are bundled. Any external module is an unpinned dependency: review its source, pin its version, check its license and test it before use.

## Sources

- HashiCorp, Terraform modules, module configuration, development, providers within modules, composition and version constraints, v1.17.x: https://developer.hashicorp.com/terraform/language/modules and https://developer.hashicorp.com/terraform/language/expressions/version-constraints — accessed 2026-12-08.
- HashiCorp, Terraform provider requirements, variables and outputs, v1.17.x: https://developer.hashicorp.com/terraform/language/providers/requirements and https://developer.hashicorp.com/terraform/language/values/variables — accessed 2026-12-08.
- HashiCorp, Terraform tests and `terraform test`, v1.17.x: https://developer.hashicorp.com/terraform/language/tests and https://developer.hashicorp.com/terraform/cli/commands/test — accessed 2026-12-08.
- OpenTofu, modules, tests and CLI, v1.13.x: https://opentofu.org/docs/language/modules/ and https://opentofu.org/docs/cli/commands/test/ — accessed 2026-12-08.
- NIST, SP 800-218, Secure Software Development Framework, 2022-02-03: https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-08.

Module features, test syntax and provider constraints change by release. Confirm the installed Terraform or OpenTofu version and the provider documentation before making a version-specific claim. These pages were opened for this revision; no module was run, tested or published.

## Reference map

| File | Load when |
|---|---|
| [Module contracts](references/module-contracts.md) | You are designing or reviewing variables, outputs, validations, providers or aliases. |
| [Composition and versioning](references/composition-and-versioning.md) | You are structuring the module tree, choosing sources or planning a breaking change. |
| [Testing and registry](references/testing-and-registry.md) | You are writing tests, choosing test scope or preparing a registry release. |
| [Failure modes](references/failure-modes.md) | A module is unpinned, broken, over-coupled, leaking secrets or failing consumers. |
| [Sources](references/sources.md) | You need the dated register and the version boundaries. |
