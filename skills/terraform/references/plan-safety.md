# Plan safety

A plan is a proposal produced from a specific configuration, state, provider set and refresh. It is evidence about that moment, not a guarantee that apply will succeed or that the result is safe.

## When to load this reference

Load when defining what plan evidence is required before an import, move or apply; when a plan shows replacement, destroy or unknown values; when a plan artifact or state may contain secrets; or when deciding whether a saved plan is still valid. Load `terraform-changes` for the full review, approval and apply procedure.

## Plan lifecycle

| Stage | What exists | Safety rule |
|---|---|---|
| Speculative plan | A proposal with no saved artifact | Re-plan from the committed configuration before approval |
| Saved plan | A plan file containing configuration, prior state and planned values | Treat as sensitive; apply only after review of that exact file |
| Refresh | State updated from real objects before planning | Refresh can fail or change the diff; record it |
| Apply | Execution of the planned operations | Requires a named approver, a current plan and a rollback or forward-fix path |
| Post-apply | New state and real objects | Re-plan to confirm convergence; a successful exit is not proof of health |

A plan produced before a configuration, variable, provider or state change is stale. Re-plan rather than reusing it.

## Reading the diff

| Symbol or phrase | Meaning | Review action |
|---|---|---|
| `+` create | The object does not exist and will be added | Confirm environment, ownership, tags, encryption and network placement |
| `~` update in place | The object changes without replacement | Check whether the attribute is security-, availability- or cost-relevant |
| `-` destroy | The object will be deleted | Require an owner, data-retention answer and recovery path |
| `-/+` or replacement | The provider destroys and recreates, sometimes create-before-destroy | Stop for stateful resources; design migration or coexistence |
| "forces replacement" | An immutable attribute changed | Identify the attribute and the downtime or data impact |
| "known after apply" | The value is not known at plan time | Do not claim the final value; plan in stages if needed |
| "no changes" | Configuration matches refreshed state | Still confirm account, workspace and versions |

Read the legend the tool prints. Do not infer an operation from color, indentation or a summary count alone. A summary such as "3 to add, 0 to change, 1 to destroy" hides which object is destroyed.

## Import, moved and removed

| Mechanism | Effect | Safety boundary |
|---|---|---|
| `import` block | Declares an existing object for a resource address; the next plan reconciles configuration | The configuration must describe the object; review the first plan for unintended changes |
| CLI import | Binds an existing object to an address in state | It does not generate configuration; a plan is still required |
| `moved` block | Changes a resource address in state without destroying the object | Verify old and new addresses; run a plan before apply |
| `removed` block | Declares an object removed from configuration; default plans to destroy it, `destroy = false` forgets it | Confirm the intended effect and ownership before use |
| `state rm` | Forgets an object from state | State surgery; route to `terraform-state` and require a backup |
| Replace by address change without a move | Terraform sees a destroy and a create | Never use this to rename a stateful resource |

An import or move is successful only when the follow-up plan is understood. A clean import with a destructive follow-up plan is not a safe import.

## Sensitive values

- State and saved plans can contain resource attributes, connection strings, keys and other secrets.
- `sensitive = true` redacts CLI output and some plan displays; the value remains in state and may remain in the plan file.
- Outputs marked sensitive are still stored. Do not assume redaction equals encryption or removal.
- Plan artifacts uploaded to CI must have restricted access, retention and deletion. A plan artifact can be as sensitive as state.
- Never paste plan output or state into a ticket, chat or log without checking for secrets.
- If a secret is exposed, treat it as disclosed: rotate it, restrict access and review where it was stored.

## Commands and their limits

The user or pipeline runs these; this skill does not.

| Command | Purpose | Limit |
|---|---|---|
| `terraform validate` | Static validation of configuration | Does not contact the provider or prove the plan will apply |
| `terraform plan` | Propose changes | Speculative unless saved; can go stale |
| `terraform plan -out=tfplan` | Save a plan for later review and apply | The file is sensitive and version-specific |
| `terraform show tfplan` | Render a saved plan | Does not prove apply will succeed |
| `terraform apply tfplan` | Apply the reviewed plan | Requires approval and a recovery path |
| `terraform plan -target=...` | Limit the plan to a resource | Exceptional recovery only; hides dependencies and creates drift |
| `terraform apply -auto-approve` | Skip interactive approval | Never use for an unreviewed production change |
| `tofu plan` / `tofu apply` | OpenTofu equivalents | Verify flags and output for the installed release |

Do not run a command that writes state or cloud resources. If a plan cannot be produced, say so and describe the missing access or prerequisite.

## CI plan and apply split

- Produce the plan from the reviewed commit with pinned CLI and providers.
- Store the plan artifact with restricted access and a retention limit; record its hash and the versions that produced it.
- Require a named approver for the target account and environment.
- Apply the reviewed artifact, not a fresh unreviewed plan, where the platform supports it.
- Re-plan after any change to configuration, variables, providers or state.
- Keep the apply identity separate and least-privileged; do not expose it to pull requests from forks.
- Record the apply result, the post-apply plan and any drift or manual follow-up.

## Review checklist

- [ ] Tool, CLI version, provider versions, backend, workspace and target account are recorded.
- [ ] The plan came from the reviewed commit and a current state refresh.
- [ ] Every create, update, replacement and destroy is explained.
- [ ] Stateful replacement and destroy are blocked until migration and recovery are designed.
- [ ] "Known after apply" values are treated as unknown.
- [ ] Imports and moves have a reviewed follow-up plan.
- [ ] Sensitive values and plan artifacts are access-controlled.
- [ ] The approver, apply command and rollback or forward-fix path are named.
- [ ] No plan, import, apply or state mutation was executed by this skill.

## Sources

Opened 2026-12-08.

- HashiCorp, *terraform plan command*, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/plan
- HashiCorp, *Terraform state*, v1.17.x: https://developer.hashicorp.com/terraform/language/state
- HashiCorp, *Import block reference*, v1.17.x: https://developer.hashicorp.com/terraform/language/import
- HashiCorp, *Moved block reference*, v1.17.x: https://developer.hashicorp.com/terraform/language/block/moved
- HashiCorp, *Sensitive data in configuration*, v1.17.x: https://developer.hashicorp.com/terraform/language/state/sensitive-data
- OpenTofu, *State and plan encryption*, v1.13.x: https://opentofu.org/docs/language/state/encryption/

Plan symbols, flags and artifact handling are version-dependent. Verify the installed CLI and backend documentation before relying on a specific behavior.
