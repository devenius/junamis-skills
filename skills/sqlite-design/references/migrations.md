# Migrations

## When to load this reference

Load when versioning an SQLite schema, writing a migration runner, changing a column type or constraint on existing data, or recovering from a failed migration.

## Versioning with `user_version`

`PRAGMA user_version` is a 32-bit integer stored in the database header and free for the application to use. Keep it as the schema version and apply ordered, idempotent steps:

```sql
PRAGMA user_version;              -- read current version, e.g. 3

BEGIN IMMEDIATE;
-- step 4: additive DDL and data fixes
PRAGMA user_version = 4;
COMMIT;
```

Rules:

- One runner, ordered steps, each step applied once. Applied migrations are immutable; fix forward.
- Wrap each step in `BEGIN IMMEDIATE` so the write lock is taken up front.
- Prefer additive changes (new column, new table, backfill) so old and new app versions can coexist.
- Back up before any step that rewrites a table; hand off to `sqlite-operations` for a consistent backup and verify it restores.
- Use `PRAGMA application_id` to identify the database so a runner cannot migrate the wrong file.
- Rehearse on a copy of real data: apply up, down where supported, then up again.

## What `ALTER TABLE` can and cannot do

Supported directly:

- `RENAME TO` (table) and `RENAME COLUMN`.
- `ADD COLUMN` with restrictions: no `PRIMARY KEY`/`UNIQUE`; no non-constant default; a `NOT NULL` column needs a non-NULL default; a `REFERENCES` column needs a NULL default when foreign keys are on; no stored generated column.
- `DROP COLUMN` (newer versions) only when the column is not a primary key, not unique, not indexed, not referenced by a partial index, CHECK, foreign key, generated column, trigger or view.
- `ALTER COLUMN ... SET/DROP NOT NULL` since 3.53.0 (2026-04-09). Check the version; older libraries need a rebuild.

Not supported: changing a column's type, adding or removing a `PRIMARY KEY` or `UNIQUE` constraint, reordering columns, or adding a `CHECK`/`FOREIGN KEY` in place. Use the rebuild.

## The table-rebuild procedure

The official 12-step procedure (`ALTER TABLE` documentation, section "Making Other Kinds Of Table Schema Changes"):

1. If foreign keys are enabled, `PRAGMA foreign_keys=OFF;`.
2. `BEGIN;`.
3. Save the DDL of associated indexes, triggers and views: `SELECT type, sql FROM sqlite_master WHERE tbl_name='X';`.
4. `CREATE TABLE new_X (...)` with the desired definition.
5. Copy and transform data: `INSERT INTO new_X (cols) SELECT ... FROM X;`.
6. `DROP TABLE X;`.
7. `ALTER TABLE new_X RENAME TO X;`.
8. Recreate indexes, triggers and views.
9. Recreate or fix views that reference X.
10. If foreign keys were originally on, `PRAGMA foreign_key_check;`.
11. `COMMIT;`.
12. `PRAGMA foreign_keys=ON;`.

Create the new table under a temporary name and rename it into place at the end. The reverse order (rename the old table first, then create the new one) can corrupt references in triggers, views and foreign keys on versions with the enhanced rename behavior (3.25.0+).

Notes:

- Foreign keys cannot be toggled inside a transaction, which is why steps 1 and 12 bracket it.
- Do not skip step 10: a rebuild can silently break references.
- `PRAGMA legacy_alter_table` changes rename behavior; do not flip it casually during a rebuild.

## Data transformation

- Clean data before tightening a constraint: update invalid rows, decide whether to coerce, null or delete, and record the count.
- Use `INSERT INTO ... SELECT` with explicit casts rather than relying on affinity.
- Batch very large tables so the write lock is not held for the whole copy; but the rebuild still needs one transaction per batch strategy, which complicates atomicity. For embedded apps, a single short transaction is usually fine.

## Testing

1. Copy a real database.
2. Record `PRAGMA user_version`, `foreign_key_check` and `integrity_check`.
3. Apply migrations up; run the app's smoke queries.
4. Apply down if the runner supports it; then up again.
5. Run `integrity_check`, `foreign_key_check`, and adversarial inserts.
6. Measure duration to bound the lock hold.

## Checklist

- `user_version` incremented exactly once per step.
- Backup verified before any rebuild.
- Dependent objects saved and recreated.
- Foreign keys handled outside the transaction.
- Rehearsed on real data; checks pass; rollback limits stated.
