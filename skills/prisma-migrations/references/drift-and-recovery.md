# Prisma drift and recovery

## When to load this reference

Load when `schema.prisma`, `_prisma_migrations` and the live database disagree; when a migration failed partway; when someone edited an applied migration or ran SQL by hand; or when a database must be adopted without replaying history. Load [command-matrix](command-matrix.md) for the exact commands and [expand-contract](expand-contract.md) when the fix changes data.

## What drift actually is

Drift means the live database no longer matches the state the migration history says it should have. There are three independent records, and they can disagree in different ways:

| Record | Question it answers |
|---|---|
| `schema.prisma` | What the code expects |
| `prisma/migrations/` | What changes were reviewed and committed |
| `_prisma_migrations` + live catalog | What actually ran and what exists now |

`migrate deploy` compares only migrations to history. It does not compare the live schema, does not detect drift and does not warn about a missing applied migration. `migrate dev` does compare, using the shadow database, and may offer a reset.

## Causes

| Cause | What happened | Detect |
|---|---|---|
| Manual DDL | A hotfix added a column or index directly | `migrate diff --from-url ... --to-schema ...` |
| `db push` in a shared environment | Schema changed without history | No migration folder; status looks clean |
| Edited applied migration | File checksum no longer matches | `migrate status` warning; checksum comparison |
| Deleted or missing migration | History has a row with no file | `migrate status`; folder listing vs table |
| Out-of-order migration | A colleague's migration was applied after a later one | Timestamps and applied order disagree |
| Restored database | Backup predates recent migrations | History rows missing or schema older |
| Failed migration | Row exists with `finished_at` null | `migrate status`; `_prisma_migrations` query |
| Provider-side change | Extension, role or schema altered outside Prisma | Schema diff and catalog inspection |

## Detection

```bash
pnpm prisma migrate status
pnpm prisma migrate diff \
  --from-url "$DATABASE_URL" \
  --to-schema prisma/schema.prisma \
  --script
```

```sql
SELECT migration_name, checksum, started_at, finished_at, rolled_back_at
FROM _prisma_migrations
ORDER BY started_at;

-- Example catalog check: does the expected column exist?
SELECT column_name, is_nullable, data_type
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'User';
```

Read the diff before deciding. A diff that only shows objects Prisma cannot manage may be expected; a diff that shows a missing column or constraint is drift.

## Decision table

| Situation | Safe action | Forbidden action |
|---|---|---|
| Local development drift | Fix the schema, reset the development database, re-apply | Copying the reset habit to shared data |
| Shared staging drift | Capture the diff, reconcile history, baseline or forward-fix | `migrate reset` |
| Production hotfix added an object | Add a reviewed migration that represents it, or baseline it; verify diff is empty | Pretending nothing happened |
| Production missing a migration row | Apply the migration if the change is absent; otherwise `resolve --applied` after verification | Marking applied without checking the schema |
| Applied file was edited | Treat as a new forward migration; repair the checksum record only with a controlled procedure | Editing it again |
| Failed migration | Read the error, repair partial DDL, `resolve --rolled-back`, fix the file, re-apply | Deleting the row and hoping |
| Unknown history | Snapshot, clone, and reconstruct on a copy before touching production | Experimenting on the primary |

## Failed migration recovery

A failed migration has a row with `finished_at` null. `migrate deploy` refuses to continue until it is resolved, which is correct: the database may be partially changed.

1. Read the database error and `_prisma_migrations.logs`. Do not guess.
2. Determine what committed. Some providers roll back the whole migration; MySQL may have committed earlier statements; a concurrent index may exist as invalid.
3. Repair partial state with reviewed SQL. Use `prisma db execute --file` if needed, but remember it does not record history.
4. Mark the failed migration rolled back:

```bash
pnpm prisma migrate resolve --rolled-back 20261207120000_bad_migration
```

5. Correct the migration file if it never applied successfully anywhere, or add a new forward migration if the failed one partially applied and is already shared.
6. Re-apply with `migrate deploy`, then verify status, catalog and data.

Resolve flags:

```bash
pnpm prisma migrate resolve --applied 0_init
pnpm prisma migrate resolve --rolled-back 20261207120000_bad_migration
```

`--applied` records success without running SQL. It is a claim; verify the object state first. `--rolled-back` records that the migration is no longer considered pending-applied; it does not undo anything.

## Hotfix reconciliation

A manual production fix is not automatically wrong. Leaving it unrecorded is.

1. Capture the exact SQL that ran and the object state it produced.
2. Run `migrate diff` from the live database to the schema.
3. If the hotfix should be permanent, add a reviewed migration that produces the same state in every environment, or fold it into a baseline if this is the adoption point.
4. If it should be temporary, write the corrective migration and verify the diff is empty after both run.
5. Confirm `migrate status` and the diff are clean before the next normal deploy.

Do not `resolve --applied` a migration whose SQL never produced the live state. That hides the difference and makes the next generated migration wrong.

## Baselining without replaying history

Use when adopting Prisma Migrate for an existing database with data.

```bash
pnpm prisma migrate diff \
  --from-empty \
  --to-schema prisma/schema.prisma \
  --script > prisma/migrations/0_init/migration.sql

pnpm prisma migrate resolve --applied 0_init
pnpm prisma migrate status
```

The baseline file is documentation and a development-rebuild path. Production skips it because it is already applied. Confirm that the generated SQL matches the live database; otherwise the baseline is a false claim.

## Checksum and history repair

Prisma warns when an applied migration's file changed. The correct response is a new forward migration. Rewriting history is justified only when the file never applied anywhere, or when a controlled replay on a copy proves the new file is equivalent to the applied state. Record the reason, the before/after checksum and who approved it. Never delete applied rows to silence a warning.

## Multi-instance and deployment faults

- Running `migrate deploy` from every replica at boot creates a race. Prisma's advisory lock reduces the damage but still produces failed starts and retries; use one job.
- The advisory lock times out after 10 seconds and is not configurable. If it times out, another runner holds it; wait, inspect, retry.
- If you disable the advisory lock, provide an external lock with the same scope and a longer timeout.
- A migration job that runs after new code starts can fail on a missing column. Expand/contract makes both orders safe.

## Shadow database failures

`migrate dev` needs to create and drop a shadow database. Failures usually mean:

| Error shape | Cause | Fix |
|---|---|---|
| Permission denied to create database | Migration user lacks server-level `CREATEDB` | Grant it on a disposable server, or set `shadowDatabaseUrl` |
| Database already exists / cannot drop | Provider restriction or leftover shadow | Use a dedicated shadow database URL |
| Too many databases | Managed provider quota | One reusable shadow database, cleaned between runs |
| SSL or network restriction | Shadow URL points somewhere unreachable | Use the same network path as the primary |

If generation cannot run in CI, do not silently skip it. Run `migrate diff` against a disposable database and fail the build on an unexpected difference.

## Sources

- Prisma, *Patching and hotfixing* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/patching-and-hotfixing
- Prisma, *Baselining a database* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/baselining
- Prisma, *Migration histories* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate/understanding-prisma-migrate/migration-histories
- Prisma, *Shadow database* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate/understanding-prisma-migrate/shadow-database
- Prisma, *Development and production* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/development-and-production
