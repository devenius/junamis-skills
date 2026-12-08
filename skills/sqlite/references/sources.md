# SQLite sources

## When to load this reference

Load when recording evidence for a SQLite review, checking whether a claim is documented or assumed, writing the source section of a report, or resolving a version disagreement between an app bundle, a language runtime and the upstream release.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [SQLite home page](https://sqlite.org/) | Current release number | 3.55.0, released 2026-12-07 | 2026-12-08 |
| [SQLite release history](https://sqlite.org/changes.html) | Feature availability, bug fixes, prior releases | Prior stable 3.54.1 (2026-10-16); 3.55.0 (2026-12-07) | 2026-12-08 |
| [Appropriate Uses For SQLite](https://sqlite.org/whentouse.html) | Fit for embedded, local, read-heavy use; client/server alternative; single-writer limit | Page updated 2025-05-31 | 2026-12-08 |
| [Write-Ahead Logging](https://sqlite.org/wal.html) | WAL mechanics, concurrency, checkpointing, persistence, network-filesystem limits, WAL-reset bug | Page updated 2026-08-25 | 2026-12-08 |
| [STRICT Tables](https://sqlite.org/stricttables.html) | Strict typing, `ANY`, version floor | Page updated 2025-06-12; STRICT since 3.37.0 (2021-11-27) | 2026-12-08 |
| [Foreign Key Support](https://sqlite.org/foreignkeys.html) | Per-connection enablement, indexes, deferred constraints, actions | Page updated 2026-12-05; since 3.6.19 (2009-10-14) | 2026-12-08 |
| [Transaction](https://sqlite.org/lang_transaction.html) | `BEGIN` modes, read versus write transactions, SQLITE_BUSY, savepoints | Page updated 2026-02-18 | 2026-12-08 |
| [VACUUM](https://sqlite.org/lang_vacuum.html) | Space reclamation, `VACUUM INTO`, disk requirement, page-size change | Page updated 2025-07-12 | 2026-12-08 |
| [Backup API](https://sqlite.org/backup.html) | Online backup, snapshot semantics, incremental steps, `VACUUM INTO` alternative | Page updated 2025-11-13 | 2026-12-08 |

## Version statements used in this family

- **Latest release checked: 3.55.0 (2026-12-07).** The prior stable was 3.54.1 (2026-10-16). Releases move quickly; confirm the installed library with `sqlite_version()` before relying on a feature.
- **Many deployments are older.** Mobile operating systems, language runtimes and bundled applications commonly ship an SQLite older than upstream. Discover, do not assume.
- **STRICT tables require 3.37.0 (2021-11-27).** A database containing a STRICT table cannot be opened by an older library without the `writable_schema` workaround documented upstream.
- **`DROP COLUMN` and `RETURNING` are newer than the oldest supported embedded libraries.** Verify against the installed version before writing migrations or queries that use them.
- **WAL is available since 3.7.0 (2010-07-21).** The WAL-reset corruption bug was fixed in 3.51.3 (2026-03-13); older WAL builds should be upgraded where possible.
- **Foreign keys have existed since 3.6.19 (2009-10-14) but are off by default per connection.**
- **Read-only WAL databases** can be opened since 3.22.0 (2018-01-22) when the `-shm`/`-wal` files exist, the directory is writable, or the database is `immutable`.

## Assumptions to label, not assert

| Claim | Required evidence |
|---|---|
| "The app uses version X" | `sqlite_version()` from the actual running connection, not a package manifest |
| "FTS5 / JSON is available" | `PRAGMA compile_options` or a test query on that build |
| "WAL is enabled" | `PRAGMA journal_mode` returning `wal` |
| "Foreign keys are enforced" | `PRAGMA foreign_keys` returning 1 on the same connection, plus a rejected orphan insert |
| "The backup is restorable" | A completed restore with `integrity_check` and a test query |
| "The migration preserves data" | A rehearsal on a copy of real data |

## How to use sources

1. Name the exact page and version, not "the SQLite docs".
2. Record the access date; the home page and changelog change with every release.
3. Separate documented, observed and assumed facts in the report.
4. Prefer the release notes for the version actually installed over the current documentation.
5. Never cite a benchmark, row count or timing that was not measured.
