# Backup and restore

## When to load this reference

Load when choosing a backup mechanism for a live or quiescent database, writing a backup job, or rehearsing a restore.

## Why a file copy is not a backup

While any connection is open, especially in WAL mode, the main file may not contain the latest committed transactions, and a copy taken mid-write can be inconsistent. The `-wal` file holds recent commits and the `-shm` holds the wal-index. Copying only the main file loses data; copying all three non-atomically can capture a torn state.

A raw copy is safe only when no connection is open, or after a checkpoint in a quiescent state, and even then you should verify it.

## Mechanisms

| Mechanism | Live writes | Incremental | Notes |
|---|---|---|---|
| Online backup API (`sqlite3_backup_init/step/finish`) | Yes | Yes | Copies a consistent snapshot; destination is overwritten; can restart if the source changes mid-copy |
| `VACUUM INTO 'path'` | Yes | No | Compacts and purges deleted content; target must not exist or be empty; interrupted output may be incomplete |
| `.backup` CLI | Yes | No | Convenient wrapper around the backup API |
| File copy | No (quiescent only) | n/a | Fastest for a closed database; must include the WAL if present, or checkpoint first |

### Backup API

- Initialize with the destination connection and `"main"` on both sides.
- `sqlite3_backup_step(n)` copies `n` pages; `-1` copies all. Between steps the source is unlocked, so writers proceed.
- If the source is written by another connection during the backup, the copy can restart. Under heavy writes it may never finish; back off or quiesce briefly.
- `sqlite3_backup_finish()` releases resources; check the error code on the destination connection.

### VACUUM INTO

```sql
VACUUM INTO '/backups/app-2026-12-08.db';
```

- Produces a minimal, defragmented copy with no forensic traces of deleted rows.
- Requires free space for the output file.
- If `synchronous` is NORMAL or FULL, the output is fsynced on completion; an interrupted run can still leave a partial file, so always verify.

## Verification (do not skip)

1. Open the backup read-only.
2. `PRAGMA integrity_check;` must return `ok`.
3. `PRAGMA foreign_key_check;` must return no rows.
4. Compare `PRAGMA user_version` and `application_id` with the source.
5. Run a representative query and compare a known count or checksum.
6. Record the date, source, destination, size, and result.

A backup that has never been restored is unproven.

## Restore

1. Choose a new path; never overwrite the live file while it is open.
2. Copy or restore the backup there.
3. Verify with `integrity_check`, `foreign_key_check`, identity pragmas and an app smoke test.
4. Stop the application cleanly (or ensure no connections), swap atomically (rename), and keep the old file until the new one is confirmed.
5. Record the restore duration and any data lost relative to the incident.

## Retention and destination

- Keep several generations and at least one off-device copy where the data matters; a backup on the same disk does not survive device loss or ransomware.
- Encrypt backups if the data is sensitive; they inherit the database's sensitivity.
- Automate verification, not just copying; alert on age and failure.

## Checklist

- Mechanism appropriate to whether writes continue.
- Consistency argument stated.
- Backup verified by a real restore, with time recorded.
- Destination independent of the primary.
- Retention and encryption documented.
