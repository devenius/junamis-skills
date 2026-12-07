# Backup and point-in-time recovery

## When to load this reference

Load when designing a backup schedule, proving an RPO/RTO, configuring WAL archiving, restoring a cluster or a single database, or rehearsing PITR. It assumes the version and platform are already known; managed-platform capabilities and limits must come from the provider's current documentation.

## Requirements first

Write these down before choosing a tool:

- **RPO** — how much committed data may be lost. This is set by WAL archive frequency and replication, not by the full-backup cadence.
- **RTO** — how long recovery may take, measured from the decision to restore to verified service. It includes provisioning, transfer, replay and verification.
- **Retention** — how far back a restore target must exist, and whether legal or contractual holds apply.
- **Failure domain** — the backup must survive loss of the primary host, disk, zone and, where required, region or account.
- **Confidentiality** — dumps and WAL contain the full data set and role credentials; encrypt and restrict them like the primary.

## Logical versus physical

| Property | `pg_dump` / `pg_dumpall` | `pg_basebackup` / filesystem backup |
|---|---|---|
| Scope | One database, or globals and all databases | Whole cluster, including all databases and tablespaces |
| Consistency | Single snapshot for one dump | Physical copy plus WAL |
| PITR | No, not by itself | Yes, with continuous WAL archiving |
| Cross-major restore | Yes, into a newer major | No; physical files require the same major |
| Granular restore | Single database, schema or table | Whole cluster (or tablespace-level with care) |
| Cost | Logical read and CPU; can be slow on large databases | I/O and storage; fast for large clusters |

A logical dump is portable, not a PITR strategy; physical backup without its WAL chain cannot reach an arbitrary time.

## Logical backup

```bash
# One database, custom format, compressed
pg_dump -Fc -Z 6 -f /backup/app-$(date +%F).dump appdb

# Globals (roles, tablespaces); contains role credentials, treat as a secret
pg_dumpall --globals-only -f /backup/globals-$(date +%F).sql

# Parallel restore into a new database
createdb appdb_restore
pg_restore -d appdb_restore -j 4 --clean --if-exists /backup/app-2026-12-07.dump
```

`pg_dump` reads a consistent snapshot in one transaction, so concurrent writes do not tear the dump. For coordinated dumps of multiple databases, use `--snapshot` with an exported snapshot. `pg_dump` of a newer server with an older client binary is not supported; use the matching or newer client major.

## Physical base backup

```bash
pg_basebackup \
  -h primary.internal -p 5432 -U replicator \
  -D /backup/base-2026-12-07 \
  -Fp -X stream -c fast -P

# PostgreSQL 13+: verify the manifest and checksums
pg_verifybackup /backup/base-2026-12-07
```

Requirements: `wal_level` of `replica` or `logical`, enough `max_wal_senders`, a `REPLICATION` role and a matching `pg_hba` entry. `-X stream` streams WAL; `-c fast` forces a checkpoint. `-Ft -z` writes compressed tar; `pg_verifybackup` is simplest on plain format.

For a filesystem snapshot, use the low-level backup protocol so the snapshot is consistent:

```sql
-- PostgreSQL 15+ names; older majors use pg_start_backup/pg_stop_backup
SELECT pg_backup_start('snapshot-2026-12-07', true);
-- snapshot the data volume, including pg_wal and every tablespace
SELECT * FROM pg_backup_stop(true);
```

Copy the returned backup label and tablespace map with the snapshot. A snapshot taken while the database is running without this protocol is not a valid base backup.

## WAL archiving

```conf
wal_level = replica              # logical for logical replication
archive_mode = on                # 'always' also archives on a standby
archive_command = 'test ! -f /archive/%f && cp %p /archive/%f.partial && mv /archive/%f.partial /archive/%f'
# archive_library = 'your_archive_library'   # PostgreSQL 15+
archive_timeout = 300s           # bound the tail on an idle cluster
```

The archive command must return zero only after durable storage accepted the segment; never overwrite a segment silently. `archive_timeout` forces a switch of an incomplete segment, bounding the RPO on a quiet system but creating partial segments.

```sql
SELECT archived_count, failed_count, last_archived_wal, last_archived_time,
       last_failed_wal, last_failed_time, stats_reset
FROM pg_stat_archiver;
```

A rising `failed_count` with old `last_archived_time` means archiving is broken; WAL will accumulate in `pg_wal` until the disk fills. Fix the command, credentials or destination and let the archiver retry. Do not delete WAL to make space without understanding the oldest base backup and the slots that still need it.

Retention must cover the oldest base backup you intend to restore plus every WAL segment needed to reach the latest target. `pg_archivecleanup /archive <oldest-backup-label>` removes segments older than a chosen base backup; run it only after confirming that no retained backup or replica needs them.

## Recovery procedure

1. Provision a new instance of the same major version (a newer minor is acceptable), with enough disk for the restored data plus WAL replay and temporary files. Do not target the primary.
2. Extract the base backup into the new `PGDATA`, preserving ownership and permissions. Restore tablespaces to their configured paths.
3. Remove any `standby.signal` left by a standby base backup, then put `recovery.signal` in `PGDATA` (PostgreSQL 12+; older majors use `recovery.conf`). An empty file is enough.
4. Configure the target in `postgresql.conf`:

```conf
restore_command = 'cp /archive/%f %p'
recovery_target_time = '2026-12-07 09:45:00+00'
recovery_target_action = 'promote'      # 'pause' lets you inspect first
recovery_target_timeline = 'latest'
recovery_target_inclusive = on
```

5. Start the server and watch the log for the redo start point, "consistent recovery state reached", and the recovery stop reason. With `pause`, inspect and then call `SELECT pg_wal_replay_resume();`; with `promote`, the server opens for writes at the target.
6. Verify: `SELECT pg_is_in_recovery();` must be false, `SELECT timeline_id FROM pg_control_checkpoint();` must match the expected timeline, and application smoke queries must pass. Run `ANALYZE` only after verification if plans matter.
7. Record the target time, timeline, elapsed duration, verification output and the data-loss window. Compare the duration with the RTO.

`recovery_target_time` and `recovery_target_xid` are approximate at transaction boundaries; choose a target just before the damaging event and verify the known rows. `recovery_target_name` requires a previously created restore point. `recovery_target_timeline = 'latest'` follows a promotion; if the target predates a timeline switch, name the specific timeline instead. A missing segment stops recovery at a gap: restore from an older or newer base backup, or accept the loss — never fabricate WAL.

## Rehearsal evidence

A restore drill is complete only when all of these are recorded:

- the exact backup identifier and the target timestamp or LSN;
- the commands used and the environment they ran in;
- the time from start to a passing application query, compared with RTO;
- row counts or checksums for critical tables, and constraint validation;
- the observed data-loss window against RPO;
- any manual step that would fail under incident pressure.

A green backup job is not evidence; only a restore is.

## Managed platforms

Amazon RDS for PostgreSQL, Cloud SQL, Azure Database for PostgreSQL, Supabase and Neon expose automated backups and some form of PITR. Discover the configured retention, the earliest and latest restorable time, whether restore creates a new instance, and who can perform it. Do not assume the provider's default retention matches the requirement, and do not claim a provider restore works until it has been exercised under the account and permissions that will be used in an incident.

## Sources

- PostgreSQL 19, *Backup and Restore*: https://www.postgresql.org/docs/19/backup.html (referenced 2026-12-07).
- PostgreSQL 19, *Continuous Archiving and Point-in-Time Recovery (PITR)*: https://www.postgresql.org/docs/19/continuous-archiving.html (referenced 2026-12-07).
- PostgreSQL 19, `pg_basebackup`: https://www.postgresql.org/docs/19/app-pgbasebackup.html (referenced 2026-12-07).
- PostgreSQL 19, `pg_verifybackup` and `pg_archivecleanup`: https://www.postgresql.org/docs/19/app-pgverifybackup.html (referenced 2026-12-07).
- Amazon RDS for PostgreSQL point-in-time recovery: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_PIT.html (referenced 2026-12-07; platform-conditional).
- Google Cloud SQL for PostgreSQL backup and recovery: https://cloud.google.com/sql/docs/postgres/backup-recovery/backing-up (referenced 2026-12-07; platform-conditional).
- OWASP, *Database Security Cheat Sheet* (backup access and encryption): https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html (referenced 2026-12-07).
