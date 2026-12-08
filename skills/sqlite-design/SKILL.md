---
name: sqlite-design
description: "Use for SQLite schema and data-integrity design: type affinity and STRICT tables, rowid versus WITHOUT ROWID keys, foreign keys that are actually enforced, CHECK/UNIQUE constraints, composite and partial indexes, JSON and FTS columns, generated columns, transaction and savepoint boundaries, and versioned migrations using PRAGMA user_version plus the table-rebuild procedure. Discovers the library version and current schema before proposing DDL."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: sqlite
  category: data-persistence
  kind: capability
---

# SQLite design

## Purpose and activation

Own SQLite schema and transaction design so that the database file itself enforces the application's invariants, and so that changes to an existing file run safely on real user data. SQLite has unusual typing (affinity, not strict types), a limited `ALTER TABLE`, per-connection foreign keys, and a single-writer transaction model. This skill translates a logical model into DDL and a migration path that respect those facts.

Activate when:

- designing tables for a mobile, desktop or embedded app, including keys and relationships;
- changing a type, adding `NOT NULL` or a `CHECK`, or renaming a column on an existing database;
- deciding between `STRICT` and ordinary tables, or between rowid and `WITHOUT ROWID`;
- foreign keys appear not to be enforced, or orphan rows exist;
- reviewing how money, timestamps, booleans, UUIDs or JSON are stored;
- writing or reviewing a `user_version` migration runner or a table rebuild;
- an index is proposed for a known query and its cost must be weighed.

Do not activate for lock contention, WAL growth or durability (that is `sqlite-concurrency`), or for backup, integrity, vacuum and distribution (that is `sqlite-operations`), though a migration workflow may require a backup first.

## When not to use

| Concern | Use instead |
|---|---|
| `database is locked`, busy timeouts, WAL sizing | `sqlite-concurrency` |
| Backup, restore, integrity check, vacuum, shipping the file | `sqlite-operations` |
| The logical domain model before SQLite translation | `database-modeling` |
| Rollout sequencing across app versions | `database-migrations` |
| Isolation levels and retry across engines | `database-transactions` |
| A slow query with a measured plan | `database-performance` |
| Portable SQL syntax | `sql` |
| Encryption, file permissions or key management | `database-security` |

## Project discovery

| Area | Evidence to collect |
|---|---|
| Library version | `sqlite_version()` and `PRAGMA compile_options`; mobile/runtime bundles may be old. |
| Current DDL | `SELECT type, name, sql FROM sqlite_master ORDER BY type, name;` |
| Table shapes | `PRAGMA table_info(t)`, `PRAGMA index_list(t)`, `PRAGMA foreign_key_list(t)`. |
| Schema version | `PRAGMA user_version;` and `PRAGMA schema_version;`. |
| Constraints in force | `PRAGMA foreign_keys;` on the actual connection; `PRAGMA foreign_key_check;`. |
| Data quality | Null counts, duplicate keys, orphan rows, invalid JSON, out-of-range amounts, mixed timestamp formats. |
| Sizes | `PRAGMA page_count`, `PRAGMA page_size`, `PRAGMA freelist_count`; rows per table. |
| Journal mode | `PRAGMA journal_mode;` because it affects DDL and `VACUUM`. |
| Access patterns | The real queries that drive indexes; write rate and transaction duration. |
| Migration tooling | Runner, ordering, immutability of applied steps, backup step, how app versions coexist. |
| Acceptance | The observable result: constraints reject bad rows, migration preserves data, `integrity_check` passes. |

```sql
SELECT sqlite_version();
PRAGMA foreign_keys;
PRAGMA user_version;
SELECT name, sql FROM sqlite_master WHERE type='table';
PRAGMA foreign_key_check;
PRAGMA integrity_check;
```

## Workflow

1. **Discover the file.** Version, pragmas, DDL, data quality and sizes. Treat existing data as untrusted.
2. **Translate invariants.** Map each rule to a constraint. Cross-row rules need triggers or transaction discipline; SQLite has no exclusion constraints.
3. **Choose types and affinities.** Decide `STRICT` or not, money and time representation, rowid strategy and where blobs live.
4. **Design keys and indexes.** Primary key/rowid, foreign keys with child indexes, composite and partial indexes derived from real queries.
5. **Write the migration plan.** Increment `user_version`; prefer additive changes; for type or constraint changes use the rebuild procedure and recreate dependent objects.
6. **Back up first.** Hand off to `sqlite-operations` for a consistent backup and verify it restores.
7. **Rehearse on a copy of real data.** Apply up, and back down where supported, then up again. Run `foreign_key_check` and `integrity_check`.
8. **Verify enforcement.** Insert rows that must fail (orphan, duplicate, negative amount, invalid JSON) using the real connection pragmas.
9. **Report.** DDL, migration steps, enforcement evidence, lock and backup considerations, rollback limits.

## Correctness, security and operations

### Types and affinity

- SQLite has five storage classes (NULL, INTEGER, REAL, TEXT, BLOB) and column affinity derived from the declared type. A value can be stored with a different class than the declared type unless the table is `STRICT`.
- `BOOLEAN` and `DATE` are conventions, not types. They get NUMERIC affinity and store whatever you insert.
- `STRICT` tables (3.37.0+) require an explicit type from `INT/INTEGER/REAL/TEXT/BLOB/ANY` and reject lossy conversions. Prefer `STRICT` for new tables when the target version supports it.
- `INTEGER PRIMARY KEY` is an alias for the rowid. `AUTOINCREMENT` prevents rowid reuse at extra cost and is usually unnecessary.
- `WITHOUT ROWID` suits small rows keyed by a non-integer composite primary key; it stores rows in the primary-key index. Do not use it for large blobs or when rowid is needed.
- Store money as integer minor units or decimal text, never `REAL`. Store timestamps as UTC ISO-8601 text or Unix integers, documented and consistent. Store booleans as `INTEGER 0/1` with `CHECK (b IN (0,1))`.

### Constraints and foreign keys

- Use `NOT NULL`, `UNIQUE`, `CHECK`, `PRIMARY KEY` and `FOREIGN KEY` rather than application-only checks.
- A `CHECK` passes when its expression is NULL, so a nullable column can bypass it; add `NOT NULL`.
- `UNIQUE` allows multiple NULLs.
- `PRAGMA foreign_keys=ON` is per connection, off by default, and a no-op inside a transaction. Enable it before `BEGIN` on every connection.
- Index child-key columns; parent deletes otherwise scan the child table.
- `DEFERRABLE INITIALLY DEFERRED` helps cyclic references and rebuilds; `foreign_key_check` validates existing data.

### Indexes

- Composite index column order follows equality, then range, then sort. A leading column mismatch means the index is unused.
- Partial and expression indexes are useful, but the query predicate must match the index expression exactly.
- Every index adds write cost, WAL volume and file size. Name the cost when proposing one.
- Run `ANALYZE` (or `PRAGMA optimize`) and read `sqlite_stat1` before claiming a plan win.

### Transactions and migrations

- SQLite DDL is transactional; a failed migration can roll back, but it holds the write lock while it runs.
- `BEGIN IMMEDIATE` for write transactions avoids a deferred upgrade failing with `SQLITE_BUSY`.
- Migrations are ordered, idempotent steps keyed to `user_version`, applied by one runner. Applied migrations are immutable.
- `ALTER TABLE` can rename a table or column and add a column, and newer versions can drop a column; it cannot change a type or add most constraints. Use the table-rebuild procedure for those.

Version-dependent: `STRICT` requires 3.37.0+, `DROP COLUMN` and `RETURNING` are newer, generated columns are version-gated. Check the installed version.

## Failure modes and recovery

- **Foreign keys not enabled.** Orphans accumulate silently. Enable per connection and test a rejected orphan insert.
- **Affinity surprise.** `'123'` in an `INTEGER` column may compare as text. Use `STRICT` or explicit casts.
- **`REAL` for money.** Rounding errors. Use integer minor units.
- **Local-time timestamps.** Ambiguous. Store UTC with a documented format.
- **`AUTOINCREMENT` cargo cult.** Extra table and write cost with no benefit in most schemas.
- **Blind `ALTER TABLE`.** SQLite cannot change a type in place; a naive edit fails or corrupts. Rebuild.
- **Rebuild loses objects.** Indexes, triggers and views are dropped with the old table. Recreate and verify them.
- **Migration without a backup.** A failed rebuild loses data. Require a verified backup and a rehearsal.
- **`PRAGMA foreign_keys` changed inside a transaction.** It silently does nothing.
- **Destructive steps without approval.** `DROP TABLE`, `DELETE` without `WHERE`, and the rebuild's `DROP` require an explicit backup and approval.

Recovery: keep the old table until the new one is validated; if a rebuild fails, roll back the transaction and restore from backup rather than editing `sqlite_master` by hand.

## Verification and completion criteria

The design task is complete when:

- library version, `STRICT`/affinity choices and the foreign-key pragma are recorded;
- the migration was rehearsed up and back on a copy of real data;
- `PRAGMA foreign_key_check` and `PRAGMA integrity_check` pass;
- constraints reject the adversarial rows from step 8;
- dependent indexes, triggers and views are recreated and verified;
- a verified backup exists before any rebuild;
- no check is claimed as passed unless it was run.

## Related first-party skills

- `sqlite`: the family entry point and shared pragma/file rules.
- `sqlite-concurrency`: transaction shape, WAL and busy handling during migrations.
- `sqlite-operations`: backup, restore, integrity checks and distribution.
- `database-modeling`: logical invariants and relationships before translation.
- `database-migrations`: expand/contract discipline and rollout sequencing.
- `database-transactions`: cross-engine isolation and retry method.
- `sql`: SQLite dialect and query constructs.
- `database-performance`: index-cost and measurement method.
- `mobile`, `electron`, `tauri`: platform data lifecycle.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to SQLite schema design; the official SQLite documentation and the first-party children cover it.

## Sources

- SQLite home page, current release 3.55.0 (2026-12-07), checked 2026-12-08: https://sqlite.org/
- SQLite, "STRICT Tables" (updated 2025-06-12; STRICT since 3.37.0), checked 2026-12-08: https://sqlite.org/stricttables.html
- SQLite, "Foreign Key Support" (updated 2026-12-05), checked 2026-12-08: https://sqlite.org/foreignkeys.html
- SQLite, "Transaction" (updated 2026-02-18), checked 2026-12-08: https://sqlite.org/lang_transaction.html
- SQLite, "VACUUM" (updated 2025-07-12), checked 2026-12-08: https://sqlite.org/lang_vacuum.html
- SQLite release history, checked 2026-12-08: https://sqlite.org/changes.html

## Reference map

- [Types and affinity](references/types-and-affinity.md): load when choosing column types, `STRICT`, money/time/JSON representation or rowid strategy.
- [Keys and indexes](references/keys-and-indexes.md): load for primary keys, `WITHOUT ROWID`, foreign keys, composite/partial/expression indexes and planner statistics.
- [Migrations](references/migrations.md): load when versioning a schema with `user_version` and performing a table rebuild.
- [Failure modes](references/failure-modes.md): load when diagnosing orphan rows, affinity bugs, failed rebuilds or recovery.
- [Sources](references/sources.md): load when recording evidence or checking a version claim.
