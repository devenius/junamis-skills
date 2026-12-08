# Failure modes

Terraform failures cluster around identity: the wrong tool version, the wrong provider, the wrong state, the wrong address or the wrong account. The first move is to establish which identity is wrong before changing anything.

## When to load this reference

Load when a version, provider, lock-file, state, workspace, import, move, sensitive-value, partial-apply or migration failure is in front of you, or when defining what the user must verify before a recovery action.

## Triage table

| Symptom | Likely cause | First action | Do not |
|---|---|---|---|
| "Unsupported block" or syntax error | CLI older than the configuration | Compare `required_version` with `terraform version` / `tofu version` | Delete the block to make it parse |
| Provider resolution conflict | Incompatible constraints across modules | Inspect every `required_providers` block and the lock file | Delete the lock file or widen ranges blindly |
| Checksum mismatch | Platform, mirror or provider build differs | Identify the platform and source; restore the intended lock entry | Disable checksum verification |
| State lock held | Another run, a crashed process or a stale lock | Identify the holder and confirm it is not active | Force-unlock without evidence |
| "No changes" in the wrong account | Wrong backend, workspace or credentials | Confirm account, backend, workspace and state lineage | Apply because the plan looks clean |
| Resources already exist | Imported, console-created or another state owns them | Decide import, move, adopt or delete with an owner | Delete the real object to satisfy the plan |
| Plan wants to replace a stateful resource | Immutable attribute changed or address changed without a move | Stop; design migration, rename, snapshot or coexistence | Apply and hope the data survives |
| Secret in output or state | Sensitive value not marked, or state access too broad | Rotate, restrict, remove the exposure and review the backend | Paste the value into a ticket or chat |
| Partial apply | Some operations succeeded, then a provider error | Inspect state and real objects; fix the cause; re-plan | Blindly retry or delete the partial result |
| Module upgrade changes addresses | New module version renamed or restructured resources | Pin the old version, read the changelog, plan a move | Accept a mass replacement |
| OpenTofu migration breaks | Provider source, state encryption or CLI behavior differs | Test in a copy, adjust sources and encryption, compare plans | Switch the only state copy in place |
| Plan is stale | Configuration, variables, provider or state changed after planning | Re-plan from the reviewed commit | Apply an old plan artifact |

## Playbooks

### Version or provider conflict

- Record the CLI version, every `required_version`, every provider source and constraint, and the lock-file entries.
- Find the narrowest conflicting range. Usually one module has an upper bound that excludes a version another module requires.
- Prefer aligning the root constraint and testing an upgrade over widening every module.
- Upgrade one layer at a time and keep the previous lock file for rollback.
- If a provider version is unavailable from the configured registry or mirror, fix availability rather than disabling verification.

### Wrong state or account

- Stop before any write.
- Confirm the backend configuration, workspace or stack, state lineage, credentials and target account.
- Compare a known resource ID or output with the expected environment. A matching name is not proof of the right account.
- If the wrong state was read only, no recovery is needed beyond correcting the context.
- If the wrong state was written, treat it as an incident: stop other writers, restore from backup or versioning, and reconcile real objects before re-planning.

### Import and move

- Write the resource configuration before or with the import; the follow-up plan must be understood.
- Confirm the import identifier matches the exact object and region or account.
- For a move, confirm the old and new addresses and that both are in the same state.
- Run a plan after the operation; a clean import that proposes replacement is not complete.
- If the object is data-bearing, take a snapshot or verify a restore path before any replacement plan.

### Secret exposure

- Treat the value as disclosed. Rotate or revoke it first.
- Identify every place it was stored: state, plan artifact, CI log, output, ticket or cache.
- Restrict access and shorten retention for the exposed artifact.
- Remove the output or mark the value sensitive, but do not claim that state no longer contains it.
- Review backend encryption, access roles and plan-artifact handling.
- Record the incident and the follow-up control.

### Partial apply

- Do not retry immediately. Inspect state and real objects to learn what was created, changed or destroyed.
- Read the provider error and the resource that failed. A dependency or quota failure can leave later resources uncreated.
- Fix the cause, then re-plan. The new plan should explain the remaining delta.
- If state and reality disagree, reconcile with import, a move or a documented state operation; route state surgery to `terraform-state`.
- Record what could not be verified and the owner of the follow-up.

### Module upgrade

- Pin the current module version and record the last known-good plan.
- Read the changelog for variable, output, provider and address changes.
- Plan in a non-production state or a copy. Look for replacement and address changes, not only new resources.
- Use moved blocks for deliberate renames; do not accept replacement as a side effect.
- Roll back by restoring the pin and lock file if the plan is not understood.

### OpenTofu migration

- Copy configuration and state; never test on the only state.
- Verify provider availability and source addresses, lock-file handling and state or plan encryption.
- Compare `tofu plan` with the Terraform baseline. Explain every difference.
- Update CI, wrappers, policy tools and documentation that call `terraform`.
- Define a cutover and a rollback window. Do not let both tools write the same state.

### IaC is the wrong tool

- If the task is a one-off read, an emergency, a data migration or an unsupported provider gap, say so explicitly.
- Use the direct approved procedure, record the evidence, and codify the durable result later.
- Do not create a permanent module and state for a transient operation.

## Prevention rules

- Pin the CLI in CI and record it in the repository.
- Commit the dependency lock file and review its diffs.
- Keep state remote, encrypted, locked and least-privilege.
- Separate environments and accounts by state and identity.
- Re-plan after any configuration, variable, provider or state change.
- Back up state and verify restore before state operations.
- Treat plan artifacts as sensitive and expire them.
- Review module and provider upgrades as code changes with a rollback pin.
- Record accepted drift exceptions instead of letting them accumulate.

## Sources

Opened 2026-12-08.

- HashiCorp, *Terraform state*, v1.17.x: https://developer.hashicorp.com/terraform/language/state
- HashiCorp, *Provider requirements*, v1.17.x: https://developer.hashicorp.com/terraform/language/providers/requirements
- HashiCorp, *terraform plan command*, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/plan
- HashiCorp, *Import block reference*, v1.17.x: https://developer.hashicorp.com/terraform/language/import
- HashiCorp, *Moved block reference*, v1.17.x: https://developer.hashicorp.com/terraform/language/block/moved
- HashiCorp, *Sensitive data in configuration*, v1.17.x: https://developer.hashicorp.com/terraform/language/state/sensitive-data
- OpenTofu, *State and plan encryption*, v1.13.x: https://opentofu.org/docs/language/state/encryption/
- OpenTofu, *Migrating to OpenTofu from Terraform*, v1.13.x: https://opentofu.org/docs/intro/migration/

Recovery behavior depends on the installed CLI, backend and provider versions. Verify the current documentation before a state or account recovery action.
