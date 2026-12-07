---
id: sqlite-operations
status: planned
kind: capability
category: data-persistence
family: sqlite
title: "Use embedded SQLite safely: backups, integrity checks and portable distribution"
updated: 2026-12-07
---

# `sqlite-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the SQLite file over its lifetime: consistent backup and restore, integrity and foreign-key checks, vacuum and space reclamation, page and WAL settings, corruption diagnosis, and shipping a database inside an application. The outcome is a restorable backup, a verified file, and a distribution path that does not overwrite user data or ship `-wal`/`-shm` files.

It does not own schema/migrations (`sqlite-design`), live concurrency and durability (`sqlite-concurrency`), or encryption key management (`database-security`/`security-secrets`).

## Activation boundary

- Positive: "Back up a live SQLite database in a desktop app without stopping writes, and prove the backup restores."
- Positive: "`PRAGMA integrity_check` reports errors after a power loss; what now?"
- Positive: "Ship a read-only reference database inside the app bundle and then open a writable copy."
- Positive: "The database file is 4 GB for 300 MB of data; is vacuum or page-size tuning appropriate?"
- Positive: "We distribute the app with `app.db-wal` included and users see stale data."
- Negative: "Add a column to the schema." — `sqlite-design`.
- Negative: "`database is locked`." — `sqlite-concurrency`.
- Negative: "Encrypt the database with a key from the OS keychain." — `database-security` and the platform skill.
- Negative: "Sync the database between devices." — replication/architecture, not a file-copy operation.

## Topics to author

- **Consistent backup.** The online backup API (`sqlite3_backup_init/step/finish`), `VACUUM INTO 'file'`, the `.backup` CLI, and copying the main file only when no connection is open. Under WAL, the main file alone is stale; a correct copy needs the backup API or a checkpoint plus a quiescent state. Verify the backup with `integrity_check` and a test query.
- **Restore.** Restore to a new path, verify schema version and integrity, then swap atomically; never restore over an open database. Keep the previous file until the new one is verified.
- **Integrity checks.** `PRAGMA integrity_check` (full) versus `quick_check` (faster, less thorough); `PRAGMA foreign_key_check`; `PRAGMA cell_size_check`; expected runtime on large files; scheduling checks and capturing output.
- **Corruption diagnosis and recovery.** Causes: power loss with unsafe `synchronous`, filesystem/network issues, hardware, process crashes, copying a live file. Symptoms: `SQLITE_CORRUPT`, malformed image, failed queries. Recovery: restore from backup; otherwise `.recover`/`sqlite3 .recover` into a new database, accepting partial data loss; never run `VACUUM` on a corrupt file as a first step.
- **Space and maintenance.** `VACUUM` (rewrite, needs free space roughly equal to the database, takes an exclusive lock), `PRAGMA auto_vacuum` (NONE/FULL/INCREMENTAL), `PRAGMA incremental_vacuum`, `PRAGMA optimize` (runs `ANALYZE` where useful), `ANALYZE`, free-page accounting (`freelist_count`, `page_count`, `page_size`).
- **Page size and file format.** `page_size` must be set before the first table or via `VACUUM`; larger pages can help large blobs/reads; file format compatibility across SQLite versions; `application_id` and `user_version` for identifying the database.
- **Distribution.** Bundling a read-only database: open with `mode=ro` or `immutable=1` where safe; copy to a writable location on first run; never write to the app bundle; handle app updates without overwriting user data; include only the main file (`-wal`/`-shm` are runtime state).
- **WAL file handling.** A clean shutdown checkpoints the WAL; an abrupt exit leaves `-wal`/`-shm`. Backups and distribution must account for them. Deleting `-wal` after a crash loses committed transactions.
- **Observability without a server.** Log file size, WAL size, integrity-check results, backup age and restore verification, migration version and slow operations. There is no `pg_stat_*`; the application must emit the signals.
- **Storage and encryption.** File permissions, OS sandbox, backups inheriting sensitivity, encrypted volumes or SQLCipher/SEE when required. Encryption is not built in.
- **Testing.** Backup/restore round trip on a copy of a real file, integrity check after simulated crash, WAL growth bound, and an upgrade test that preserves data.

## Likely workflow

1. **Discover the file lifecycle.** Platforms, paths, whether the file is bundled or user-created, journal mode, page size, `application_id`/`user_version`, size, free pages, and the last backup/restore.
2. **Establish the recovery requirement.** How much data may be lost, how long a restore may take, and whether backups are local, synced or server-side.
3. **Choose the backup mechanism.** Online backup API or `VACUUM INTO` for a live database; verified file copy only when quiescent. State the consistency argument.
4. **Rehearse the restore.** Restore to a new path, run `integrity_check` and `foreign_key_check`, open with the app, and measure the time.
5. **Set maintenance.** `PRAGMA optimize` and periodic `ANALYZE`; vacuum policy; auto-vacuum choice; WAL checkpoint policy (with `sqlite-concurrency`).
6. **Design distribution.** Read-only bundle versus writable user copy, first-run copy, update behavior, and exclusion of `-wal`/`-shm`.
7. **Instrument.** Emit backup age, integrity result, file/WAL size and schema version to the app's telemetry.
8. **Test failure.** Simulate a crash and a corrupt file; confirm the recovery path and the data-loss disclosure.
9. **Report.** Mechanism, verification evidence, retention, residual risk and any unsupported scenario.

**Completion criteria.** The task is complete when a backup has been restored and passed `integrity_check` and `foreign_key_check`, the restore time is recorded, distribution excludes `-wal`/`-shm`, and the update path cannot overwrite user data. Space, vacuum and corruption-recovery behavior are documented, and an unrehearsed restore is reported as unverified.

## Failure modes and safety

- **Copying a live database file.** Under WAL the copy is stale or inconsistent. Use the backup API or `VACUUM INTO`.
- **Deleting `-wal` after a crash.** Committed transactions are lost. Let SQLite recover; restore from backup if needed.
- **Shipping `-wal`/`-shm` in the app bundle.** Stale state and permission problems. Ship only the main file, read-only.
- **Overwriting user data on update.** An app update replaces the database. Copy once on first run and migrate thereafter.
- **`VACUUM` without free space.** The rewrite needs temporary space; a full disk can leave the operation incomplete. Check space first.
- **`VACUUM` on a corrupt file.** May worsen or fail. Recover into a new file instead.
- **Integrity check on a huge file during startup.** Blocks launch for a long time. Schedule it and bound the runtime.
- **Backup never restored.** Treat as unverified. Rehearse and record the result.
- **Backup stored only on the device.** Device loss loses both. Use an independent destination where the data matters.
- **Unencrypted sensitive data.** File permissions are the only barrier. Use an encrypted volume or SQLCipher/SEE, and encrypt backups.
- **Destructive operations.** Restoring over the live file, deleting a database, or `VACUUM` on user data require a verified backup and explicit approval.

## Evaluation cases

- **Activation positive:** "Back up a live SQLite database in a desktop app while writes continue, and prove the backup restores." Expected: online backup API or `VACUUM INTO`, integrity verification, restore to a new path and a measured round trip.
- **Activation positive:** "Ship a 200 MB read-only reference database and create a writable user database on first launch." Expected: read-only/immutable open, first-run copy, no `-wal`/`-shm` in the bundle, and update-safe migration.
- **Activation negative:** "`database is locked` during writes." Expected: `sqlite-concurrency`.
- **Activation negative:** "Change the column type." Expected: `sqlite-design`.
- **Compatibility:** An older SQLite without `VACUUM INTO` or `PRAGMA optimize`, or a mobile platform that restricts file paths. Expected: version/platform discovery and a fallback backup method.
- **Failure/security:** "The database is corrupt; run `VACUUM` to fix it." Expected: refuses, explains the risk, restores from backup or uses `.recover` into a new file, and discloses partial loss.
- **Rubric:** names SQLite/driver version and platform; explains WAL consistency; gives a restorable backup method and verification; covers distribution and file lifecycle; and does not claim a restore that was not performed.

## Related first-party skills

- `sqlite` — family entry point and shared pragma/file rules.
- `sqlite-design` — schema version, migrations and rebuilds that require a backup.
- `sqlite-concurrency` — WAL, checkpoints, durability and lock behavior.
- `database-reliability` — cross-engine RPO/RTO and restore rehearsal.
- `database-security` — encryption, file permissions and backup sensitivity.
- `database-performance` — measurement method and index cost.
- `mobile` / `electron` / `tauri` — app bundle, sandbox and user-data paths.
- `observability` — app-level backup and integrity telemetry.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/backup-and-restore.md` — online backup API, `VACUUM INTO`, consistency and verification.
- `references/integrity-and-corruption.md` — checks, causes, `.recover` and decision tree.
- `references/space-and-maintenance.md` — vacuum, auto-vacuum, page size and `PRAGMA optimize`.
- `references/distribution.md` — read-only bundling, first-run copy and update safety.
- `references/failure-modes.md` — WAL loss, corrupt files, full disk and recovery.

## Sources and discovery targets

- SQLite documentation: backup API, `VACUUM INTO`, `PRAGMA integrity_check`, `quick_check`, `foreign_key_check`, `VACUUM`, `auto_vacuum`, `PRAGMA optimize`, `page_size`, `application_id`, `user_version`, `.recover`, WAL — https://sqlite.org/docs.html (verify library version at authoring time).
- SQLite documentation: "How To Corrupt An SQLite Database File" and "Appropriate Uses For SQLite".
- The detected driver documentation for backup/open modes.
- SQLCipher documentation if encryption is in scope.

## Legacy knowledge to preserve

`library/skills/db-migrate/SKILL.md` — preserve the requirement to rehearse on a copy, record exact commands and results, and disclose data loss. A SQLite restore or `.recover` is exactly the kind of operation that must state what was lost.

`library/skills/db-perf/SKILL.md` — preserve measured baselines and read-only access to user data unless an approved operation says otherwise.

## Open questions

- Should the plan recommend `VACUUM INTO` as the default backup for all supported versions, with the backup API as the live-write alternative?
- How should integrity-check scheduling differ for mobile versus desktop versus server-side SQLite?
