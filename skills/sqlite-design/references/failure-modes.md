# Failure modes

## When to load this reference

Load when diagnosing orphan rows, unexpected comparisons, a failed migration, a lost object after a rebuild, or a schema that passed tests but corrupts data.

## Table

| Failure | Symptom | Cause | Recovery |
|---|---|---|---|
| Foreign keys off | Orphan child rows | `PRAGMA foreign_keys` defaulted to off on that connection | Enable per connection, clean orphans, `foreign_key_check`, add a test insert |
| Affinity surprise | `'123'` matches text but not the integer, or an index is not used | Declared type differs from stored class | `STRICT` tables, explicit `CAST`, bind correctly typed parameters |
| REAL money | Totals off by cents | Binary floating point | Store integer minor units; migrate with a rounded cast |
| Local-time timestamps | Ordering and DST bugs | Stored without zone | Normalize to UTC, document the format, backfill |
| `AUTOINCREMENT` misuse | Extra table and slower writes | Cargo-culted id | Remove unless id reuse is harmful |
| Blind `ALTER TABLE` | "Cannot add a NOT NULL column" or a silently wrong schema | SQLite cannot change type or add most constraints in place | Use the rebuild procedure |
| Rebuild loses objects | Missing index, trigger or view | They were dropped with the old table | Save from `sqlite_master`, recreate, verify |
| Rebuild breaks FKs | `foreign_key_check` reports rows | Foreign keys were not disabled or re-checked | Redo in the documented order |
| Migration without backup | Data gone after a failed step | No verified copy | Stop, restore from backup; never hand-edit the file |
| `foreign_keys` set inside a transaction | Setting appears to do nothing | Documented no-op | Set before `BEGIN` |
| CHECK bypass | Invalid row accepted | Expression evaluates to NULL on a nullable column | Add `NOT NULL` |
| Duplicate "unique" rows | Several rows with the same key | NULLs are distinct under `UNIQUE` | Use a partial unique index or `NOT NULL` |
| Stale statistics | Sudden table scan | `sqlite_stat1` out of date after bulk load | `ANALYZE` / `PRAGMA optimize` |
| Schema drift | App expects a column the file lacks | Two migration tools or a manual edit | One runner, `user_version` check at startup |

## Anti-patterns

- Editing `sqlite_master` with `PRAGMA writable_schema=ON` outside the documented, tested procedure. A syntax error renders the database unreadable.
- Using a hex editor on the file to "change a type".
- Relying on the declared type for validation without `STRICT`.
- Assuming `PRAGMA foreign_keys` is on because the DDL contains `REFERENCES`.
- Running a migration on the only copy of user data.

## Reporting

When a fix depends on unverified facts (an unknown SQLite version on a device, an unmeasured migration time), label it as an assumption and give the exact command that would confirm it. Never claim a migration or check ran when it did not.

## Escalation

If the schema is corrupt or the rebuild failed with data loss risk, stop writes, preserve the file, and move to `sqlite-operations` for integrity checking and recovery rather than improvising further DDL.
