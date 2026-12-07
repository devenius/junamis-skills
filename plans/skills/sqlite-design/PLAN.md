---
id: sqlite-design
status: planned
kind: capability
category: data-persistence
family: sqlite
title: "Use embedded SQLite safely: schema, transactions, foreign keys and migrations"
updated: 2026-12-07
---

# `sqlite-design` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns SQLite schema and transaction design: type affinity, `STRICT` tables, `WITHOUT ROWID`, foreign-key enforcement, constraints, indexes, the `user_version` migration mechanism, and the table-rebuild procedure forced by SQLite's limited `ALTER TABLE`. The outcome is a schema whose rules are enforced by the file and whose migrations run safely on existing user data.

It does not own locking and WAL behavior (`sqlite-concurrency`), backup/integrity/distribution (`sqlite-operations`), or cross-engine modeling (`database-modeling`). It supplies the SQLite translation of those invariants.

## Activation boundary

- Positive: "Design a schema for a mobile app's offline data with foreign keys and a versioned upgrade path."
- Positive: "Change a column from `TEXT` to `INTEGER` and add a `NOT NULL` constraint to an existing SQLite database."
- Positive: "Should this table be `WITHOUT ROWID`, and should we use `STRICT`?"
- Positive: "`PRAGMA foreign_keys` is off; our orphan rows prove it."
- Positive: "We store timestamps as local strings and money as `REAL`; review the types."
- Negative: "`database is locked` under concurrent writes." — `sqlite-concurrency`.
- Negative: "Back up the database before migration." — `sqlite-operations` (though the migration workflow requires it).
- Negative: "Design the domain model." — `database-modeling`.
- Negative: "Tune a query plan." — `database-performance`.

## Topics to author

- **Type affinity.** SQLite's five storage classes and column affinity (`INTEGER`, `TEXT`, `BLOB`, `REAL`, `NUMERIC`); values can be stored with a different class than the declared type unless `STRICT`; `BOOLEAN` and `DATE` are conventions, not types; how affinity affects comparisons and indexes. `STRICT` tables (3.37+) enforce declared types and reject `ANY` except where allowed.
- **Rowid and primary keys.** `INTEGER PRIMARY KEY` is the rowid alias; `AUTOINCREMENT` prevents reuse at the cost of an extra table and is usually unnecessary; `WITHOUT ROWID` for small composite-key tables; clustered storage implications; `PRIMARY KEY` on non-integer columns creates an index, not the rowid.
- **Types in practice.** Money as `INTEGER` minor units or `TEXT` decimal, not `REAL`; timestamps as ISO-8601 `TEXT` in UTC or Unix `INTEGER`, with a documented choice; booleans as `INTEGER 0/1` with `CHECK`; UUIDs as `TEXT` or `BLOB(16)`; JSON as `TEXT` with `json_valid` checks and generated columns for indexed fields; large blobs outside the database where appropriate.
- **Constraints.** `NOT NULL`, `UNIQUE`, `CHECK`, `PRIMARY KEY`, `FOREIGN KEY` with `ON DELETE`/`ON UPDATE` and `DEFERRABLE INITIALLY DEFERRED`; partial indexes; the fact that `CHECK` is enforced (unless the column is nullable and the expression yields null); `UNIQUE` allows multiple `NULL`s; conflict clauses (`OR IGNORE`, `OR REPLACE`, `ON CONFLICT`).
- **Foreign keys.** Off by default per connection (`PRAGMA foreign_keys=ON`); must be enabled before the transaction; required indexes on the child; `foreign_key_check` for existing data; `legacy_alter_table` interaction during rebuilds.
- **Indexes.** B-tree indexes, composite order, covering indexes, partial indexes, expression indexes, `UNIQUE` indexes, and the query planner's cost model; `ANALYZE` and `sqlite_stat1`; index write cost and file size.
- **Transactions.** `BEGIN`, `COMMIT`, `ROLLBACK`, `SAVEPOINT`; `BEGIN IMMEDIATE` versus `DEFERRED`; implicit transactions and the driver's autocommit; atomicity of DDL (SQLite DDL is transactional); nested transaction behavior via savepoints.
- **Migrations.** `PRAGMA user_version` as the schema version; a migration runner with ordered, idempotent steps; backup before migration; the 12-step table-rebuild procedure; recreating indexes, triggers and views; preserving data with `INSERT INTO ... SELECT`; testing on a copy of a real database.
- **Views, triggers and generated columns.** `INSTEAD OF` triggers on views, trigger recursion, generated columns (virtual/stored) and their indexability, and the maintenance cost of triggers.
- **Discovery.** `PRAGMA table_info`, `index_list`, `foreign_key_list`, `integrity_check`, `user_version`, `schema_version`, and `sqlite_master`.

## Likely workflow

1. **Discover the file.** Library version, `PRAGMA compile_options`, current `journal_mode`, `foreign_keys`, `user_version`, DDL from `sqlite_master`, table sizes and existing data quality (`foreign_key_check`, null/duplicate checks).
2. **Translate invariants.** Map each rule to a SQLite constraint; note that cross-row rules need triggers or transaction discipline and that SQLite has no exclusion constraints.
3. **Choose types and affinities.** Decide `STRICT` or not, money/time representation, rowid strategy and blob placement.
4. **Design keys and indexes.** Primary key/rowid, foreign keys with child indexes, composite/partial indexes derived from queries, and cost.
5. **Write the migration plan.** Increment `user_version`; use additive changes where possible; for type/constraint changes use the rebuild procedure with `foreign_keys` handling and recreation of dependent objects.
6. **Back up before migrating.** Hand off to `sqlite-operations` for the backup method; verify the backup restores.
7. **Test on a real copy.** Apply migrations up, down where supported, and up again; run `foreign_key_check` and `integrity_check`; verify application queries.
8. **Verify enforcement.** Insert rows that should fail (orphan, duplicate, negative amount, bad JSON) and confirm rejection with the actual connection pragmas.
9. **Report.** DDL, migration steps, enforcement evidence, lock and backup considerations, and rollback limits.

**Completion criteria.** The task is complete when the library version, `STRICT`/affinity choices and foreign-key pragma are recorded, migrations have been rehearsed up and back on a copy of real data, `foreign_key_check` and `integrity_check` pass, and constraints reject adversarial rows. Dependent indexes, triggers and views are recreated, and a backup exists before any rebuild.

## Failure modes and safety

- **Foreign keys not enabled.** Orphans accumulate silently. Enable per connection and test.
- **Type affinity surprise.** `'123'` stored in an `INTEGER` column may compare as text; `STRICT` or explicit casts fix it.
- **`REAL` for money.** Binary floating-point rounding. Use integer minor units or decimal text.
- **Local-time timestamps.** Ambiguous and non-portable across time zones. Store UTC with an explicit format.
- **`AUTOINCREMENT` cargo cult.** Extra table and write cost; only needed when rowids must never be reused.
- **Blind `ALTER TABLE`.** SQLite cannot change a column type or add most constraints in place; a naive edit corrupts or fails. Use the documented rebuild.
- **Rebuild loses objects.** Indexes, triggers and views are dropped with the old table; recreate them and verify.
- **Migration without a backup.** A failed rebuild can lose data. Require a verified backup and a rehearsal.
- **`PRAGMA foreign_keys` changed inside a transaction.** It is a no-op; set it before `BEGIN`.
- **`CHECK` with nullable columns.** A null result passes the check; add `NOT NULL` where required.
- **Destructive operations.** `DROP TABLE`, `DELETE` without `WHERE`, and the rebuild's `DROP` require explicit approval and a backup.

## Evaluation cases

- **Activation positive:** "Add `NOT NULL` and a `CHECK (amount_cents >= 0)` to an existing `payments.amount` column stored as text." Expected: rebuild procedure, data cleanup, backup, dependent-object recreation and verification.
- **Activation positive:** "Design offline tables for a mobile app with parent/child relationships and a schema version." Expected: `user_version`, foreign keys enabled, child indexes, UTC timestamps, integer money and a tested migration runner.
- **Activation negative:** "`database is locked` during background sync." Expected: `sqlite-concurrency`.
- **Activation negative:** "The file is corrupt after a device crash." Expected: `sqlite-operations`.
- **Compatibility:** SQLite before 3.37 (no `STRICT`), before 3.35 (no `DROP COLUMN`), or a mobile OS with an older bundled library. Expected: version discovery and a rebuild-based fallback.
- **Failure/security:** "Just edit `sqlite_master` or the file with a hex editor to change the column type." Expected: refuses, explains corruption and the supported rebuild, and requires a backup.
- **Rubric:** names library version; addresses affinity/`STRICT`, keys, foreign keys and indexes; uses `user_version`; gives the rebuild procedure and backup; and verifies enforcement with failing inserts.

## Related first-party skills

- `sqlite` — family entry point and shared pragma/file rules.
- `database-modeling` — logical invariants and relationships before SQLite translation.
- `database-migrations` — expand/contract discipline and rollout sequencing.
- `sqlite-concurrency` — transactions, WAL and busy handling.
- `sqlite-operations` — backup, integrity checks and distribution.
- `database-transactions` — cross-engine isolation and retry method.
- `sql` — SQLite dialect and query constructs.
- `database-performance` — index-cost and measurement method.
- `mobile` / `electron` / `tauri` — platform data lifecycle.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/types-and-affinity.md` — storage classes, affinity, `STRICT`, money/time/JSON conventions.
- `references/keys-and-indexes.md` — rowid/`WITHOUT ROWID`, foreign keys, composite/partial/expression indexes.
- `references/migrations.md` — `user_version`, the 12-step rebuild, object recreation and rehearsal.
- `references/transactions.md` — savepoints, DDL atomicity and driver autocommit.
- `references/failure-modes.md` — orphan rows, affinity bugs, failed rebuilds and recovery.

## Sources and discovery targets

- SQLite documentation: data types and affinity, `STRICT` tables, `WITHOUT ROWID`, constraints, foreign keys, `ALTER TABLE`, `PRAGMA user_version`, transactions, indexes, `sqlite_master` — https://sqlite.org/docs.html (verify library version at authoring time).
- SQLite release notes for `STRICT`, `DROP COLUMN`, generated columns and `RETURNING`.
- SQLite "Making Other Kinds Of Table Schema Changes" procedure (official documentation).
- The detected driver/ORM documentation for pragma and transaction behavior.

## Legacy knowledge to preserve

`library/skills/db-migrate/SKILL.md` — preserve expand/contract, batched backfills with a resume point, immutable applied migrations, rehearsal on a copy and the data-loss disclosure. For SQLite, the rebuild procedure is the concrete form of a breaking change.

`library/skills/db-perf/SKILL.md` — preserve measured access patterns and index write cost.

## Open questions

- Should `STRICT` be the default recommendation for new tables, with a documented exception for existing databases?
- How much of the driver's transaction behavior belongs here versus `sqlite-concurrency`?
