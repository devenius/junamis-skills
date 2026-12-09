# Sources and version notes

## When to load this reference

Load when a claim depends on a PostgreSQL major-version detail, a statistic view name, a recovery setting, or a provider feature; or when the deliverable needs a dated source and the evidence behind an operational statement. Confirm the deployed `server_version_num` before applying a row.

## Version changes that break runbooks

| Change | Introduced | Operational consequence |
|---|---|---|
| `pg_xlog` directory renamed `pg_wal`; `pg_current_xlog_location()` renamed `pg_current_wal_lsn()` | 10 | Old scripts and backup paths fail after an upgrade. |
| `pg_hba_file_rules` view | 10 | `pg_hba.conf` can be inspected and parse errors seen without shell access. |
| Built-in logical replication | 10 | Enables low-downtime major upgrades and selective replication; DDL remains separate, and PostgreSQL 19 adds sequence replication. |
| `pg_replication_slot_advance()` | 11 | A slot can be moved forward deliberately; doing so discards WAL the consumer has not confirmed. |
| `recovery.conf` merged into `postgresql.conf`; `recovery.signal` and `standby.signal` | 12 | Recovery configuration and promotion steps differ from older runbooks. |
| `pg_promote()`, `REINDEX CONCURRENTLY`, `pg_stat_progress_create_index`, `pg_stat_progress_cluster` | 12 | Promotion and index/table rewrite progress can be observed from SQL. |
| `pg_verifybackup`, `max_slot_wal_keep_size`, `wal_keep_size`, `pg_stat_progress_basebackup` | 13 | Backup verification and slot disk bounding become first-party; `wal_keep_segments` is replaced. |
| `autovacuum_vacuum_insert_threshold` and insert scale factor | 13 | Insert-only tables can trigger vacuum without waiting for updates/deletes. |
| `pg_stat_wal`, `pg_stat_replication_slots`, `idle_session_timeout` | 14 | WAL volume and logical-slot retention become visible; idle transactions can be bounded. |
| `archive_library`, `pg_backup_start()`/`pg_backup_stop()`, `pg_stat_recovery_prefetch` | 15 | Archive destination can be a library; low-level backup naming changed; recovery prefetch is observable. |
| `public` schema no longer world-writable by default; `security_invoker` views | 15 | Fresh clusters are safer; older clusters still need explicit revokes. |
| `pg_stat_io` | 16 | I/O is visible by backend type, object and context; older dashboards must fall back. |
| `pg_stat_checkpointer`; checkpoint counters leave `pg_stat_bgwriter` | 17 | A query that reads checkpoint columns from `pg_stat_bgwriter` fails or shows different data. |
| `pg_createsubscriber`, `MAINTAIN` privilege and `pg_maintain` | 17 | Logical-to-physical conversion and maintenance delegation have new first-party tools/roles. |

PostgreSQL 18 and 19 add further changes. Read the target major's release notes and the current documentation rather than extrapolating from this table. The repository's batch context records 19.0 as current on 2026-11-19 and majors 15–19 as supported; confirm the project's own support policy.

## Old and new names

| Old | Current | Since |
|---|---|---|
| `pg_xlog` | `pg_wal` | 10 |
| `pg_current_xlog_location()` | `pg_current_wal_lsn()` | 10 |
| `pg_last_xlog_receive_location()` | `pg_last_wal_receive_lsn()` | 10 |
| `pg_last_xlog_replay_location()` | `pg_last_wal_replay_lsn()` | 10 |
| `pg_start_backup()` / `pg_stop_backup()` | `pg_backup_start()` / `pg_backup_stop()` | 15 (old names may still exist; prefer current) |
| `wal_keep_segments` | `wal_keep_size` | 13 |
| `recovery.conf` | `postgresql.conf` plus signal files | 12 |

## Official PostgreSQL 19 sources

- Documentation home and version selector: https://www.postgresql.org/docs/19/ (referenced 2026-12-07).
- *Routine Vacuuming*, including transaction-ID wraparound: https://www.postgresql.org/docs/19/routine-vacuuming.html (referenced 2026-12-07).
- *Autovacuum* configuration: https://www.postgresql.org/docs/19/runtime-config-autovacuum.html (referenced 2026-12-07).
- *Backup and Restore*: https://www.postgresql.org/docs/19/backup.html (referenced 2026-12-07).
- *Continuous Archiving and Point-in-Time Recovery*: https://www.postgresql.org/docs/19/continuous-archiving.html (referenced 2026-12-07).
- *High Availability, Load Balancing, and Replication*: https://www.postgresql.org/docs/19/high-availability.html (referenced 2026-12-07).
- *Failover*: https://www.postgresql.org/docs/19/warm-standby-failover.html (referenced 2026-12-07).
- *Monitoring Database Activity*: https://www.postgresql.org/docs/19/monitoring.html (referenced 2026-12-07).
- *The Statistics Collector*: https://www.postgresql.org/docs/19/monitoring-stats.html (referenced 2026-12-07).
- `pg_upgrade`: https://www.postgresql.org/docs/19/pgupgrade.html (referenced 2026-12-07).
- `pg_basebackup`: https://www.postgresql.org/docs/19/app-pgbasebackup.html (referenced 2026-12-07).
- `pg_rewind`: https://www.postgresql.org/docs/19/app-pgrewind.html (referenced 2026-12-07).
- `pg_verifybackup`: https://www.postgresql.org/docs/19/app-pgverifybackup.html (referenced 2026-12-07).
- Release notes: https://www.postgresql.org/docs/19/release.html (referenced 2026-12-07).
- Versioning and support policy: https://www.postgresql.org/support/versioning/ (referenced 2026-12-07).

## Provider sources

Use only the platform that discovery found; these pages change and their retention limits are configuration-specific.

- Amazon RDS for PostgreSQL point-in-time recovery: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_PIT.html (referenced 2026-12-07).
- Amazon RDS for PostgreSQL high availability: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html (referenced 2026-12-07).
- Google Cloud SQL for PostgreSQL backup and recovery: https://cloud.google.com/sql/docs/postgres/backup-recovery/backing-up (referenced 2026-12-07).
- Google Cloud SQL for PostgreSQL high availability: https://cloud.google.com/sql/docs/postgres/high-availability (referenced 2026-12-07).
- Azure Database for PostgreSQL backup and restore: https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/concepts-backup-restore (referenced 2026-12-07).
- Supabase backups and PITR: https://supabase.com/docs/guides/platform/backups (referenced 2026-12-07).
- Neon point-in-time restore: consult the current Neon documentation for the selected plan; the URL and feature set are plan-dependent (checked 2026-12-07).

## Security and benchmark sources

- OWASP, *Database Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html (referenced 2026-12-07).
- OWASP, *Secrets Management Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html (referenced 2026-12-07).
- CIS, *PostgreSQL Benchmark*: https://www.cisecurity.org/benchmark/postgresql (referenced 2026-12-07; confirm the benchmark version for the deployed major).
- RFC 8446, *The Transport Layer Security (TLS) Protocol Version 1.3*: https://www.rfc-editor.org/rfc/rfc8446 (referenced 2026-12-07).

## Administration clients

pgAdmin is the PostgreSQL-native administration client; the `dbgate` skill owns multi-engine database administration. A client is an interface over the server, not a persistence capability: it does not change vacuum, backup, replication, failover or recovery behavior, and that guidance stays in this skill and its references. When a client is in use, verify what it actually sends (TLS, role, autocommit, transaction scope, statement timeout) rather than trusting the UI, and treat destructive buttons as the same operations covered under [Failure modes](failure-modes.md).

- pgAdmin documentation: https://www.pgadmin.org/docs/ (referenced 2026-12-09).

## Recording evidence

For each operational claim, record: the instance and role, `server_version`, the command, the timestamp and the observed output. If a source was read but not fetched during this revision, say "referenced" rather than "verified". Never turn a documentation default into a measured value for this instance.

## Sources

- PostgreSQL 19 documentation index: https://www.postgresql.org/docs/19/ (referenced 2026-12-07).
- PostgreSQL release notes: https://www.postgresql.org/docs/19/release.html (referenced 2026-12-07).
- PostgreSQL versioning policy: https://www.postgresql.org/support/versioning/ (referenced 2026-12-07).
- OWASP, *Database Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html (referenced 2026-12-07).
- Provider backup/PITR and HA pages, for example RDS (https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_PIT.html) and Cloud SQL (https://cloud.google.com/sql/docs/postgres/backup-recovery/backing-up) (referenced 2026-12-07; use the detected platform).
- CIS, *PostgreSQL Benchmark*: https://www.cisecurity.org/benchmark/postgresql (referenced 2026-12-07).
