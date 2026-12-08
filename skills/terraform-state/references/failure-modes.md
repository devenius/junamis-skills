# State failure modes

State failures are recovery problems first and configuration problems second. Stop writes, preserve evidence and restore a known-good binding before editing anything.

## When to load this reference

Load when state is missing, corrupt, locked, stale, drifted, moved to the wrong address, written concurrently, migrated to the wrong backend, or suspected of exposing secrets.

## First response

1. Stop every operation that can write the affected state.
2. Record who is running what, the backend, workspace, state lineage and serial if available.
3. Preserve the current artifact and its version history; do not overwrite the only copy.
4. Identify the last known-good state or backup and how it was verified.
5. Choose restore, move back, re-import or re-create. Do not start by deleting state.
6. Re-plan only after the restore or repair, and review the whole plan.

## Failure table

| Failure | Symptom | Immediate action | Recovery |
|---|---|---|---|
| Local state deleted | No file, wrong directory, or one laptop copy | Stop writes; search backups, editor history and other operator copies | Restore the newest verified state; plan; do not import blindly |
| Remote state object deleted | Backend reports missing key | Stop writes; check versioning, soft delete and backend logs | Restore a version; verify with a plan; re-enable retention |
| State corrupted | Parse error, truncated object or failed checksum | Stop; preserve the broken object | Restore from version or backup; compare lineage and serial |
| Concurrent writers | Two applies, unexpected serial or lost updates | Stop both operators | Inspect both records; restore if inconsistent; add CI concurrency control |
| Stale lock | Lock held with no active run | Confirm no writer is alive | `force-unlock` with the lock ID for your own stale lock only |
| Wrong workspace | Plan targets another environment | Stop before apply | Select the correct workspace; re-plan; add an account assertion |
| Wrong account or region | Provider targets an unexpected target | Stop; do not "fix" by applying | Correct credentials, alias or backend; re-plan |
| State points at the wrong address | Plan destroys old and creates new | Preserve a backup; stop | Move back with the reviewed mechanism or restore, then re-plan |
| Object exists outside state | Plan proposes to create a duplicate | Agree ownership first | Import the object, then plan for drift |
| State lists a deleted object | Plan fails on refresh or proposes a recreate | Confirm the object is gone and dependents are safe | Remove the stale binding or re-create deliberately |
| Backend migration interrupted | State partly copied; prompts unanswered | Keep the source backend intact | Back up, restore, retry migration in a window, verify both sides |
| Provider upgrade diff | Large unexplained change after upgrade | Pin back the provider | Read the changelog; test the upgrade in non-production; re-plan |
| Secret in state | Credential visible in state, plan or log | Restrict access; preserve evidence | Rotate the credential, confirm denial, then clean copies |
| Lost encryption key | OpenTofu cannot decrypt state | Stop; locate key backups and custodian | Restore the key or state; without either, recovery is a rebuild decision |
| Partial apply | Some objects exist, state is inconsistent | Do not retry blindly | Inspect state and real objects, fix the cause, re-plan |

## Drift is not a failure by itself

Drift is evidence that the real object and the recorded or declared state diverged. Classify before acting:

- **Normalization:** the provider returns a different representation. Align configuration or pin the provider; do not replace.
- **Intentional manual change:** codify it or record an exception; keep the working object until the code lands.
- **Unmanaged object:** agree ownership and import; check for duplicates and cost.
- **Stale binding:** confirm the object is gone, then remove or re-create.
- **Wrong target:** workspace, provider alias or credentials are wrong; correct the target, not the state.
- **Unauthorized change:** identity, network or encryption changed outside the process; treat it as a security event.

A refresh-only plan updates state and outputs to match remote objects. It does not change infrastructure. Use it to gather evidence, then decide separately whether to change code or the object.

## Lock recovery

- A lock is a safety mechanism. Removing it does not make the underlying operation safe.
- Find the lock holder from CI, the backend or the operator. Wait for it to finish or fail.
- `force-unlock` requires the lock ID and is intended for your own stale lock after automatic unlock failed.
- After unlocking, inspect state and run a plan before allowing a writer.
- Add a concurrency group to CI so two pipelines cannot target the same state.

## Migration recovery

- Keep the source backend readable and versioned until the destination has been observed.
- Record the workspace list before and after; a partial copy can silently omit a workspace.
- Compare a post-migration plan with the last pre-migration plan.
- If migration fails, restore the source configuration and state; do not push a partial state over a good one.
- For OpenTofu, verify the installed release's init and encryption behavior before retrying.

## Reporting a blocked recovery

State what is missing, why it blocks, what remains at risk and which decision or access would unblock it. Do not claim a restore, import or plan succeeded unless the user ran it and the output was reviewed. Never include state values or credentials in the report.

## Sources

- HashiCorp, Terraform state, locking, `force-unlock`, import, `moved`, `removed` and recovery overview, v1.17.x: https://developer.hashicorp.com/terraform/language/state and https://developer.hashicorp.com/terraform/cli/state — accessed 2026-12-08.
- HashiCorp, Terraform `state mv` warning and dry-run, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/state/mv — accessed 2026-12-08.
- HashiCorp, Terraform `plan` refresh modes and saved-plan sensitivity, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/plan — accessed 2026-12-08.
- OpenTofu, state backends and encryption, v1.13.x: https://opentofu.org/docs/language/state/backends/ and https://opentofu.org/docs/language/state/encryption/ — accessed 2026-12-08.
