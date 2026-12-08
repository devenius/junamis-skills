# Change failure modes

Most bad Terraform changes are review failures, not syntax failures. The plan was stale, the target was wrong, a replacement was accepted without data evidence, or the approval did not cover what actually ran.

## When to load this reference

Load when a plan is stale, an apply is about to bypass review, a replacement or destroy is contested, a policy gate is missing, or a change failed partway.

## Failure table

| Failure | Symptom | Immediate action | Recovery |
|---|---|---|---|
| Stale plan | Commit, variable, provider or state changed after plan | Block apply | Re-plan, re-approve, record the new artifact |
| Wrong target | Account, region or workspace differs from intent | Block apply | Correct identity and backend, re-plan |
| Auto-approve bypass | Destructive apply without saved plan | Stop pipeline, preserve logs | Review what changed, add a gate, rotate exposed credentials |
| Silent replacement | `-/+` caused by an unintended variable or default | Stop | Identify the attribute; design coexistence or snapshot |
| Stateful destroy | Database, bucket, volume or key will be deleted | Stop | Restore or migration plan; require data-owner approval |
| Public exposure | Ingress or database open to the internet | Treat as security finding | Narrow the rule, add policy, verify from outside |
| Over-broad identity | Wildcard actions, cross-account admin, static key | Block | Split roles, narrow scope, remove static keys |
| Secret in plan | Value appears in plan, JSON or log | Restrict access | Rotate, purge, add redaction |
| Policy bypass | Gate skipped or evaluated another plan | Block | Rerun on this plan, expire exception, add evidence |
| Partial apply | Some resources changed, command failed | Do not retry blindly | Inspect state and objects, fix cause, re-plan |
| Failed rollback | Revert destroys new resources or repeats failure | Stop | Choose forward fix or restore; name irreversible parts |
| Import duplicate | Two addresses manage one object | Stop | Agree one owner, remove the extra binding with backup |
| Module upgrade surprise | New resources or address changes after init | Stop | Review module changelog and plan; pin back if needed |

## Stale-plan triage

A plan is stale when any input changed after it was created:

- Configuration or variable values.
- Provider version or lock file.
- Backend, workspace or credentials.
- Remote objects that the plan read.
- Policy rules or the policy engine.

The fix is always a new plan against the reviewed commit and target. Applying a stale plan is not a shortcut; it can create resources at an address the current configuration no longer declares.

## Destructive-change triage

1. Identify the resource type and whether it stores data or identity.
2. Identify the cause: immutable attribute, explicit replace, provider schema, import mismatch or removal.
3. Identify dependents and shared use.
4. Decide whether old and new can coexist.
5. Require snapshot, replica, export or restore evidence for data.
6. Require a maintenance and traffic plan for availability.
7. Require a named approver for the data-loss or downtime window.
8. If evidence is missing, do not approve. "Urgent" is not evidence.

## Policy-gate triage

- Confirm the gate consumed this plan's JSON, not a previous run.
- Confirm the policy version and rules are the intended ones.
- Confirm the gate fails closed on parse errors and missing input.
- Confirm exceptions are scoped, owned and expiring.
- Confirm a pass is not being treated as human approval.
- If the gate cannot run, block the apply rather than waiving silently.

## Partial-apply triage

- Do not rerun the same apply.
- Inventory the addresses that succeeded, failed and remain unknown.
- Check state and real objects separately; state may have been updated for some resources.
- Check dependents and shared resources.
- Fix quota, permission, validation or provider issues.
- Re-plan the whole configuration and review the full delta.
- Record the partial state and the recovery decision.

## Communication

Report the target, version, plan artifact, action, evidence and the exact decision needed. Do not include state or secret values. When blocked, say what could not be inspected and which access or approval would unblock it.

Never claim an unrun plan, policy check or apply passed. If the user ran a command, cite the artifact and the observed result rather than paraphrasing it as success.

## Sources

- HashiCorp, Terraform plan, apply, saved-plan sensitivity and partial-apply behavior, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/plan and https://developer.hashicorp.com/terraform/cli/commands/apply — accessed 2026-12-08.
- HashiCorp, Terraform import and refactoring, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/import and https://developer.hashicorp.com/terraform/language/modules/configuration — accessed 2026-12-08.
- OpenTofu, plan and apply commands, v1.13.x: https://opentofu.org/docs/cli/commands/plan/ and https://opentofu.org/docs/cli/commands/apply/ — accessed 2026-12-08.
- Open Policy Agent, Terraform use case: https://www.openpolicyagent.org/docs/latest/terraform/ — accessed 2026-12-08.
