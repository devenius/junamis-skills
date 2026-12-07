# Expand and contract

Use for any breaking schema change where old and new application versions must coexist: rename, drop, type change, `NOT NULL`, tightened constraint or changed meaning.

## The model

```
Release 1  expand    add new structure, keep old, maybe dual-write
Release 2  migrate   new code reads new structure, backfill, verify parity
Release 3  contract  old code is gone, remove old structure
```

"Release" means a deploy after which no instance runs the previous code. On a rolling deploy, that is not the same as "the deploy command finished". Track the last old instance, not the rollout start.

## Compatibility matrix

Before writing a migration, fill this in for every step:

| Step | Old code reads | Old code writes | New code reads | New code writes | Safe? |
|---|---|---|---|---|---|
| Expand | old column | old column | old or new | both / new with fallback | |
| Migrate | old column | old column | new column | new column, fallback to old | |
| Contract | new column | new column | new column | new column | |

If any cell is wrong, the step is not ready. "Safe" means both versions serve correct results for every request, including writes that arrive during the transition.

## Patterns by change

### Add a column

- Add it nullable, or with a default only when the engine does not rewrite the table. Verify on the target version.
- Backfill if the application needs a value immediately; otherwise let new writes populate it.
- Add `NOT NULL` only after the backfill and after old writers supply a value.

### Rename a column

1. Add the new column.
2. Dual-write both, with old code still reading the old column.
3. Backfill new from old in batches.
4. Deploy code that reads the new column and still writes both, or writes new and falls back.
5. Stop writing the old column after all readers switched.
6. Drop the old column in a later release.

Never rename in place while old code runs. Some engines support rename metadata-only and quickly; that solves the lock cost, not the compatibility problem.

### Change a type

1. Add a new column of the target type.
2. Dual-write with an explicit conversion; define rounding, truncation and invalid-value handling.
3. Backfill and compare old and new values.
4. Switch reads, then stop writes to the old column.
5. Drop the old column later.

In-place type changes are acceptable only when the engine proves them metadata-only for the specific conversion and no old code is live. Test on a copy at realistic size.

### Add a constraint

- `NOT NULL`: backfill, then add or validate. Some engines allow a not-valid constraint followed by validation without a long exclusive lock; confirm for the target version.
- Unique: find and resolve duplicates first. Build a unique index concurrently where supported, then attach the constraint if the engine requires a separate step.
- Foreign key: verify orphan rows, add as not-valid where supported, validate, then rely on it.

### Drop a column or table

- Remove all reads first, then all writes, in separate deploys if needed.
- Wait at least one full deploy cycle, including rollback windows, before dropping.
- Take a verified backup or export if the data may be needed; a down migration will not restore it.
- Rename to a quarantine name for a short period if the engine makes recovery expensive; drop later.

### Split or merge tables

Treat as a new structure plus a backfill plus a read switch. Keep both representations consistent during the transition. Define which side is authoritative and how conflicts are resolved.

## Sequencing and deploy mechanics

- Apply expand before new code that depends on it. Apply contract after old code is fully gone.
- Run schema migrations once per database, not per application replica. Use the migration tool's lock or a deployment gate.
- Keep migration steps small and independently deployable. A failed step should be recoverable without redoing everything.
- Feature flags can decouple read switching from deployment, but the flag state is part of the compatibility matrix.
- If the deploy can roll back the application, the schema must support the older code for the whole rollback window. Contract only after that window closes.

## Anti-patterns

- Renaming or dropping in the same release that changes the code.
- Backfilling inside the DDL migration on a large table.
- Adding `NOT NULL` with a default that rewrites the table during peak traffic.
- Treating a successful `migrate` command as proof that old code still works.
- Contracting immediately after the new version is deployed but before old instances drain.
- Using a down migration as the rollback plan for a destructive change.

## Completion evidence

Write the matrix, the ordered commands, the observed timings and locks from rehearsal, and the parity checks. Name the exact release after which contract is safe. If any step cannot be tested, mark it unverified and say why.
