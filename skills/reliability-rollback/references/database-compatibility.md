# Database compatibility

Use this reference whenever migrations have run since the target release. Code rollback is only safe when the old code can operate against the current schema and data.

## 1. Core rule

The schema is shared state with its own lifetime. A deploy and its migrations are not one reversible unit. Ask two separate questions:

1. Can the target code run against the current schema?
2. Can the target code correctly read and write the data produced since the deploy?

If either answer is no, a code rollback is unsafe. Choose a forward fix, or a restore with its data loss.

## 2. Expand/contract

The pattern that makes rollback possible:

1. **Expand** — add the new column, table or index in a backward-compatible way. Old and new code both work.
2. **Migrate** — dual-write or backfill, then switch reads.
3. **Contract** — remove the old shape only after no deployed version reads it.

A rollback is safe while the system is in expand or migrate. It stops being safe after contract, because the old code expects a shape that no longer exists.

## 3. Compatibility matrix

Check each migration applied since the target release:

| Change | Old code can run? | Notes |
|---|---|---|
| Add nullable column | Usually yes | Old code ignores it |
| Add column with default and not-null | Usually yes | Check write path and lock behaviour |
| Add index concurrently | Yes | Verify the platform supports it without blocking |
| Create new table | Yes | Old code does not use it |
| Add enum value | Usually yes | Old code must not reject unknown values |
| Rename column with a compatibility view | Yes | Verify the view is still in place |
| Rename column without a view | No | Old code references a missing name |
| Drop column | No | Old code fails on read or write |
| Narrow a type or add a constraint | Often no | Existing rows and old writes may violate it |
| Change primary key or identity strategy | Usually no | Old code may mint conflicting keys |
| Data backfill into a new shape | Depends | Old code may write only the old shape; new rows diverge |
| Change a serialized event or file format | No, if old code parses it | Check consumers, not only the database |

The matrix is a prompt, not an oracle. Verify against the actual migration files and the target code's queries.

## 4. Data written after the deploy

Even with a compatible schema, the old code may not understand new data:

- **New enum or status values** — old code may treat them as invalid and fail or skip.
- **New nullable columns** — old code may write rows that leave them empty, breaking a new consumer if it stays deployed.
- **Dual-written fields** — old code updates one side only; the two diverge after the rollback.
- **Changed units or semantics** — a field now stores milliseconds instead of seconds; old code misreads it silently.
- **Soft deletes or tombstones** — old code may resurrect rows the new version hid.
- **Event and message shapes** — queued messages produced by the new version may be unreadable by the old consumer.

List each category that applies, with an example row or message and the consequence. "No data loss" is only valid after this check.

## 5. Down migrations

A down migration is a schema change with its own risk. Run it only when all hold:

- the plan marks that specific migration reversible;
- the reversal is tested against a copy with representative data;
- the data loss is stated and accepted by the data owner;
- no deployed version depends on the new shape;
- the operation's lock and duration are acceptable for the traffic level.

Many "down" migrations drop the column or table that holds the new data. That is data destruction, not a reversal.

If any condition fails, leave the schema forward. Old code that is compatible with the expanded schema does not need the schema reverted.

## 6. Locks and duration

- Some schema changes take an exclusive lock; on a large table, that is an outage.
- Prefer online or concurrent operations where the platform provides them, and check the version's behaviour.
- A down migration during an incident competes with the recovery for locks and I/O. Treat it as a separate gated action, never an automatic part of the rollback.
- Measure on a copy when the table is large; do not discover the duration in production.

## 7. Decision tree

```
Migrations since target?
├─ No → code rollback is schema-safe; check data and config.
└─ Yes
   ├─ All changes expand-only and old code compatible?
   │   ├─ Yes → roll back code, leave schema forward, verify old code reads new data.
   │   └─ No  → do not roll back code.
   │            ├─ Forward fix possible soon? → forward fix.
   │            └─ No → restore from backup; state RPO and lost writes.
   └─ Contract step already applied?
       ├─ Yes → old code incompatible; forward fix or restore.
       └─ No  → apply the compatibility check above.
```

## 8. If a rollback already broke compatibility

Symptoms: errors on a column or type, missing data, silent misinterpretation, failed writes.

1. Stop further steps.
2. Capture the error and the failing query or code path.
3. Decide: roll forward to the new artifact again (usually fastest), or restore.
4. Record the data written while the incompatible version ran; it may need repair.
5. Add the missing check to the plan so the next rollback does not repeat it.

Do not run ad-hoc data edits to make the old code work. That is how a compatibility problem becomes a corruption problem.
