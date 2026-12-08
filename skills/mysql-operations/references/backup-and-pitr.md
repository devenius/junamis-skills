# Backup and point-in-time recovery

## When to load this reference

Load when designing backups for an RPO/RTO, choosing between logical and physical methods, planning PITR, rehearsing a restore, or auditing whether an existing backup is usable.

## Requirements first

- **RPO**: how much data may be lost. Drives binlog retention and backup frequency.
- **RTO**: how long a restore may take. Drives method, size and rehearsal.
- **Retention**: how far back PITR must reach.
- **Encryption**: at rest and in transit, key ownership.
- **Scope**: all databases, or a subset; routines, triggers, events; users and grants.
- **Target**: same platform or portable to another instance.

Record these before choosing a tool.

## Methods

| Method | Pros | Cons |
|---|---|---|
| `mysqldump --single-transaction` | Portable, logical, InnoDB-consistent without blocking writes | Slow for large data, larger output, restore is CPU-bound; MyISAM tables are not consistent |
| Physical copy (XtraBackup) | Fast, consistent, incremental options | Tool/version compatibility with the server; platform filesystem access |
| Filesystem/provider snapshot | Fast, whole-volume | Needs a consistent point (`FLUSH TABLES WITH READ LOCK` or provider mechanism); restore is volume-level |
| `CLONE` plugin | Server-native clone | Version/platform support, privileges |
| Replica as a backup | Hot copy source | Not a substitute for a backup; corruption propagates |

```bash
mysqldump --single-transaction --routines --triggers --events \
  --set-gtid-purged=ON --source-data=2 \
  --databases appdb > appdb.sql
```

- `--single-transaction` gives a consistent InnoDB snapshot but not a consistent view across mixed engines.
- `--source-data` (newer) or `--master-data` (older) records binlog coordinates; the option names changed across versions.
- `--set-gtid-purged` decides whether GTID state is written; choose it for the restore target.
- `--routines --triggers --events` are easy to forget and cause silent missing objects.
- `mysqlpump` may be deprecated or removed; check the target version.

## PITR

PITR = a full backup plus all binary logs since its coordinates, replayed to a target time or GTID.

```bash
mysqlbinlog --start-datetime="2026-12-07 00:00:00" \
            --stop-datetime="2026-12-08 09:30:00" \
            mysql-bin.000123 mysql-bin.000124 > replay.sql
mysql -h restore-host appdb < replay.sql
```

- Binlog files must be archived off-server; server-side retention alone is fragile.
- Row-format binlogs are safer to replay; statement-format binlogs can be nondeterministic.
- `--stop-position`, `--stop-datetime` and GTID-based filtering are available; use whichever the recovery plan requires.
- Stop before the damaging event (a bad `DELETE`), not after it.
- If a binlog was purged, PITR cannot reach the target. State the achievable point.
- Restore to an isolated instance, never over production, then verify.

## Rehearsal

1. Provision an isolated instance of the same major version.
2. Restore the full backup.
3. Replay binlogs to the target.
4. Verify: object counts, checksums of key tables, row counts, and representative application queries.
5. Measure elapsed time and compare with the RTO.
6. Record the date, scope, result and any gap.

A backup is unproven until this has been done. Say "restore rehearsed on <date> to <target>" or "restore not yet rehearsed".

## Retention and storage

- Keep enough binlogs to cover the longest PITR window, plus margin.
- Encrypt backups; store off-site or in another failure domain.
- Test that old backups still restore after a version upgrade.
- Monitor backup age and size; alert when the last success is older than the RPO.

## Common failures

- Dump restored without routines/triggers/events.
- Inconsistent dump because `--single-transaction` was omitted.
- DDL during the dump.
- Binlogs purged before the retention window.
- Restore target has a different charset, SQL mode or version.
- GTID state conflicting with the target (`gtid_purged`).
- Backup on the same volume as the data.
- An untested restore that fails only in the emergency.

## Verification queries after restore

```sql
SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA = 'appdb';
SELECT COUNT(*) FROM appdb.orders;
CHECKSUM TABLE appdb.orders;
SHOW TRIGGERS FROM appdb;
SELECT ROUTINE_NAME FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA = 'appdb';
SHOW EVENTS FROM appdb;
```
