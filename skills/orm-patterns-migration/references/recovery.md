# Recovery

Failed migrations, drift and lost history. The guiding rule: preserve data,
restore a known state, then move forward with a reviewed migration.

## A failed migration

1. **Stop.** Do not run the next migration or restart the job blindly.
2. **Inspect.** Which statements applied? Is the tool's transaction
   all-or-nothing (many databases with DDL transactional support) or partial
   (implicit commits)?
3. **Check locks.** A failed statement may still hold or queue locks. Find and
   bound the blocking session before doing more.
4. **Check history.** Is the revision marked applied, partially applied or not?
5. **Choose**:
   - if nothing was written: roll back the transaction or repair the history and
     fix the script;
   - if part applied: write a forward-repair migration that makes the schema
     match the intended state idempotently;
   - if data was lost: restore from backup into a separate database and plan a
     controlled recovery.
6. **Verify** schema, data and app behavior before resuming deploys.

Hand-editing the version table is a last resort, recorded and reviewed.

## Drift

Drift is when the live schema differs from migration history or metadata.

Common causes: a hotfix `ALTER`, an out-of-order migration from another branch,
a partially applied migration, a different tool, or manual index creation.

Reconcile by choosing one:

- **Capture the drift**: generate or hand-write a migration that represents the
  manual change, review it, and apply it to other environments.
- **Revert the drift**: if the manual change was wrong, remove it deliberately.
- **Baseline**: if the history is unrecognizable, adopt the current schema as a
  new starting point.

Never generate the next migration while drift is unexplained: the diff will
encode the wrong intent.

## Baselining

Adopting an existing database without replaying all history:

1. Take a backup and confirm it restores.
2. Generate a schema-only dump or use the tool's introspection.
3. Create a single initial migration representing the current schema (or stamp
   the first revision).
4. Mark it applied without executing it, using the tool's stamp/baseline command.
5. Generate the next migration and confirm it is empty (no drift).
6. Commit both the baseline and the record of the decision.

Verify the empty diff before trusting it. If it is not empty, reconcile first.

## Rollback versus forward-fix

- A schema rollback may be possible before data is written.
- After data is written or transformed, a downgrade usually cannot restore it.
- Prefer forward-fix, with the old app compatible with the new schema during
  the window.
- Keep a backup/restore point for every destructive step, and classify the data
  loss.

## Lost or corrupted history

- Restore the migration files from version control.
- Compare the version table to the live schema.
- If they disagree, baseline a known state rather than guessing revisions.
- Document the new history start.

## Post-incident record

```text
What failed: <migration id and statement>
Schema state: <partial/complete>
Data impact: <none/lossy/unknown> + backup reference
Locks: <held/cleared>
History: <repaired/baselined>
Forward-fix: <migration id>
Verified: <checks>
Unverified: <scale, replicas, app versions>
```
