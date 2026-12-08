# Reviewing generated SQL

Generation diffs entity metadata against the connected database. It knows structure, not intent. Read every statement of `up` and `down` before approving.

## Destructive patterns to catch

| Generated shape | Why it is dangerous | What to do |
|---|---|---|
| `DROP COLUMN` + `ADD COLUMN` | Probably a rename; data is lost | Rewrite as `ALTER TABLE … RENAME COLUMN` (or expand-contract) and preserve data |
| `ALTER COLUMN … TYPE` | May rewrite the table and truncate/round values | Verify cast, backup, test on a copy; use a new column + backfill if lossy |
| `SET NOT NULL` | Fails on existing NULLs; may scan the table | Backfill first, add a check constraint, then validate |
| `DROP TABLE` | Entity removed or renamed | Confirm intent and dependencies |
| `DROP INDEX` / index rename | Silent performance regression | Recreate deliberately; use concurrent builds |
| `ADD COLUMN … NOT NULL` without default | Fails on populated tables | Add nullable/defaulted, backfill, enforce later |
| FK action change | Changes deletion behavior | Confirm with domain rules |
| Enum type change | Postgres cannot remove values easily; MySQL rewrites | Plan a compatibility migration |

## Rename detection

TypeORM cannot know that `name` became `displayName`. Always check for a paired drop/add in the same table and confirm with the author. If it was a rename:

```sql
ALTER TABLE "user" RENAME COLUMN "name" TO "displayName";
```

Cross-check the `down` method too; a generated down may also be lossy.

## What to verify statement by statement

- Table and column names, schema, quoting and case.
- Order of operations: create table before FK, data copy before NOT NULL, drop after switch.
- Defaults and nullability match the domain.
- Index names, columns, uniqueness and method.
- Foreign keys with intended `ON DELETE`/`ON UPDATE`.
- No unrelated tables (drift or the wrong database).
- The `down` is honest: it reverses DDL, not data.

## Schema drift

```bash
pnpm exec typeorm schema:log -d src/data-source.ts
```

Causes of drift:

- manual DDL or hotfixes;
- `synchronize` in one environment;
- out-of-order or edited applied migrations;
- entity edits without a migration;
- a different database than expected.

Reconcile deliberately: decide which side is correct, write a migration, and re-check until `schema:log` is empty. Do not blindly generate a migration from a drifted database.

## Data migrations

Keep DDL and data movement separate when possible:

- DDL migration: add the column/table/index.
- Backfill migration or job: batched, idempotent, resumable.
- Enforcement migration: constraints and NOT NULL after validation.

If data and DDL must share a migration, bound the row count and lock time; otherwise split it.

## Review record

For each migration record: purpose, generated SQL (or a diff), transaction mode, estimated locks/rewrite, backup, test evidence, rollback or forward-fix, and approvals.
