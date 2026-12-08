# Migration and recovery

A migration is a change to what a plan means, not just to what it creates. Treat imports, moves, backend changes and provider upgrades as separate changes with their own evidence.

## When to load this reference

Load when an import, address move, backend migration, provider major upgrade or partial apply is in scope, or when someone asks for a rollback after a failed apply.

## Migration table

| Migration | Previewable? | Main risk | Required evidence |
|---|---|---|---|
| `import` block | Yes, in a plan | Configuration mismatch, duplicate address | Import plan, post-import plan, object ID and owner |
| CLI `import` | No, writes state | Wrong ID, wrong account, no configuration | State backup, target confirmation, post-import plan |
| `moved` block | Yes, in a plan | Old address still planned for destroy | Plan at new address, no old-address destroy |
| `removed` block | Yes, in a plan | Accidental destroy when `destroy = true` | Handoff owner or deletion approval |
| Backend migration | Partly | Partial copy, missing workspace, stale plan | Backup, workspace inventory, post-migration plan |
| Provider major upgrade | Yes, after state upgrade | Schema changes, replacement, behavior change | Changelog review, lower-environment plan, production plan |
| Module source/version change | Yes, after init | Address changes, new resources, input/output break | Module tests, init record, plan |
| State move (`state mv`) | Dry-run only | Wrong address, concurrent plan | Backup, window, post-move plan |

## Import review

1. Confirm the object ID from the provider, not from a name guess.
2. Confirm the target address and resource type.
3. Confirm the account, region and provider configuration used for import.
4. Write or generate configuration and review it.
5. Plan after import. A clean plan is ideal; an understood plan is acceptable; an unexplained replacement is not.
6. Confirm one object maps to one address in the whole estate.
7. Keep the pre-import state backup until the observation window closes.

## Move review

- A `moved` block changes the address interpretation during plan. Confirm the old address is not also planned for destroy.
- Keep the block until every workspace and environment has applied the new configuration.
- For `state mv`, use `-dry-run` first, then a coordination window so nobody plans against the old address.
- Moving a resource across types or providers is not a rename. Design the data and identity migration separately.
- A module move can change provider inheritance; check that the destination module receives the intended provider configuration.

## Backend migration review

The review gates are: a restorable state backup or version, a recorded workspace list and state lineage, a change window with no concurrent plans, verification of the destination inventory, a destination plan compared with the last source plan, source readability until the rollback window closes, and updated CI credentials and access policy. Do not migrate a backend and change resource configuration in the same change.

The mechanics of `init -migrate-state`, `-reconfigure`, `-force-copy`, backend configuration and workspace selection belong to `terraform-state`; this skill reviews and approves the change.

## Provider upgrade review

- Read the provider changelog and upgrade guide for the target version.
- Upgrade the lock file deliberately; commit it.
- Run `init -upgrade` in a lower environment and review the resulting plan.
- Watch for schema version changes, deprecated attributes, new defaults and forced replacement.
- Test the upgrade path from the version actually deployed, not only from the latest.
- Keep the previous lock file until the production plan is understood.

## Partial apply

Terraform and OpenTofu do not automatically roll back a failed apply. They update state with what succeeded, unlock and exit. The result can be a mix of old, new and partially configured objects.

Response:

1. Stop; do not rerun the same apply.
2. Inspect the state and the real objects for the failed addresses and their dependents.
3. Identify what was created, changed, destroyed or left unknown.
4. Fix the cause: quota, permission, validation, provider bug or dependency.
5. Re-plan from the current configuration and state; review the whole plan, not only the failed resource.
6. If the result is unsafe, use the documented restore or forward-fix path.
7. Record the partial state and the evidence.

## Rollback limits

| Change | Reversible by reverting code? | Real recovery |
|---|---|---|
| Stateless compute or configuration | Usually, by re-apply | Re-apply the previous configuration; watch capacity |
| Replaced stateful resource | No | Snapshot, replica, export or rebuild with data restore |
| Deleted object | No | Backup, versioning, provider soft delete or restore |
| Renamed identity or released IP | No | Recreate and update dependents; propagation delay |
| Schema migration | No | Database migration or restore, owned by `database-migrations` |
| DNS or certificate change | Partly | TTL, cache and reissue; plan the overlap |
| IAM or network change | Usually, by re-apply | Re-apply, then verify access and exposure |
| Module or provider upgrade | Usually, by pinning back | Pin back, re-init, re-plan; state schema may not downgrade |

"Rollback" is a forward change with its own plan, approval and risk. A revert that destroys newly created resources is not automatically safe.

## Evidence to retain

- Pre-change state backup and version identifier.
- Plan artifact or a redacted summary.
- Migration command and output summary.
- Post-change plan and verification results.
- The list of irreversible or unverified effects.
- Approver, operator, window and observation outcome.

## Sources

- HashiCorp, Terraform import, `moved`, `removed`, state and init migration, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/import, https://developer.hashicorp.com/terraform/language/block/moved, https://developer.hashicorp.com/terraform/language/block/removed and https://developer.hashicorp.com/terraform/cli/commands/init — accessed 2026-12-08.
- HashiCorp, Terraform apply and partial-apply behavior, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/apply — accessed 2026-12-08.
- HashiCorp, Terraform plan `-generate-config-out` and refresh behavior, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/plan — accessed 2026-12-08.
- OpenTofu, import, state and backends, v1.13.x: https://opentofu.org/docs/language/import/ and https://opentofu.org/docs/language/state/backends/ — accessed 2026-12-08.
