---
name: sqlite-operations
description: "Use for the SQLite file over its lifetime: consistent backup and restore (online backup API, VACUUM INTO, .backup), integrity and foreign-key checks, corruption diagnosis and .recover, VACUUM and auto-vacuum space reclamation, PRAGMA optimize, page-size and application_id settings, WAL/-shm handling, and shipping a read-only database inside an app without overwriting user data. Verifies a restore rather than assuming a backup is good."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: sqlite
  category: data-persistence
  kind: capability
---

# SQLite operations

## Purpose and activation

Own the SQLite file over its lifetime: consistent backup and restore, integrity checks, vacuum and space reclamation, corruption diagnosis, and shipping a database inside an application. The outcome is a restorable backup, a verified file, and a distribution path that cannot overwrite user data or ship runtime state.

Activate when:

- backing up a live database while writes continue, and proving the backup restores;
- `PRAGMA integrity_check` reports errors after a crash or power loss;
- shipping a read-only reference database in an app bundle and then opening a writable copy;
- the file is far larger than its data, and vacuum or page-size tuning is in question;
- `-wal`/`-shm` files are being distributed or deleted;
- planning retention, restore drills or corruption recovery;
- deciding whether to encrypt the file or its backups.

Do not activate for schema or migrations (`sqlite-design`), or for lock contention and durability (`sqlite-concurrency`). Encryption key management belongs to `database-security`.

## When not to use

| Concern | Use instead |
|---|---|
| Schema changes, rebuilds, foreign keys | `sqlite-design` |
| `database is locked`, WAL sizing, synchronous | `sqlite-concurrency` |
| Encryption keys, OS keychain, PII handling | `database-security` |
| RPO/RTO policy across engines | `database-reliability` |
| Index and query performance | `database-performance` |
| Multi-device sync or replication | A replication or architecture skill, not file copy |

## Project discovery

| Area | Evidence to collect |
|---|---|
| File lifecycle | Paths per platform, bundled versus user-created, sandbox restrictions, whether the file leaves the device. |
| Version and identity | `sqlite_version()`, `PRAGMA application_id`, `PRAGMA user_version`. |
| Physical state | `PRAGMA page_size`, `page_count`, `freelist_count`, `auto_vacuum`, `journal_mode`; sizes of `.db`, `-wal`, `-shm`. |
| Integrity | `PRAGMA quick_check` now; a scheduled `integrity_check`; `PRAGMA foreign_key_check`. |
| Recovery requirement | Acceptable data loss, restore time, where backups live (local, synced, server). |
| Backup history | Last backup, last successful restore, retention, who verifies it. |
| Distribution | Bundle size, read-only or writable, first-run copy, update behavior. |
| Encryption | Whether data is sensitive, whether an encrypted volume or extension is in use, whether backups inherit sensitivity. |
| Acceptance | A restore that passes `integrity_check` and a test query; no `-wal`/`-shm` in the bundle; updates cannot replace user data. |

## Workflow

1. **Discover the file lifecycle.** Paths, platforms, journal mode, page size, identity pragmas, size, free pages, last backup and restore.
2. **Establish the recovery requirement.** How much data may be lost, how long a restore may take, and where backups must live.
3. **Choose the backup mechanism.** Online backup API or `VACUUM INTO` for a live database; a verified file copy only when quiescent. State the consistency argument.
4. **Rehearse the restore.** Restore to a new path, run `integrity_check` and `foreign_key_check`, open with the app, and measure the time.
5. **Set maintenance.** `PRAGMA optimize` and periodic `ANALYZE`; vacuum policy; auto-vacuum choice; WAL checkpoint policy with `sqlite-concurrency`.
6. **Design distribution.** Read-only bundle versus writable user copy, first-run copy, update behavior, exclusion of `-wal`/`-shm`.
7. **Instrument.** Emit backup age, integrity result, file and WAL size, and schema version to telemetry.
8. **Test failure.** Simulate a crash and a corrupt file; confirm the recovery path and the data-loss disclosure.
9. **Report.** Mechanism, verification evidence, retention, residual risk and unsupported scenarios.

## Correctness, security and operations

### Backup

- Under WAL, the main file alone is stale. Use the online backup API (`sqlite3_backup_init/step/finish`), `VACUUM INTO 'path'`, or the `.backup` CLI command. A raw copy is valid only when no connection is open.
- The backup API copies a consistent snapshot; it can be incremental so writers are not blocked for long. The destination is overwritten.
- `VACUUM INTO` writes a compacted copy to a file that must not already exist (or must be empty). It is transactional as a snapshot, but an interrupted run can leave an incomplete file.
- Verify every backup: open it, run `integrity_check`, check `user_version`, and run a representative query.

### Restore

- Restore to a new path, verify, then swap atomically. Never restore over an open database.
- Keep the previous file until the new one is verified.
- Record the restore time and what was lost relative to the failure.

### Integrity

- `PRAGMA integrity_check` is thorough and can be slow on large files; `PRAGMA quick_check` is faster and less thorough.
- `PRAGMA foreign_key_check` validates references; it is separate from the physical integrity check.
- Schedule checks rather than blocking startup; bound the runtime and capture the output.
- A failing check is evidence of corruption; do not ignore it.

### Corruption and recovery

- Causes: power loss with unsafe `synchronous`, filesystem or network issues, hardware failure, process crash, copying a live file, editing the file.
- Symptoms: `SQLITE_CORRUPT`, "database disk image is malformed", failing queries.
- Recovery order: restore from a verified backup; otherwise run `.recover` (CLI) into a new database, accepting partial data loss; never `VACUUM` a corrupt file as a first step.
- Disclose exactly what could not be recovered.

### Space and maintenance

- `VACUUM` rewrites the file, needs up to twice the size in free space, takes an exclusive lock, and can change rowids in tables without `INTEGER PRIMARY KEY`.
- `auto_vacuum` can be `NONE` (default), `FULL` or `INCREMENTAL`; `PRAGMA incremental_vacuum` reclaims pages for incremental mode. It must be set before the first table or via `VACUUM`.
- `PRAGMA optimize` runs `ANALYZE` where useful; run it at connection close and after large data changes.
- `page_size` can be changed before the first table, or via `VACUUM`, but not while in WAL mode.
- Check `freelist_count * page_size` before assuming vacuum will help.

### Distribution

- Ship only the main file, read-only. `-wal`/`-shm` are runtime state; including them causes stale data and permission problems.
- Open the bundled file with `mode=ro`, or `immutable=1` only if it truly never changes.
- Copy to a writable location once on first run; migrate thereafter. An update must never replace the user database.
- For a WAL-mode read-only database, see the open requirements in `sqlite-concurrency`.

### Security

- File permissions and the app sandbox are the only built-in boundary; there are no database users.
- SQLite has no built-in encryption. Use an encrypted volume, SQLCipher or SEE when data is sensitive, and encrypt backups too.
- Backups inherit the sensitivity of the data; protect them like the primary.

Version-dependent: `VACUUM INTO` and `PRAGMA optimize` are newer features; confirm with `sqlite_version()`. Read-only WAL requires 3.22.0+.

## Failure modes and recovery

- **Copying a live file.** The copy is stale or inconsistent under WAL. Use the backup API or `VACUUM INTO`.
- **Deleting `-wal` after a crash.** Committed transactions are lost. Let SQLite recover; restore from backup if needed.
- **Shipping `-wal`/`-shm`.** Stale state and permission problems. Ship only the main file.
- **Overwriting user data on update.** Copy once on first run and migrate thereafter.
- **`VACUUM` without free space.** The rewrite needs temporary space; a full disk can leave the operation incomplete.
- **`VACUUM` on a corrupt file.** May worsen or fail. Recover into a new file instead.
- **Integrity check on a huge file at startup.** Blocks launch. Schedule it and bound the runtime.
- **Backup never restored.** Treat it as unverified. Rehearse and record the result.
- **Backup only on the device.** Device loss loses both. Use an independent destination for important data.
- **Unencrypted sensitive data.** Permissions are the only barrier. Encrypt the volume or use an extension, and encrypt backups.
- **Destructive operations without approval.** Restoring over the live file, deleting a database, or `VACUUM` on user data require a verified backup and explicit approval.

## Verification and completion criteria

The operations task is complete when:

- a backup has been restored and passed `integrity_check` and `foreign_key_check`;
- the restore time is recorded;
- distribution excludes `-wal`/`-shm` and the update path cannot overwrite user data;
- space, vacuum and corruption-recovery behavior are documented;
- an unrehearsed restore is reported as unverified, not assumed;
- no check is claimed as passed unless it was run.

## Related first-party skills

- `sqlite`: family entry point and shared pragma/file rules.
- `sqlite-design`: schema version, migrations and rebuilds that require a backup.
- `sqlite-concurrency`: WAL, checkpoints, durability and lock behavior.
- `database-reliability`: cross-engine RPO/RTO and restore rehearsal.
- `database-security`: encryption, file permissions and backup sensitivity.
- `database-performance`: measurement method and index cost.
- `mobile`, `electron`, `tauri`: app bundle, sandbox and user-data paths.
- `observability`: app-level backup and integrity telemetry.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to SQLite operations; the official SQLite documentation and the first-party children cover it. SQLCipher, if chosen, is a third-party extension evaluated by `database-security`, not an external skill.

## Sources

- SQLite home page, current release 3.55.0 (2026-12-07), checked 2026-12-08: https://sqlite.org/
- SQLite, "Backup API" (updated 2025-11-13), checked 2026-12-08: https://sqlite.org/backup.html
- SQLite, "VACUUM" (updated 2025-07-12), checked 2026-12-08: https://sqlite.org/lang_vacuum.html
- SQLite, "Write-Ahead Logging" (updated 2026-08-25), checked 2026-12-08: https://sqlite.org/wal.html
- SQLite release history, checked 2026-12-08: https://sqlite.org/changes.html

## Reference map

- [Backup and restore](references/backup-and-restore.md): load when choosing a mechanism or rehearsing a restore.
- [Integrity and corruption](references/integrity-and-corruption.md): load when a check fails or the file is suspect.
- [Space and maintenance](references/space-and-maintenance.md): load when the file is oversized or vacuum/page-size is in question.
- [Distribution](references/distribution.md): load when shipping a database or handling app updates.
- [Sources](references/sources.md): load when recording evidence or checking a version claim.
