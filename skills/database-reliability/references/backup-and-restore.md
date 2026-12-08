# Backup and restore

## When to load this reference

Load when choosing a backup type, proving consistency under writes, designing restore verification, or planning a rehearsal. It complements the engine's exact commands; the deliverable is a restore that ran and was timed.

## Backup types

| Type | Consistent how | Restore granularity | Limits |
|---|---|---|---|
| Logical dump | Snapshot or transaction at dump time | Database, schema, table | No PITR; large objects, sequences and DDL need care; slow for big databases |
| Physical base backup | Engine backup protocol plus logs | Whole cluster or instance | Larger; needs matching version and configuration |
| Incremental/differential | Base plus changed blocks or files | Whole instance, chain-dependent | Chain must be complete; earlier backups cannot be pruned blindly |
| Filesystem/volume snapshot | Atomic snapshot plus engine quiesce or logs | Whole volume | Consistency depends on write ordering and journal state |
| Continuous archive | Base plus WAL/binlog/oplog | Point in time | Requires a complete, monitored log chain |
| Managed provider backup | Provider-defined | Provider-defined | Verify retention, restore target, permissions and opacity |

Nightly logical dumps are a valid archive and a poor RPO mechanism. Measure the gap against the requirement before defending them.

## Consistency rules

- Logical dumps must read from one consistent snapshot; `--single-transaction`-style options only work when the engine and storage support them, and they do not make DDL safe.
- Physical backups must use the engine's backup mode or API, or a snapshot that includes the logs needed to recover. Copying live files without that protocol is not a backup.
- Include schemas, roles, extensions, configuration, large objects and sequences — not only table rows.
- Record the engine version and platform of the source; a newer major may not load into an older target.
- Encrypt the artifact and the transfer, and restrict who can read or restore it.
- Keep at least one copy outside the primary's failure domain: different disk, host, account, zone or region as the risk requires.

## Restore rehearsal

1. Pick an isolated target with its own credentials, network and storage. Never the primary or a shared environment.
2. Record the artifact identity, source instance, engine version and backup timestamp.
3. Restore with the engine's normal procedure and note every deviation.
4. Validate: version, schema objects, extensions, roles, critical row counts or checksums, constraint validity, sequence values.
5. Run application smoke queries for the top read and write paths.
6. Measure wall-clock time from start to a serving instance, not just the copy step.
7. Record the result, duration, gaps and the next rehearsal date.

Verification queries should be specific to the data: counts by tenant, a checksum of a stable column, the newest and oldest expected timestamp, and orphan checks on critical foreign keys.

## Point-in-time capability

| Engine | Mechanism | Verify |
|---|---|---|
| PostgreSQL | Base backup plus archived WAL, `restore_command`, `recovery_target_*` | `pg_stat_archiver`, timeline, target reachable, segments present |
| MySQL | Full backup plus binary logs, `mysqlbinlog` replay or clone | `SHOW BINARY LOGS`, GTID set, binlog retention |
| SQLite | Online backup API, `VACUUM INTO`, WAL checkpoint | `PRAGMA integrity_check`, no missing `-wal`/`-shm`, file permissions |
| MongoDB | Snapshot or dump plus oplog replay; Atlas continuous backup | Oplog window, majority write concern, snapshot consistency |

Do not promise PITR to an arbitrary time without proving the log chain covers that time.

## SQLite specifics

SQLite is a file, but a live database may consist of the main file, `-wal` and `-shm`. Copying only the main file while WAL is active can lose recent commits or produce an inconsistent copy.

- Use the online backup API (or the `.backup` command) for a consistent copy while the app runs.
- `VACUUM INTO 'path'` produces a compact consistent copy on supported versions; confirm the version first.
- Checkpoint explicitly if the copy method requires it, and verify with `PRAGMA integrity_check` on the copy.
- Treat the file as sensitive: file permissions, encrypted volume or a supported encryption extension.
- Test restore on a device or profile that matches the user environment, including file ownership.

## Capacity and retention

- Keep enough space for the restore workspace: the artifact, expanded files, logs and indexes.
- Retention must cover the longest expected investigation and the legal-hold requirement.
- Immutability or object lock protects against ransomware and accidental deletion; verify it prevents deletion by the backup role.
- Cross-region copies change residency and cost; confirm the constraint before adding one.
- Monitor artifact age and restore age, and alert on both. A backup that stopped running is invisible without an age alert.

## Sources

- PostgreSQL 19, *Backup and Restore* and `pg_basebackup`: https://www.postgresql.org/docs/19/backup.html (accessed 2026-12-08).
- PostgreSQL 19, `pg_verifybackup`: https://www.postgresql.org/docs/19/app-pgverifybackup.html (accessed 2026-12-08).
- MySQL 8.4 Reference Manual, *Backup and Recovery*: https://dev.mysql.com/doc/refman/8.4/en/backup-and-recovery.html (accessed 2026-12-08).
- SQLite documentation, *Online Backup API*: https://sqlite.org/backup.html (accessed 2026-12-08).
- MongoDB documentation, *Back Up and Restore with Filesystem Snapshots*: https://www.mongodb.com/docs/manual/tutorial/backup-with-filesystem-snapshots/ (accessed 2026-12-08).
- Google SRE Book, *Data Integrity*: https://sre.google/sre-book/data-integrity/ (accessed 2026-12-08).
