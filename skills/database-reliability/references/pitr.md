# Point-in-time recovery

## When to load this reference

Load when designing continuous archiving, choosing a recovery target, restoring to a new instance, handling timelines or a missing log segment, or explaining what point-in-time recovery can and cannot promise.

## How PITR works

A point-in-time restore needs two things: a base backup taken at a known point, and every log record from that point to the target. Recovery restores the base, then replays logs until the target condition is met. Without a complete log chain, recovery stops at the gap and the time after the gap is unreachable by this route.

| Engine | Base | Log stream | Target controls |
|---|---|---|---|
| PostgreSQL | `pg_basebackup` or low-level backup API | Archived WAL via `archive_command` or `archive_library` | `recovery_target_time`, `recovery_target_lsn`, `recovery_target_name`, `recovery_target_xid`, `recovery_target_action` |
| MySQL | Physical backup or dump | Binary logs | `mysqlbinlog --stop-datetime` / `--stop-position`; GTID sets |
| SQLite | File or `VACUUM INTO` copy | WAL frames, only within an uncheckpointed window | No server-side PITR; copy cadence defines the granularity |
| MongoDB | Snapshot or `mongodump` | Oplog replay; Atlas continuous backup where available | Provider-defined; verify for the deployment type |

Confirm the exact parameter names and availability for the installed version.

## PostgreSQL example

```conf
# postgresql.conf (primary)
wal_level = replica
archive_mode = on
archive_command = 'test ! -f /archive/%f && cp %p /archive/%f'
archive_timeout = 60
```

```bash
# Base backup; -X stream includes the WAL needed for the backup.
pg_basebackup -h primary -U replicator -D /restore/base -Fp -Xs -P
```

```conf
# Restore target: recovery configuration
restore_command = 'cp /archive/%f %p'
recovery_target_time = '2026-12-08 10:15:00+00'
recovery_target_action = 'promote'
```

Create the recovery signal file expected by the target version, start the instance, and watch the log for the recovery target and timeline. Recovery must target a new instance; never point it at the primary's data directory.

Caveats:

- The target must be after the base backup's end.
- A restore cannot reach a point during the base backup itself; use an earlier base backup.
- `pg_dump` output cannot be used for WAL replay.
- Config files are not restored by WAL; keep them in version control or a file backup.
- After recovery, a new timeline is created; keep timeline history files or earlier recovery points become hard to revisit.
- Verify the archive before relying on it: failure count, last archived time, and a restore test.

## MySQL example

```bash
# Consistent logical example; physical backups need the engine-appropriate tool.
mysqldump --single-transaction --source-data=2 --set-gtid-purged=OFF appdb > appdb.sql
mysqlbinlog --stop-datetime='2026-12-08 10:15:00' binlog.000123 | mysql -u root -p
```

Physical backup tooling differs by edition and provider. Verify the binary-log format, GTID mode, retention period and whether the backup includes the binlog position needed to start replay. Replay into a new instance, not the source.

## MongoDB

Self-managed point-in-time recovery is not a single built-in command in the same sense as PostgreSQL WAL replay. Options include filesystem snapshots with journal consistency, `mongodump` with oplog capture for a consistent dump window, and Atlas continuous backup where the provider offers it. Verify the deployment type before promising a target time; do not assume oplog replay tooling exists.

## Choosing the target

- Prefer a named restore point created immediately before a risky change; it is unambiguous.
- Time targets depend on clock accuracy and on the transaction commit time, not the application's wall clock.
- LSN or GTID targets are precise but require knowing the position; record it in the change log.
- For "undo a bad delete", choose a target just before the statement and then extract the affected rows rather than replacing production wholesale.
- For "recover from corruption", stop before the first corrupt record and inspect.

## Missing segment or wrong timeline

| Symptom | Meaning | Response |
|---|---|---|
| Restore asks for a file and fails | Segment absent from the archive | Check the archive destination and retention; recover from a newer base or accept the loss |
| Recovery stops at corruption | Damaged WAL/binlog record | Re-run with a target before the corruption; investigate storage |
| "requested timeline not found" | History file or timeline missing | Restore the timeline history files; target a reachable timeline |
| Recovery reaches the wrong state | Target misconfigured or clock skew | Re-run from the base with a corrected target; do not patch the data blindly |

Never fabricate or truncate a log segment to force recovery. Record the gap and the data-loss window, and disclose it.

## Verification after replay

1. Confirm the target was reached (log message, timeline, recovery target).
2. Check schema version and applied migrations.
3. Compare critical row counts or checksums against expectations.
4. Verify the specific objects or rows the recovery was meant to restore or exclude.
5. Run application smoke queries.
6. Record the elapsed time and the exact target used.

## Sources

- PostgreSQL 19, *Continuous Archiving and Point-in-Time Recovery*: https://www.postgresql.org/docs/19/continuous-archiving.html (accessed 2026-12-08).
- PostgreSQL 19, *Recovery Configuration*: https://www.postgresql.org/docs/19/runtime-config-wal.html (accessed 2026-12-08).
- MySQL 8.4 Reference Manual, *Point-in-Time Recovery Using Binary Logs*: https://dev.mysql.com/doc/refman/8.4/en/point-in-time-recovery-binlog.html (accessed 2026-12-08).
- SQLite documentation, *Write-Ahead Logging*: https://sqlite.org/wal.html (accessed 2026-12-08).
- MongoDB documentation, *Back Up and Restore*: https://www.mongodb.com/docs/manual/administration/backup/ (accessed 2026-12-08).
