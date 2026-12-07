# Drizzle drift and baselining

## When to load this reference

Load when the TypeScript schema, the migration folder/journal and the live database disagree; when a project used `push` and now needs reviewed migrations; when adopting Drizzle on an existing database; or when a migration failed partway. Load [kit-commands](kit-commands.md) for command and artifact mechanics.

## Three records that can disagree

| Record | Question |
|---|---|
| TypeScript schema | What the code expects |
| `drizzle/*.sql` plus `meta/_journal.json` and snapshots | What was generated, reviewed and ordered |
| Live database plus the log table | What actually ran and what exists |

`generate` compares schema to the latest snapshot, not to the live database. `migrate` compares folder order to the log table, not the live catalog. `push` compares schema to the live database and writes no history. Each comparison can be green while another record is wrong.

## Causes

| Cause | What happened | Detect |
|---|---|---|
| Manual DDL | A hotfix changed the database | Schema diff, `pull`, catalog inspection |
| `push` in a shared environment | Live schema changed with no migration files | No journal entries; `generate` produces a large diff |
| Edited SQL | File no longer matches what ran | Hash mismatch in the log or a failing re-apply |
| Edited snapshot | Next diff is computed from a state that never existed | Unexpected SQL from `generate` |
| Deleted or reordered file | Skip or repeat | Journal order vs log rows vs folder |
| Out-of-order merge | Two branches generated from different bases | Journal timestamps/tags and generated diff |
| Restored database | Log table older or newer than the schema | Log rows vs folder vs catalog |
| Failed migration | Partial DDL and no completed log row | Database error, log table, catalog |

## Detection

```bash
pnpm drizzle-kit check
pnpm drizzle-kit generate --name drift_probe
git diff -- drizzle
```

If `generate` produces a migration when no schema change was intended, the snapshot/history is behind the schema or a file was edited. If it produces nothing while the live database differs, the history is internally consistent but the database drifted.

To compare against the live database, introspect into a branch and diff the TypeScript schema:

```bash
pnpm drizzle-kit pull --config drizzle.compare.config.ts
git diff -- src/schema.ts
```

Do not run `pull` over the working schema without a branch or a backup; it overwrites files.

```sql
-- PostgreSQL: confirm a claimed object really exists
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'orders';

-- Applied count vs folder count
SELECT count(*) FROM drizzle.__drizzle_migrations;
```

## Decision table

| Situation | Safe action | Forbidden action |
|---|---|---|
| Local drift | Fix schema, reset the local database, regenerate | Copying the reset to shared data |
| Shared staging drift | Capture diff, reconcile history, baseline or forward-fix | `push` over the top |
| Production manual DDL | Add a reviewed migration for the same state; verify diff empty | Pretending the history matches |
| Project only used `push` | Baseline the current state, then `generate` forward | Running `migrate` against a database with no baseline |
| Out-of-order files | Restore intended order; regenerate from the correct snapshot | Renaming applied files to sort them |
| Failed apply | Repair partial DDL, reconcile the log entry, re-run the fixed file | Deleting rows and re-running blindly |
| Edited applied SQL | Treat as a new forward migration | Editing it again |

## Baselining an existing database

Drizzle Kit's 0.x line has no `resolve` command equivalent to Prisma's. A baseline is an agreement between four things: the TypeScript schema, the first SQL file, its snapshot/journal entry, and the log row on each existing database.

Procedure:

1. **Introspect on a branch.** Run `drizzle-kit pull` into a separate output or branch and review the generated schema.
2. **Reconcile the model.** Add relations, names and types that introspection missed. Do not proceed until `schema.ts` represents the live database.
3. **Generate a baseline.** With an empty `out` folder, run `drizzle-kit generate --name baseline`. Review the SQL; it should create the current schema from nothing.
4. **Validate the baseline on a copy.** Create an empty database, apply the baseline with `migrate`, and confirm the result matches the existing database (tables, columns, indexes, constraints). A baseline that does not replay is not a baseline.
5. **Record it on existing databases.** Mark the baseline as applied in the log table, or adopt the current state through a deliberate, reviewed `push` and start `generate` after it. The first option requires writing the log row with the same hash/created semantics Drizzle uses; verify the exact table shape for the installed Kit version and rehearse on a copy.
6. **Start forward.** The next `generate` must produce only genuinely new changes. If it reproduces the baseline, the snapshot is wrong.
7. **Verify.** `check`, a clean generate, and a full apply on a fresh database.

| Baseline option | When | Risk |
|---|---|---|
| Generate baseline, mark applied | Existing data must be preserved and history must be complete | Wrong hash/row shape desynchronizes `migrate` |
| `push` current state, then generate | Early adoption, no history yet, team accepts the cutover | The push itself can be destructive; needs review |
| External migration tool owns history | Drizzle is only the schema source | Drizzle `migrate` is not the apply path |

Never baseline by deleting the live schema and replaying. That is a reset, not a baseline.

## Failed migration recovery

A failure can leave the database partially changed. Drizzle has no automatic rollback across dialects.

1. Read the database error and identify the last successful statement.
2. Inspect the catalog: did the table, column or index get created? Is an index invalid?
3. If the migration is transactional on this dialect, the transaction may have rolled back; confirm rather than assume.
4. Repair partial DDL with reviewed SQL. Make the repair idempotent (`IF EXISTS`, `IF NOT EXISTS`) where the dialect supports it.
5. Reconcile the log: if the migration did not record, fix the file and re-run; if it recorded but the schema is incomplete, add a corrective migration instead of editing the recorded file.
6. Verify with `check`, a clean `generate`, and a fresh-database apply.

On MySQL, assume earlier statements in the file committed. Write the repair for the exact statement that failed and everything before it.

## `push` to `migrate` cutover

A project that used `push` has a live schema but no folder that reproduces it.

1. Freeze schema changes.
2. `pull` and reconcile the TypeScript schema.
3. Generate a baseline from an empty folder.
4. Validate the baseline against a copy of production.
5. Reconcile the log on every environment.
6. Switch CI and deployment to `generate` + `migrate`.
7. Remove `push` from production scripts and document why.

If the live schema contains objects Drizzle cannot represent, record them as custom SQL in the baseline and verify they are not dropped by a later diff.

## Journal and snapshot repair

| Symptom | Likely cause | Action |
|---|---|---|
| `generate` re-creates an existing table | Snapshot missing or stale | Restore the snapshot from version control; regenerate |
| `migrate` skips a file | Journal entry missing or order wrong | Restore the journal; do not renumber applied files |
| `migrate` repeats a file | Log row missing or hash mismatch | Compare hash and `created_at`; reconcile deliberately on a copy |
| `check` reports a collision | Two migrations from different bases | Rebase the schema and regenerate; do not merge SQL by hand |
| `up` rewrites many snapshots | Kit format change | Review and test on a disposable database before committing |

## Multi-instance and deployment faults

- Running `migrate` at application startup on every replica races. Drizzle Kit does not guarantee a cross-process lock for you; use one job or an external lock.
- A migration job that runs after new code starts can fail on a missing column. Expand/contract makes both orders safe.
- Long migrations hold connections and locks; run them separately from request-serving pods.
- If a platform runs migrations in a custom resource, verify it runs once per deploy, not once per instance.

## Sources

- Drizzle, *Migrations fundamentals* (accessed 2026-12-07): https://orm.drizzle.team/docs/migrations
- Drizzle, *drizzle-kit generate* (accessed 2026-12-07): https://orm.drizzle.team/docs/drizzle-kit-generate
- Drizzle, *drizzle-kit migrate* (accessed 2026-12-07): https://orm.drizzle.team/docs/drizzle-kit-migrate
- Drizzle, *drizzle-kit pull* (accessed 2026-12-07): https://orm.drizzle.team/docs/drizzle-kit-pull
- Drizzle, *Migrations for teams* (accessed 2026-12-07): https://orm.drizzle.team/docs/kit-migrations-for-teams
- Drizzle, *drizzle-kit up* (accessed 2026-12-07): https://orm.drizzle.team/docs/drizzle-kit-up
