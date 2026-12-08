# SQLite operations sources

## When to load this reference

Load when recording evidence for a backup, integrity or distribution review, checking a version-dependent operations claim, or writing the source section of a report.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [SQLite home page](https://sqlite.org/) | Current release | 3.55.0, released 2026-12-07 | 2026-12-08 |
| [SQLite release history](https://sqlite.org/changes.html) | Feature floors and fixes | Prior stable 3.54.1 (2026-10-16) | 2026-12-08 |
| [Backup API](https://sqlite.org/backup.html) | Online backup, snapshot semantics, incremental copy, `VACUUM INTO` alternative | Page updated 2025-11-13 | 2026-12-08 |
| [VACUUM](https://sqlite.org/lang_vacuum.html) | Space reclaim, `VACUUM INTO`, disk requirement, page-size/auto-vacuum change, rowid change | Page updated 2025-07-12 | 2026-12-08 |
| [Write-Ahead Logging](https://sqlite.org/wal.html) | WAL files, checkpointing, persistence, read-only rules | Page updated 2026-08-25 | 2026-12-08 |

## Version statements used in this skill

- **Latest release checked: 3.55.0 (2026-12-07).** Confirm the installed library with `sqlite_version()`.
- **`VACUUM INTO` and `PRAGMA optimize` are newer features.** Verify that they exist on the installed version before relying on them; fall back to the backup API or `ANALYZE`.
- **Read-only WAL databases need 3.22.0+ (2018-01-22)** and one of: existing `-shm`/`-wal`, a writable directory, or `immutable`.
- **`VACUUM` can change `page_size` only outside WAL mode**, and can change `auto_vacuum` in either mode.
- **WAL mode is persistent**; a bundled WAL database behaves differently from a `DELETE`-mode one on read-only media.
- **The WAL-reset corruption bug was fixed in 3.51.3 (2026-03-13).** Upgrading reduces one corruption cause.

## Assumptions to label, not assert

| Claim | Required evidence |
|---|---|
| "The backup is good" | A restored copy that passes `integrity_check`, `foreign_key_check` and a test query |
| "The file is corrupt" | Exact `integrity_check` output, preserved original |
| "Vacuum will reclaim space" | `freelist_count * page_size` measured first |
| "The app update preserves user data" | A tested upgrade over an existing user database |
| "The bundle is read-only" | An open with `mode=ro` and a write attempt that fails |
| "Restore takes N seconds" | A measured restore, not an estimate |

## How to use sources

1. Cite the exact page and version, not "the SQLite docs".
2. Record the access date.
3. Separate documented, observed and assumed facts.
4. Prefer the installed version's behavior when it differs from the current page.
5. Never claim a backup, restore or integrity check succeeded unless it was run.
