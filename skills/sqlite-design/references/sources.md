# SQLite design sources

## When to load this reference

Load when recording evidence for a schema review or migration, checking whether a typing or `ALTER TABLE` claim is documented, or writing the source section of a report.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [SQLite home page](https://sqlite.org/) | Current release | 3.55.0, released 2026-12-07 | 2026-12-08 |
| [SQLite release history](https://sqlite.org/changes.html) | Feature floors and bug fixes | Prior stable 3.54.1 (2026-10-16) | 2026-12-08 |
| [Datatypes In SQLite](https://sqlite.org/datatype3.html) | Storage classes, affinity rules, comparisons, collation | Page updated 2026-12-05 | 2026-12-08 |
| [STRICT Tables](https://sqlite.org/stricttables.html) | Strict typing, `ANY`, compatibility | Page updated 2025-06-12; STRICT since 3.37.0 | 2026-12-08 |
| [Foreign Key Support](https://sqlite.org/foreignkeys.html) | Enablement, indexes, deferred constraints, actions | Page updated 2026-12-05 | 2026-12-08 |
| [`ALTER TABLE`](https://sqlite.org/lang_altertable.html) | Supported changes, 12-step rebuild, rename semantics | Page content current as of 2026-12-08 | 2026-12-08 |
| [Transaction](https://sqlite.org/lang_transaction.html) | `BEGIN` modes, `SQLITE_BUSY`, savepoints, DDL atomicity | Page updated 2026-02-18 | 2026-12-08 |
| [VACUUM](https://sqlite.org/lang_vacuum.html) | Page-size and auto-vacuum changes, disk requirement | Page updated 2025-07-12 | 2026-12-08 |

## Version statements used in this skill

- **Latest release checked: 3.55.0 (2026-12-07).** Releases move quickly; confirm the installed library with `sqlite_version()`.
- **STRICT tables require 3.37.0 (2021-11-27).** Files containing STRICT tables need that version to open normally.
- **`ALTER TABLE ADD COLUMN` with CHECK/NOT NULL constraints validates existing rows since 3.37.0.**
- **`ALTER TABLE ... ALTER COLUMN SET/DROP NOT NULL` was added in 3.53.0 (2026-04-09).** Earlier libraries require a rebuild for a NOT NULL change.
- **`DROP COLUMN` is newer and has many restrictions** (not a primary key, not unique, not indexed, not referenced elsewhere in the schema).
- **`ALTER TABLE RENAME` behavior for triggers, views and foreign keys changed in 3.25.0 and 3.26.0**, which is why the rebuild creates the new table under a temporary name.
- **Foreign keys have existed since 3.6.19 but are off by default per connection.**

## Assumptions to label, not assert

| Claim | Required evidence |
|---|---|
| "The app's SQLite supports STRICT" | `sqlite_version()` ≥ 3.37.0 on the target device |
| "The migration preserves data" | A rehearsal on a copy of real data with checks before and after |
| "Foreign keys are enforced" | `PRAGMA foreign_keys` = 1 on the connection and a rejected orphan insert |
| "The index will be used" | `EXPLAIN QUERY PLAN` on representative data |
| "The rebuild recreated everything" | A diff of `sqlite_master` objects before and after |

## How to use sources

1. Name the page and the version that applies to the installed library.
2. Record the access date; documentation changes with releases.
3. Separate documented, observed and assumed facts.
4. Prefer the installed version's release notes over the current page when they differ.
5. Never cite a benchmark, row count or timing that was not measured.
