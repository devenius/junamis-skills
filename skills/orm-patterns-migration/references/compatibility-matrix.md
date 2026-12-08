# Compatibility matrix

A migration is safe only if every app version running during the deploy works
against every schema state it can see. Write the matrix before writing the
migration.

## The matrix

Columns are schema states, rows are app versions. Each cell says what that
version can do.

| App version | Schema S0 (old) | Schema S1 (expanded) | Schema S2 (switched) | Schema S3 (contracted) |
|---|---|---|---|---|
| v1 (old) | full | must still work | may fail if it reads old shape | fails |
| v2 (new) | must work if rolled back | full | full | full |

Rules:

- During a rolling deploy, v1 and v2 coexist. Every state they can both see
  must be compatible with both.
- Rollback means v2 code may run against S1 again. Ensure S1 is backward
  compatible with v1 too.
- A state is only "done" when no running version depends on the old shape.

## Worked sequences

### Rename a column

```text
S0: col_old
S1: add col_new (nullable); v2 writes both, reads old
S2: backfill col_new; v2 reads new, still writes both
S3: v1 gone; v2 stops writing old; add NOT NULL on new if required
S4: drop col_old
```

Never `ALTER TABLE ... RENAME` in one step during a rolling deploy: one version
will break. If downtime is acceptable, a rename is fine with a maintenance
window.

### Add a required column

```text
S1: add nullable with no default (or a safe constant default)
S2: backfill in batches
S3: add NOT NULL (validate) once all rows are filled
```

A non-null column with no default on a large table can lock or rewrite.

### Change a type (narrowing)

```text
S1: add new column of the target type
S2: dual-write, backfill with validation, read new
S3: enforce constraint
S4: drop old
```

Widening may be in place; narrowing can fail on existing data. Validate all
rows first.

### Add a unique constraint

```text
S1: detect duplicates
S2: clean or merge data (approved)
S3: add the constraint; concurrent build where supported
```

A blind apply fails or blocks.

### Split a table

```text
S1: create the new table
S2: dual-write from the app
S3: backfill from the old table
S4: switch reads
S5: stop writing old
S6: drop old
```

## Data movement

- Backfill in batches keyed by the primary key, idempotent and resumable.
- Separate the DDL transaction from the data transaction.
- Throttle to protect the primary and replicas.
- Record progress so a failed run resumes instead of restarting.

## Multi-service

When several services share a schema:

- one owner per table, recorded;
- changes announced and ordered;
- each service's compatibility window written down;
- no service running auto-sync;
- a single migration job, not one per replica.

## Review prompt

For each migration, answer:

1. Which app versions can run at each schema state?
2. What happens if the deploy is rolled back after S1?
3. What data is lost, and is it backed up?
4. How long does the DDL take, and what does it lock?
5. How is the backfill resumed if it fails?
6. What is verified before S3/S4?
