# Plan review

A plan is evidence about one configuration, one state and one target at one moment. Review the effective change, not the summary counts.

## When to load this reference

Load when reading plan or saved-plan output, classifying actions, explaining replacements or destroys, interpreting unknowns, or defining what a reviewer must record.

## Prerequisites

| Item | Why it matters |
|---|---|
| Commit and configuration directory | The plan must come from the reviewed code, not a local edit. |
| Tool and provider versions | Symbols, defaults and behavior vary by release; the lock file must match the apply. |
| Backend and workspace | State and target determine what the plan compares against. |
| Account, region and environment | A correct plan against the wrong target is still wrong. |
| Command and date | A speculative plan goes stale; a saved plan is a fixed artifact. |
| Policy result for this plan | A result from another commit is not evidence. |

## Action classification

| Action | Symbol | Questions |
|---|---|---|
| Create | `+` | Does this resource belong here? Who owns it? Are tags, encryption, network and deletion protection set? |
| Update in place | `~` | Is the attribute security-, availability- or cost-relevant? Is the change a provider normalization? |
| Destroy | `-` | What data and dependents are lost? Is there a snapshot or restore? Who approved deletion? |
| Replace | `-/+` | Which attribute forced it? Can old and new coexist? Is the data-bearing resource protected? |
| Read | data source | Does the query target the right account and region? Can it fail or return an empty result? |
| Output change | output | Is the output consumed elsewhere or sensitive? |
| No-op | none | Is the target, workspace and version still correct? |

Read the legend printed by the tool. Do not infer an action from color, indentation or a count.

## Replacement causes

| Cause | Review focus |
|---|---|
| Immutable attribute changed | Identify the attribute and whether a mutable alternative exists. |
| Explicit `-replace` | Why is replacement needed now? What degraded? Can it be repaired in place? |
| Provider schema change | Read the provider changelog; test the upgrade in non-production. |
| Resource moved across type or provider | Treat as a migration, not a rename. |
| `create_before_destroy` | Name collision, quota, IP, license and dependency overlap. |
| Tainted or degraded object | Confirm the object is actually unusable before accepting downtime. |

For stateful resources, require one of: snapshot with a restore test, replica or export, a coexistence design, or a documented rebuild decision with the data owner's approval.

## Unknowns

"Known after apply" is not a value. It means the provider cannot compute the result until the object exists.

- Do not claim the final name, endpoint, IP, ARN or password.
- If a later resource depends on the unknown, plan in stages or re-plan after the prerequisite exists.
- An unknown that forces replacement later is a hidden risk; call it out.
- Sensitive unknowns are still unknown; redaction is not confirmation.

## Plan JSON

`terraform show -json PLAN` and, in OpenTofu, `tofu show -plan=FILE -json` expose the planned resource changes and configuration for policy evaluation. The output can contain sensitive values.

Use JSON to:

- Count actions by type and resource address.
- Detect deletes, replacements and public exposure.
- Check provider and module versions recorded in the plan.
- Feed a policy engine with a stable input.

Do not paste raw JSON into a ticket, chat or model prompt. Summarize addresses and actions, not attribute values.

## Red flags

- A destroy of a database, bucket, volume, key, certificate or identity without a data and recovery answer.
- A replacement caused by a variable or module default that nobody intended to change.
- Public ingress, `0.0.0.0/0`, public bucket or database access.
- Wildcard identity, new admin policy, cross-account trust or long-lived key.
- Resources in an account or region outside the declared environment.
- A plan produced before the latest commit, provider lock or variable change.
- A saved plan with no recorded command, commit or approver.
- Policy results from another plan, a skipped gate or an exception with no expiry.
- A plan that is suspiciously small after a large configuration change; check whether the target or workspace is wrong.

## Reviewer record

For each review, capture:

1. Tool, version, provider lock and backend.
2. Commit, configuration directory, plan command and artifact identity.
3. Resource delta by action and address.
4. Every replacement and destroy with cause, impact and approval.
5. Identity, network, encryption and policy evidence.
6. Unknowns and assumptions.
7. Apply owner, window, stop condition and rollback limit.
8. What was not verified and why.

A review that cannot name these is not complete, even if the plan says "no changes".

## Sources

- HashiCorp, Terraform plan output, planning modes, options and saved-plan sensitivity, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/plan — accessed 2026-12-08.
- HashiCorp, Terraform apply saved-plan and partial-apply behavior, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/apply — accessed 2026-12-08.
- HashiCorp, Terraform show JSON output, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/show — accessed 2026-12-08.
- OpenTofu, plan command and options, v1.13.x: https://opentofu.org/docs/cli/commands/plan/ — accessed 2026-12-08.
