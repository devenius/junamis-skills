---
name: terraform
description: "Establish the Terraform or OpenTofu tool, version, providers, backend, state and change model before infrastructure work, then route module design, state operations and plan review to the owning capability. Use for tool choice, provider and version constraints, module/state/plan architecture, sensitive values, imports and moved blocks, or deciding when infrastructure as code is the wrong tool. Read-only; the user runs init, plan, apply, import and state operations."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: terraform
  category: infrastructure-devops
  kind: framework
---

# Terraform

## Purpose and activation

Outcome: a named infrastructure-as-code boundary with the tool, CLI version, provider versions, backend, state ownership, module layout and change path established, plus one owning capability selected for the actual task. The family explains the model and the trade-offs; it does not re-teach module authoring, state surgery or apply approval. Terraform 1.17.3 and OpenTofu 1.13.11 are orientation anchors checked 2026-12-08, not assumptions about the installed binary, provider set, backend or cloud account.

Activate this skill when:

- You must choose Terraform or OpenTofu, or assess a migration between them.
- Version constraints, provider pinning, the dependency lock file or an upgrade path is the question.
- The relationship between root modules, child modules, workspaces, state files and environments is unclear.
- Sensitive values in variables, outputs, state or plan artifacts need a boundary.
- Existing resources must be imported or addresses moved without recreation.
- You must decide whether infrastructure as code is appropriate, or route a broad request to the children.

## When not to use

- **Module authoring and composition.** Use `terraform-modules` for variable and output contracts, provider constraints inside modules, composition, versioning, testing and registry or local module choice.
- **Backend, locking, state data and state operations.** Use `terraform-state` for backend design, encryption, workspaces, drift, import, `state mv`/`rm` and recovery.
- **Plan review, apply and migration execution.** Use `terraform-changes` for plan interpretation, replacement and destroy semantics, approvals, apply ownership, imports, migrations, rollback limits and CI plan/apply split.
- **Vendor-neutral infrastructure change control.** Use `devops-infrastructure` when the task is reviewing an infrastructure change across tools or when Terraform is only one implementation detail.
- **Cloud architecture and provider service selection.** Use `cloud`, `cloud-architecture`, `cloud-security`, `cloud-reliability` or `cloud-cost`; this family consumes the chosen design.
- **Kubernetes manifests and in-cluster operations.** Use the `kubernetes` family; provisioning a cluster with Terraform is still a Terraform change, but workload behavior is not.
- **Application configuration and environment promotion.** Use `devops-environments` and the application delivery skills.
- **Executing anything.** This skill never runs `init`, `plan`, `apply`, `destroy`, `import`, `state` mutation or a provider upgrade. The user or approved pipeline executes after review.
- **A provider API reference.** Read the detected provider's documentation for resource arguments, import IDs and authentication.

## Project discovery

Record what you inspected, what the user reported and what remains unknown. Do not infer the account, backend or workspace from a directory or resource name.

| Area | What to establish |
|---|---|
| Tool | Terraform or OpenTofu, exact CLI version, fork or wrapper, installer source, whether CI and laptops match. |
| Language | `required_version`, syntax era, use of newer blocks, test files, stacks or unsupported features. |
| Providers | Source addresses, version constraints, lock file, aliases, authentication method, registry or mirror. |
| Backend | Local or remote, backend type, encryption, locking, versioning, state access roles and backup. |
| State layout | Root modules, state files, workspaces, environment and account separation, cross-state references. |
| Modules | Local, registry, Git or private source; pinned versions; inputs, outputs, providers and hidden defaults. |
| Change model | Plan in CI or locally, saved plan, approval, apply identity, drift schedule, emergency path. |
| Target | Cloud account, subscription or project, region, environment and the boundary the change may touch. |
| Sensitive data | Variables, outputs, state values, plan files, logs, CI artifacts and who can read each. |
| Existing resources | Created by Terraform, imported, console-created or unknown; evidence of drift and ownership. |
| Policy | Organization guardrails, policy-as-code, tagging, encryption, public-access and deletion protection. |

If credentials or state access are unavailable, review configuration and assumptions and mark every runtime claim as unverified.

## Workflow

1. **Freeze the environment.** Record tool, version, provider versions, backend, workspace or stack, target account and environment, and the commit under review. A plan from another commit is evidence about that commit only.
2. **Choose the tool.** Use the comparison below. Record the decision and the reason; do not migrate a working configuration for novelty.
3. **Map the model.** Trace root module to child modules to state to real resources. Identify which state owns which object and where environment or account is hidden in a default.
4. **Check constraints.** Read `required_version`, each `required_providers` block and the dependency lock file. Confirm the selected provider versions support the resources and arguments in use.
5. **Select the child.** Use the table below. Add a second child only when new evidence crosses the boundary; never load all three for one narrow question.
6. **Draw the sensitive boundary.** Identify values that enter state or plan, outputs that expose them, and artifacts that must be restricted. Redaction in CLI output is not removal from state.
7. **Decide import, move or recreate.** Prefer import or a moved block for existing objects; reserve replacement for data that can be recreated or migrated with an approved plan.
8. **Test the IaC fit.** If the task is a one-off, an emergency, a data-plane operation or an unsupported provider gap, say so and route to the direct procedure instead of forcing a module.
9. **Stop at review.** Return the model, constraints, selected child, sensitive-data boundary, proposed import or move, open questions and the exact command the user may run. Do not apply.

### Terraform or OpenTofu

| Question | Terraform | OpenTofu |
|---|---|---|
| Governance and license | HashiCorp product under the Business Source License; verify the current terms | Linux Foundation project under MPL-2.0; verify the current charter and release |
| CLI | `terraform` | `tofu`; many commands resemble Terraform but flags and output can differ |
| Default registry | `registry.terraform.io` | `registry.opentofu.org`; provider source addresses may need adjustment |
| State and plan encryption | Relies on the backend or platform for encryption at rest; verify the backend | Built-in state and plan encryption is documented; verify the installed release and key model |
| Feature parity | Upstream reference for the language and provider protocol | Fork with independent release cadence; some features differ or arrive later |
| Migration | Baseline for comparison | Documented migration path from Terraform; test providers, state and CI before switching |

Do not claim drop-in compatibility. Check the release notes and provider documentation for every feature the configuration depends on, and test in a copy of the state and configuration before any migration.

### Selecting a child

| Child | Load when | Keep out when |
|---|---|---|
| `terraform-modules` | You are writing or reviewing a reusable module, variable and output contract, module composition, versioning, testing or registry choice. | The question is state ownership or plan approval. |
| `terraform-state` | Backend, locking, encryption, workspaces, drift, import, `state mv`/`rm` or recovery is the task. | The task is authoring a module or reviewing a plan. |
| `terraform-changes` | Plan review, replacement and destroy, approvals, apply ownership, migration, rollback limits or CI plan/apply split is the task. | The task is the module contract or the backend design. |

The family keeps tool choice, version and provider constraints, the overall module/state/plan model, sensitive values, import and moved blocks at the decision level, and the judgment that IaC is the wrong tool. It does not duplicate the child procedures.

### When infrastructure as code is the wrong tool

| Situation | Why IaC is a poor fit | Better route |
|---|---|---|
| One-off read-only investigation | Encoding a query as a resource adds state and review cost with no lifecycle benefit | Use the provider's read-only console, CLI or API with evidence |
| Active incident mitigation | Apply latency and state risk can prolong impact | Use the approved emergency change path, then codify the fix |
| Data migration, backfill or schema change | The operation is data-plane, not resource lifecycle | Use `database-migrations` or the engine's procedure |
| Application deploy | The artifact and rollout are owned by delivery tooling | Use `devops-deployment` or the platform's deploy path |
| Kubernetes workload change | Manifests and controllers own the lifecycle | Use the `kubernetes` family |
| Provider or API gap | A fragile workaround becomes permanent state debt | Use a documented direct procedure and record the gap |
| Team cannot own state or review plans | IaC without state discipline is riskier than a reviewed manual change | Establish backend, locking, review and ownership first |

The answer is not "always codify". State the lifecycle, ownership and review evidence that makes IaC worthwhile.

## Correctness, security, performance and operations

**Correctness**

- The CLI version, provider versions and lock file are part of the configuration. A plan produced with different versions is not the same evidence.
- State maps configuration to real objects; it does not prove the configuration is correct or the object is healthy.
- An import binds an existing object to a resource address. The configuration must still describe that object, and the next plan must be reviewed for unintended changes.
- A moved block changes the address in state without destroying the object. Verify the old and new addresses and run a plan before apply.
- A removed block declares an object removed from configuration. By default Terraform plans to destroy it; `destroy = false` forgets it instead. Confirm the intended effect before use.
- A partial apply leaves state and infrastructure out of step. Re-plan and inspect before retrying.

**Security**

- State and saved plans contain resource attributes and can contain secrets. Encrypt the backend, restrict read access, version or back it up, and treat plan artifacts as sensitive.
- `sensitive = true` redacts CLI output; it does not remove the value from state. Do not present redaction as encryption.
- Never commit state, plan files, `.tfvars` with secrets, provider credentials or private keys. Use workload identity or short-lived credentials.
- Separate plan and apply identities where the platform allows it. Scope the apply role to the target account and resource set.
- Pin providers and verify the lock file checksums. A provider is executable code with access to the target environment.
- Review outputs for secret exposure and for values that are only "known after apply".

**Performance**

- Plan and apply duration grows with resource count, provider rate limits and graph parallelism; a large root module can time out or throttle.
- Split state by lifecycle and ownership. Provider upgrades can change refresh behavior and plan time, so test them on a copy first.

**Operations**

- Separate environments and accounts with separate state and approval. One state spanning production and non-production is a blast-radius finding.
- Keep a documented upgrade cadence for the CLI and providers; do not drift years behind and then perform a single risky jump.
- Schedule drift detection, assign ownership of manual changes and record accepted exceptions.
- Use `-target` only for exceptional recovery; routine targeted applies hide dependencies and create drift.
- Back up state before any state operation and confirm restore, not only backup.
- Name the observation window, rollback or forward-fix path and approver before apply.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Version mismatch | Configuration or provider requires a newer CLI than the one in CI | Pin the CLI in CI and locally, upgrade deliberately, re-run validation and plan |
| Unpinned provider | Behavior changes between runs or a new provider release breaks a plan | Restore the lock file, pin the constraint, review the diff, upgrade separately |
| Lock file conflict | Teammates or platforms resolve different provider builds | Commit one lock file, verify checksums, re-init with the intended platform |
| Wrong account or workspace | Resources are planned in the wrong environment | Stop; confirm account, backend and workspace; restore the correct state before any apply |
| State loss | Missing or corrupted state, or a deleted backend object | Restore from backup or versioned backend; do not hand-edit state; re-import only with evidence |
| Secret in state or output | A credential appears in a plan, log or output | Treat as disclosed, rotate, restrict access, remove the output, review backend encryption |
| Import mismatch | Imported object differs from configuration and the next plan wants to change it | Review the plan, align configuration or accept a documented change; do not apply blindly |
| Move mistake | A moved block targets the wrong address or the old address still exists | Stop before apply, inspect state addresses, correct the block and re-plan |
| Partial apply | Some objects created, others failed, state inconsistent | Inspect state and real objects, fix the cause, re-plan; do not blindly retry or delete |
| Module upgrade break | A new module version changes defaults or resource addresses | Pin the module, read the changelog, plan in a non-production state, migrate addresses deliberately |
| OpenTofu migration surprise | Provider source, state encryption or CLI behavior differs after switching | Test in a copy, adjust registry sources and encryption, verify plan parity before cutover |

When blocked, report what could not be inspected, why, the remaining risk and which access or decision would unblock it. Never present an unrun plan, import or apply as passed.

## Verification and completion criteria

The commands below are for the user or pipeline, not this skill. Record who ran which command, against which account and state.

```bash
terraform version
terraform providers
terraform validate
terraform plan -out=tfplan
terraform show tfplan
tofu version
tofu plan
```

Do not run a command that writes state or cloud resources. If a saved plan exists, verify the tool and provider versions that produced it.

Complete when:

1. The tool, CLI version, provider versions, backend, workspace or stack, target account and environment are named or explicitly unknown.
2. The module and state model is traced, including where environment or account is hidden in a default.
3. Version and provider constraints, the lock file and the upgrade path are documented.
4. One child is selected with evidence, or the task is correctly classified as outside the family.
5. The sensitive-data boundary is stated for variables, outputs, state and plan artifacts.
6. Import, moved, removed or replacement is chosen deliberately, with the next plan required before apply.
7. The IaC-fit decision is explicit, including any reason a direct procedure is safer.
8. No init, plan, apply, import, state mutation, provider upgrade or cloud change was performed, and the next command and approver are named.

## Related first-party skills

- Children: `terraform-modules`, `terraform-state`, `terraform-changes` — select by the table above; do not load all three.
- `devops-infrastructure`: vendor-neutral infrastructure change review, blast radius and apply gate when the task crosses tools.
- `cloud`: provider, account and region model; load before deciding where infrastructure belongs.
- `cloud-architecture`, `cloud-security`, `cloud-reliability`, `cloud-cost`: design, control, resilience and cost constraints the configuration must satisfy.
- `security-secrets`: credential lifecycle, secret storage and rotation when state or variables expose sensitive values.
- `security-supply-chain`: provider, module and artifact provenance when a dependency must be trusted.
- `devops-ci-cd` and `github-actions`: plan and apply pipeline wiring, OIDC identity and promotion gates.
- `devops-environments`: environment inventory, parity and configuration boundaries.
- `kubernetes`: cluster provisioning is a Terraform change; workload manifests and in-cluster behavior belong to the Kubernetes family.
- `database` and `database-migrations`: data-plane changes that should not be forced into a resource lifecycle.

Load only what the task needs. If a related skill is unavailable, apply this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. Terraform and OpenTofu behavior depends on the installed CLI, provider versions, backend, state ownership and organizational policy, so a generic external skill or module cannot carry the context. The first-party fallback is this skill, its children and references. No third-party modules, providers, policies, state backends or scripts are bundled; any external module is an unpinned dependency that must be reviewed, version-pinned, license-checked and tested before use.

## Sources

Opened 2026-12-08. Terraform and OpenTofu release behavior changes; verify the installed version and the provider documentation.

- HashiCorp, *Terraform provider requirements*, v1.17.x: https://developer.hashicorp.com/terraform/language/providers/requirements
- HashiCorp, *Terraform state*, v1.17.x: https://developer.hashicorp.com/terraform/language/state
- HashiCorp, *Terraform modules overview*, v1.17.x: https://developer.hashicorp.com/terraform/language/modules
- HashiCorp, *terraform plan command*, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/plan
- HashiCorp, *Import and moved block references*, v1.17.x: https://developer.hashicorp.com/terraform/language/import and https://developer.hashicorp.com/terraform/language/block/moved
- HashiCorp, *Sensitive data in configuration*, v1.17.x: https://developer.hashicorp.com/terraform/language/state/sensitive-data
- OpenTofu, *Provider requirements*, v1.13.x: https://opentofu.org/docs/language/providers/requirements/
- OpenTofu, *State and plan encryption* and *migration from Terraform*, v1.13.x: https://opentofu.org/docs/language/state/encryption/ and https://opentofu.org/docs/intro/migration/

Version anchors are Terraform 1.17.3 and OpenTofu 1.13.11 as recorded during authoring. No init, plan, apply, import, state operation or migration was executed.

## Reference map

| File | Load when |
|---|---|
| [Provider and version model](references/provider-and-version-model.md) | You are choosing Terraform or OpenTofu, pinning providers, reading the lock file or planning an upgrade. |
| [Module and state model](references/module-and-state-model.md) | You need the root-module, child-module, state, workspace and environment boundaries before selecting a child. |
| [Plan safety](references/plan-safety.md) | You are defining plan evidence, import or moved handling, sensitive artifacts or the apply boundary. |
| [Failure modes](references/failure-modes.md) | A version, state, lock, import, move, secret or migration failure needs triage. |
| [Sources](references/sources.md) | You need the dated register or guidance on which primary page to re-check. |
