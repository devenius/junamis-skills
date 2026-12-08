---
name: terraform-changes
description: "Review Terraform and OpenTofu changes before apply: plan reading, replacement and destroy semantics, approvals, apply ownership, imports and migrations, rollback limits, CI plan/apply separation and policy gates. Use when a plan must be approved, a destructive change is proposed, or pipeline promotion is unclear. Read-only; the user applies."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: terraform
  category: infrastructure-devops
  kind: capability
---

# Terraform and OpenTofu changes

## Purpose and activation

Outcome: a change that another engineer can approve from evidence. The tool, version, providers, backend, workspace, account and commit are named; the plan is tied to that exact configuration; every create, update, replace and destroy is explained; policy and identity checks have evidence; the apply owner, window, stop condition and rollback limit are explicit.

Activate this skill when:

- A `plan` or saved plan must be reviewed before apply, especially when it contains replacement or destroy.
- A release or pipeline needs a plan/apply split, approval gate or protected environment.
- An import, module move, backend migration or provider upgrade changes what the next apply will do.
- A destructive change is proposed for a stateful resource, shared account or production environment.
- A policy gate, plan JSON check or exception must be designed or reviewed.
- An apply failed partway and the next step is unclear.
- Someone asks to "just apply" a change whose rollback has not been established.

Read-only boundary: this skill reviews artifacts and produces the decision. The user or an approved pipeline runs `init`, `plan`, `apply`, `destroy`, `import` and state operations. Never claim a plan or apply ran, and never print plan or state values that may be sensitive.

## When not to use

- **Backend, locking, encryption, drift classification, import mechanics or state recovery.** Use `terraform-state`; this skill reviews the resulting change.
- **Module contracts, versioning, composition or testing.** Use `terraform-modules`.
- **Terraform versus OpenTofu, provider selection or the general state/plan model.** Use the `terraform` family.
- **Vendor-neutral infrastructure review, identity, network and policy design.** Use `devops-infrastructure`; this skill applies the Terraform/OpenTofu surface.
- **Pipeline construction, artifact promotion and deployment mechanics.** Use `devops-ci-cd` and `devops-deployment`.
- **Cloud topology, account structure or service choice.** Use `cloud`; this skill consumes the chosen target.
- **Kubernetes manifests and in-cluster rollout.** Use `kubernetes` or `kubernetes-operations`.
- **Executing an apply, destroy, import, rollback or emergency change.** The user does it; this skill defines the evidence and conditions.

## Project discovery

Record these before judging a plan. Terraform 1.17.3 and OpenTofu 1.13.11 are orientation anchors checked 2026-12-08, not assumptions; plan flags, symbols and saved-plan behavior differ by version.

| Area | What to find |
|---|---|
| Tool and version | `terraform version` or `tofu version`; CLI version used to create the plan and the version that will apply it. |
| Providers | Required versions and the dependency lock file; whether the plan used the same lock file as the apply. |
| Backend and target | Backend type, state location, workspace or stack, account, region, environment and who can write. |
| Commit and artifact | Commit under review, configuration directory, plan file name, producer and time; intent and out-of-scope. |
| Plan contents | Resource addresses, actions, replacement causes, unknowns, outputs and policy results. |
| Identity | Plan identity versus apply identity; OIDC or workload identity; break-glass path. |
| Policy and approval | Engine, rules, version, results, exceptions, named approver, channel and change record. |
| Recovery | Snapshot or backup, coexistence plan, rollback or forward-fix, observation window and stop condition. |

If the plan artifact, credentials or state access are unavailable, review the method and mark the plan as not run. Do not infer a target from a resource name.

## Workflow

1. **Freeze the change.** Record tool and version, provider lock, backend, workspace, account, environment, commit and the exact plan command. A plan without provenance is not review evidence.
2. **Bound the change.** State the intended outcome and list what should change. Separate infrastructure delivery from application delivery and from unrelated refactoring.
3. **Validate the configuration.** `fmt -check` and `validate` must pass, or be marked not run with the reason. Validation is necessary, not sufficient.
4. **Confirm the plan is fresh and complete.** It must come from the reviewed commit, the intended backend and workspace, and the same provider lock. Re-plan after any configuration, variable, provider or state change.
5. **Read every action.** Explain each create, update, replace and destroy by address and cause. Treat "known after apply" as unknown, not confirmation. Read the legend the tool prints; do not infer from color or counts.
6. **Stop on destructive semantics.** For every replacement or destroy, identify the data, availability, dependency and recovery impact. Stateful, shared or identity-bearing resources require a migration or snapshot design before approval.
7. **Check exposure and identity.** Review public ingress, wildcard identity, secret handling, encryption, deletion protection and the apply role's scope. Policy results supplement review; they do not replace it.
8. **Review policy and approvals.** Confirm the policy gate ran against this plan, exceptions are named and time-bounded, and the approver has authority for this account and environment.
9. **Define apply ownership and recovery.** Name who applies, with which identity, in which window, the observation period, stop condition and rollback or forward-fix. State what cannot be rolled back.
10. **Hand off.** Return the plan summary, resource delta, risks, evidence, unverified items, exact apply command and approver. The user applies; this skill never presents the change as applied.

### Reading a plan

| Signal | Meaning | Review action |
|---|---|---|
| `+` create | The object does not exist and will be added. | Confirm ownership, tags, encryption and network placement. |
| `~` update in place | The object changes without replacement. | Check whether the changed attribute is security- or availability-relevant. |
| `-` destroy | The object will be deleted. | Require an owner, data-retention answer and recovery path; block stateful or shared deletion without a plan. |
| `-/+` replace | Destroy then create, or create then destroy. | Stop for stateful resources; design snapshot, migration, rename, import or coexistence first. |
| "forces replacement" | An immutable attribute changed. | Identify the attribute and whether old and new can coexist. |
| "known after apply" | The value is unknown at plan time. | Do not claim the final value; plan in stages or re-plan after the prerequisite exists. |
| No changes | Configuration matches refreshed state. | Still confirm the correct account, workspace and provider version. |
| Output change only | An output value changes. | Check whether the output is consumed elsewhere or exposes sensitive data. |

Plan modes:

- **Normal** plans configuration changes; **destroy** (`-destroy`) plans removal of all managed objects.
- **Refresh-only** (`-refresh-only`) updates state and root outputs to match remote objects; it is not an infrastructure change.
- **Targeted** (`-target`) and **replacement** (`-replace=ADDRESS`) are exceptional and disruptive; they need the same review as any replacement and can hide dependencies.

OpenTofu exposes additional targeting options such as `-exclude`, `-target-file` and `-exclude-file`, and a `-show-sensitive` output option. Do not transfer these flags to Terraform or assume they exist in an older OpenTofu release. Confirm the installed CLI.

## Correctness, security and operations

### Replacement and destroy semantics

Replacement is a data and availability decision. Before approving one:

1. Name the immutable attribute or explicit replace request that caused it.
2. Identify whether the provider creates before destroying or destroys before creating.
3. Check coexistence: name, address, endpoint, license, quota, dependency, TTL and propagation.
4. For data-bearing resources, require a snapshot, replica, export or restore test, and a restore time.
5. For shared or identity-bearing resources, identify every dependent and who owns it.
6. Prefer import, rename, `moved`, configuration alignment or a documented exception over destroy and recreate.
7. If replacement is accepted, record the downtime, data-loss window and approver who accepts it.

A destroy plan is not a cleanup shortcut. Removing a resource can remove data, break dependents, release an address or name, and change cost. Review retention, backups and dependencies before approval.

### Saved plans and apply ownership

- A saved plan is bound to the configuration, variables and backend recorded when it was created. Terraform documents that it contains the full configuration and planned values, including sensitive data in cleartext.
- `terraform apply PLAN_FILE` does not prompt for confirmation; passing the file is treated as approval. `-auto-approve` is unnecessary with a saved plan.
- Applying a saved plan does not re-plan. If configuration, variables, providers or remote objects changed, the plan is stale.
- Apply must run with the same tool version, provider lock and backend configuration as the plan. Provider or backend drift can invalidate it.
- Separate plan and apply identities. A read-only plan role and a narrower apply role reduce blast radius.
- Record the apply owner, identity, start time, window, stop condition and observation period. An apply is not complete when the command exits; it is complete when the agreed checks pass.

### Imports and migrations

| Change | Review focus | Evidence |
|---|---|---|
| Import existing object | Configuration matches the real object; no duplicate address; post-import plan reviewed. | Import block plan or CLI import record, then a clean or understood plan. |
| `moved` block | Old address no longer plans a destroy; every environment applies the move. | Plan at the new address, state list, no old-address destroy. |
| `removed` block | `destroy = false` is a handoff, not deletion; ownership recorded. | Plan output and new owner. |
| Backend migration | Backup, window, source retained, workspaces copied, post-migration plan compared. | Init output summary, plan diff, state inventory. |
| Provider major upgrade | State upgrade, schema changes, replacement risk, changelog review, non-production test. | Upgrade plan in a lower environment and a reviewed production plan. |

Import and state mechanics belong to `terraform-state`; this skill judges whether the resulting plan is approvable.

### Rollback limits

Terraform and OpenTofu do not automatically roll back a failed apply. The apply updates state with what succeeded, unlocks and exits; the infrastructure can be partially changed.

- Reverting configuration and re-applying is a forward fix, not a rollback. It can destroy resources the failed apply created and can repeat the failure.
- A replaced stateful resource, deleted object, schema migration, renamed identity or released IP may be gone or irreversible; restore comes from a snapshot, backup or provider versioning.
- Rollback of a network or DNS change is bounded by TTL, cache and connection draining.
- Record which parts are reversible, which need data restore and which require a rebuild decision.

### CI plan/apply split and policy gates

| Stage | Identity | Output | Gate |
|---|---|---|---|
| Pull request plan | Read-only plan role | Speculative or saved plan, plan JSON | Format, validate, policy tests, reviewer |
| Merge or release plan | Read-only plan role | Saved plan tied to commit and lock file | Protected branch, fresh plan, approval |
| Apply | Restricted apply role via OIDC or workload identity | Apply log and state change | Environment approval, concurrency lock, window |
| Post-apply | Read-only verification role | Health, drift and policy evidence | Observation and change closure |

- Run plan and apply from the same commit, tool version, provider lock and backend; protect the apply environment with required reviewers, branch restrictions and a concurrency group per state.
- Store saved plans as sensitive artifacts with short retention. Do not attach them to tickets or expose them to forks.
- Evaluate policy against plan JSON (`terraform show -json`; OpenTofu `show -plan=FILE -json`), not only source code. Keep rules versioned and tested with positive and negative fixtures; exceptions name the rule, resource, owner and expiry.
- A passing policy gate is not an approval. A human or accountable role still accepts destructive and production risk.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Stale plan | Apply would use an old commit, variable or backend | Stop; re-plan from the reviewed commit; re-approve. |
| Auto-approve bypass | Destructive change applied without review | Stop the pipeline; require a saved plan and named approver; review what changed. |
| Plan from another target | Account, region or workspace differs | Stop; correct target and identity; re-plan; do not "fix" by applying. |
| Unexplained replacement | Immutable attribute changed | Identify the attribute; design coexistence, snapshot or import before apply. |
| Public exposure | Ingress or database opens to the internet | Treat as a security finding; block; narrow the rule; add a policy check. |
| Over-broad apply role | Wildcard actions or cross-account admin | Split plan and apply roles; narrow actions and resources; remove static keys. |
| Secret in plan or log | Credential appears in output or artifact | Restrict access, rotate, purge copies, add emitter redaction. |
| Partial apply | Some resources created, others failed | Do not retry blindly; inspect state and objects, fix the cause, re-plan. |

When blocked, report what could not be inspected, the risk that remains and which access or decision would unblock it. Never claim an unrun plan, policy check or apply passed.

## Verification and completion criteria

These are commands for the user or pipeline to run after review. Record command, version, target, workspace and operator.

```bash
terraform fmt -check
terraform validate
terraform plan -out=tfplan
terraform show tfplan
terraform plan -detailed-exitcode
terraform show -json tfplan
tofu fmt -check
tofu validate
tofu plan -out=tfplan
tofu show -plan=tfplan -json
```

`-detailed-exitcode` returns 0 for no changes, 1 for an error and 2 for a non-empty diff. A policy engine may consume the JSON; use the project's documented invocation and version. Do not run a command that writes state or cloud resources.

Complete when:

1. Tool, version, provider lock, backend, workspace, account, environment and commit are named.
2. Format and validation ran, or are explicitly marked not run with the reason.
3. The plan is fresh, complete and tied to the reviewed artifact; every action is explained.
4. Every replacement and destroy has a cause, data impact, recovery path and named approver.
5. Identity, network exposure, encryption, policy results and apply-role scope have evidence or are listed as unverified.
6. Import, move or migration effects are visible in the plan and post-change verification is defined.
7. Rollback limits, observation window and stop condition are stated; irreversible parts are named.
8. No apply, destroy, import or state mutation was performed by this skill, and the exact apply command and approver are recorded.

## Related first-party skills

- `terraform`, `terraform-state` and `terraform-modules` — family model plus state, backend, locking, import, module contract and versioning context.
- `devops-infrastructure` — vendor-neutral review of identity, network, policy and blast radius; `devops-environments` — environment boundaries and promotion order.
- `devops-ci-cd` and `devops-deployment` — pipeline identity, approval wiring, artifact handling and post-apply verification; `devops-release` for version context.
- `security`, `security-auditing`, `security-secrets` and `security-supply-chain` — exposure findings, secret handling and provider or module provenance.
- `reliability-rollback` and `reliability-incident-response` — rollback execution and incident command; `observability` for change markers and post-apply signals.
- `cloud` — account and service context; `kubernetes` — cluster-side changes when the plan manages cluster resources.

Load only what the change crosses. If a named skill is unavailable, apply this method and record the gap.

## External recommendations

None. Plan symbols, saved-plan behavior, policy engines and provider semantics change by version and organization, and no external skill or policy pack can carry the account, approval and state context. The first-party fallback is this skill and its references plus the installed tool's documentation. No third-party policies, modules, actions or scripts are bundled. Any third-party policy pack or module is an unpinned dependency: review its source, pin its version, test it and check its license.

## Sources

- HashiCorp, Terraform `plan`, `apply` and `show`, planning modes, `-detailed-exitcode`, saved-plan sensitivity, partial-apply behavior and JSON output, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/plan, https://developer.hashicorp.com/terraform/cli/commands/apply and https://developer.hashicorp.com/terraform/cli/commands/show — accessed 2026-12-08.
- HashiCorp, Terraform import, `moved`, `removed`, state and module refactoring, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/import and https://developer.hashicorp.com/terraform/language/modules/configuration — accessed 2026-12-08.
- OpenTofu, `tofu plan` and `tofu show`, command options and JSON output, v1.13.x: https://opentofu.org/docs/cli/commands/plan/ and https://opentofu.org/docs/cli/commands/show/ — accessed 2026-12-08.
- Open Policy Agent, policy language and Terraform use case: https://www.openpolicyagent.org/docs/latest/policy-language/ and https://www.openpolicyagent.org/docs/latest/terraform/ — accessed 2026-12-08.

Tool behavior and cloud defaults change. Confirm the installed Terraform or OpenTofu release, provider version and policy-engine version before making a version-specific claim. These pages were opened for this revision; no plan or apply was executed.

## Reference map

| File | Load when |
|---|---|
| [Plan review](references/plan-review.md) | You are reading plan output, classifying actions, replacements, destroys or unknowns. |
| [Apply and approval](references/apply-and-approval.md) | You are defining approvers, apply identity, windows or CI plan/apply separation. |
| [Migration and recovery](references/migration-and-recovery.md) | An import, move, backend migration, provider upgrade or partial apply is in scope. |
| [Failure modes](references/failure-modes.md) | A stale plan, destructive change, policy bypass or failed apply is in front of you. |
| [Sources](references/sources.md) | You need the dated register and the version boundaries. |
