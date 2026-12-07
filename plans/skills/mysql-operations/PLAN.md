---
id: mysql-operations
status: planned
kind: capability
category: data-persistence
family: mysql
title: "Build and operate MySQL or compatible databases: replication, backups, privileges and migration"
updated: 2026-12-07
---

# `mysql-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns running MySQL over time: binary-log replication and GTID, backups and point-in-time recovery, privileges and account security, online schema-change operations, and major-version upgrades. The outcome is a server whose restore has been timed, whose replica lag and failover behavior are known, and whose accounts follow least privilege.

It does not own query tuning (`mysql-performance`), table/index design (`mysql-schema`), or application rollout sequencing (`database-migrations`), though it supplies the operational tooling those need.

## Activation boundary

- Positive: "Design backups and PITR for a 1 TB MySQL 8.0 database with a 10-minute RPO."
- Positive: "We need a replica for read traffic and a documented promotion procedure."
- Positive: "Audit MySQL accounts: the app uses `root` and `SUPER`."
- Positive: "Add a column to a 400 GB table without blocking writes." — online schema-change tooling.
- Positive: "Upgrade from MySQL 5.7 to 8.4 with minimal downtime."
- Negative: "This query is slow." — `mysql-performance`.
- Negative: "Design the table and indexes." — `mysql-schema`.
- Negative: "Write the application migration files." — `database-migrations`.
- Negative: "Provision the RDS instance." — the cloud/platform skill.

## Topics to author

- **Binary logging and replication.** `log_bin`, `binlog_format` (`ROW` recommended for correctness), `binlog_row_image`, `server_id`, GTID (`gtid_mode`, `enforce_gtid_consistency`), asynchronous versus semi-synchronous (`rpl_semi_sync_source`), `CHANGE REPLICATION SOURCE TO`, `START REPLICA`, `SHOW REPLICA STATUS`, relay logs, `Seconds_Behind_Source`, GTID gaps and errant transactions, replication filters and their drift risk, multi-source replication.
- **Read/write splitting.** Replica lag and read-your-writes; connection routing; promoting a replica; handling writes after failover; the application's consistency contract. Do not treat a replica as a synchronous copy.
- **Backup.** `mysqldump` with `--single-transaction` for InnoDB consistency (and its limits), `--source-data` or `--master-data` depending on version for binlog coordinates, routines/triggers/events; `mysqlpump` deprecation/removal; physical backups with Percona XtraBackup or a provider snapshot; `FLUSH TABLES WITH READ LOCK` for filesystem snapshots; `CLONE` plugin; backup encryption, retention and off-site copies.
- **PITR.** Full backup plus binary logs; `mysqlbinlog` replay to a stop position or time; GTID-based recovery; restoring to a new instance; verifying the recovered data; what is lost if a binlog is purged.
- **Privileges and accounts.** `CREATE USER`, `ALTER USER`, authentication plugins (`caching_sha2_password`, `mysql_native_password` deprecation), roles (8.0+), `GRANT`/`REVOKE`, `SHOW GRANTS`, `SUPER`/`SYSTEM_VARIABLES_ADMIN` and other dynamic privileges, `FILE`, `PROCESS`, `REPLICATION SLAVE`/`REPLICATION REPLICA` (naming depends on version), `mysql.user` and `mysql.global_grants`, `ALTER USER ... PASSWORD EXPIRE`, TLS-required accounts (`REQUIRE SSL`/`X509`), account locking, and default-deny.
- **TLS and encryption.** `require_secure_transport`, certificate configuration, `SHOW STATUS LIKE 'Ssl%'`, encryption at rest with a keyring plugin, tablespace encryption, encrypted backups, and the limits of each layer.
- **Online schema change.** `ALGORITHM`/`LOCK`, `gh-ost` and `pt-online-schema-change` mechanics, triggers versus binlog-based copy, cutover and rollback, foreign keys and triggers caveats, and the need for a replica topology that can absorb the copy.
- **Upgrades.** `mysqlsh` `util.checkForServerUpgrade`, features deprecated or removed in the target version (for example `mysql_native_password` defaults, `mysqlpump` and `utf8mb3` status), reserved words, optimizer changes, replication compatibility, and the fact that a downgrade after writes is not generally safe. MariaDB divergence.
- **Monitoring.** `SHOW GLOBAL STATUS`, `performance_schema`, `sys` schema, replication lag, `Slave_open_temp_tables`, disk and binlog growth, connection saturation, InnoDB deadlocks, buffer-pool health, backup and restore age, error log.
- **Maintenance.** `ANALYZE TABLE`, `OPTIMIZE TABLE` (rebuild, lock cost), `PURGE BINARY LOGS`, `RESET MASTER` hazards, table defragmentation, and capacity headroom.
- **Runbooks.** Exact commands, privileges, abort conditions, verification queries and evidence capture.

## Likely workflow

1. **Establish the requirement and topology.** RPO/RTO, retention, current primary/replica layout, GTID status, binlog retention, backup method, managed platform, and the accounts in use.
2. **Inventory the server.** Version/variant, `log_bin`, `binlog_format`, `gtid_mode`, `sync_binlog`, `innodb_flush_log_at_trx_commit`, replication health, last backup, last restore, and privileges.
3. **Fix durability settings before claiming an RPO.** `sync_binlog=1` and `innodb_flush_log_at_trx_commit=1` (or the provider's equivalent) bound what can be lost; state the trade-off.
4. **Design backup and PITR.** Consistent full backup plus binlog archiving; retention and encryption; a restore target semantic.
5. **Rehearse.** Restore to an isolated instance, replay binlogs to a time/GTID, verify data and application queries, and measure elapsed time against RTO.
6. **Design replication and failover.** Choose async versus semi-sync against RPO; monitor lag and GTID gaps; document promotion, client reconnection and old-primary rejoin or rebuild.
7. **Harden accounts.** Least-privilege roles, no application `root`, TLS-required accounts, expired/default passwords removed, and audit of grants.
8. **Prepare schema-change operations.** Choose the online mechanism; test cutover on a copy; bound the copy rate; plan abort and cleanup.
9. **Plan the upgrade.** Run the upgrade checker on a copy; validate replication and queries; schedule with a rollback/fallback path.
10. **Report.** Mechanisms, evidence, residual risk, runbook and open decisions. Do not claim a restore or failover succeeded unless performed.

**Completion criteria.** The task is complete when RPO/RTO and the version are recorded, a backup plus binlog restore has been performed and timed, replication lag and GTID state were checked, and accounts follow least privilege with TLS where required. The upgrade checker or equivalent has been run on a copy, the runbook exists, and unperformed failover or restore steps remain marked unverified.

## Failure modes and safety

- **Untested backup.** `mysqldump` files that were never restored; a backup without routines/triggers/events. Rehearse and verify object counts.
- **Inconsistent logical backup.** `mysqldump` without `--single-transaction` under writes; MyISAM tables; DDL during the dump.
- **Binlog purged too early.** PITR cannot reach the target. Set retention against the RPO and audit growth.
- **Replica promoted while lagging.** Silent loss of the unreplicated tail. Check `Seconds_Behind_Source`, GTID executed sets and relay-log state.
- **Errant transactions and GTID gaps.** A write on the wrong node, or a filter, breaks failover. Detect and resolve deliberately.
- **Split brain.** Two writable primaries. Use a single writable endpoint, fencing or an orchestrator with quorum.
- **`SUPER` application account.** Full control, including replication and file access. Use least privilege and dynamic privileges.
- **`mysql_native_password` and weak TLS.** Deprecated or insecure auth; require TLS and modern plugins where supported.
- **Online schema change gone wrong.** Trigger conflicts, foreign keys, or cutover under load. Test on a copy and keep the old table until verification.
- **`RESET MASTER`/`PURGE BINARY LOGS` on a live topology.** Breaks replicas and PITR. Require approval and a topology check.
- **Upgrade without checker.** Removed features and reserved words break the application. Validate on a copy first; downgrade after writes is unsafe.
- **Destructive operations.** `DROP`, `TRUNCATE`, `KILL`, failover, `RESET MASTER`, `PURGE BINARY LOGS` and restore require explicit approval and a blast-radius statement.

## Evaluation cases

- **Activation positive:** "Design backup and PITR for MySQL 8.0 with a 10-minute RPO and prove a restore." Expected: consistent full backup plus binlog archiving, retention, encryption, a timed restore to a target time, verification queries and measured RTO.
- **Activation positive:** "Our app connects as `root`; audit and fix accounts." Expected: account inventory, least-privilege roles, TLS-required accounts, removal of `SUPER`, and verification with `SHOW GRANTS`.
- **Activation negative:** "This `EXPLAIN` shows a full scan." Expected: `mysql-performance`.
- **Activation negative:** "Choose an index for the tenant query." Expected: `mysql-schema`.
- **Compatibility:** MySQL 5.7 (no roles, `CHANGE MASTER TO`, `mysql_native_password` default) versus 8.0/8.4 (`CHANGE REPLICATION SOURCE TO`, roles, `caching_sha2_password`) versus MariaDB. Expected: version/variant discovery before commands.
- **Failure/security:** "Promote the replica now; it is only a few minutes behind." Expected: checks lag and GTID state, explains the loss window, and requires an explicit RPO decision rather than blind promotion.
- **Rubric:** states RPO/RTO and version; distinguishes backup from restore evidence; covers durability settings, binlog retention, failover loss and account privilege; gives exact commands and abort conditions; and does not invent durations or lag values.

## Related first-party skills

- `mysql` — family entry point and shared rules.
- `database-reliability` — cross-engine RPO/RTO, restore rehearsal and failover method.
- `database-security` — least privilege, encryption and audit.
- `mysql-performance` — binlog/buffer-pool impact and connection behavior.
- `mysql-schema` — online schema-change and partitioning operations.
- `database-migrations` — rollout sequencing for schema changes.
- `observability` — metrics, logs and alert routing.
- `reliability-incident-response` / `reliability-rollback` — live recovery and application rollback.
- `devops-deployment` — maintenance windows and upgrade sequencing.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/replication.md` — binlog/GTID, async versus semi-sync, lag, promotion and errant transactions.
- `references/backup-and-pitr.md` — logical/physical backup, binlog replay and rehearsal.
- `references/privileges.md` — account model, roles, dynamic privileges, TLS requirements.
- `references/online-ddl.md` — `gh-ost`, `pt-osc`, cutover and rollback.
- `references/upgrades.md` — version checkers, removed features and rollback limits.
- `references/failure-modes.md` — purged logs, split brain, errant GTID and recovery.

## Sources and discovery targets

- MySQL Reference Manual: replication, GTID, binary log, backup and recovery, `mysqldump`, account management, privileges, roles, TLS, encryption, upgrades, online DDL — https://dev.mysql.com/doc/ (verify version at authoring time).
- MySQL release notes and deprecation list for the target version.
- Percona XtraBackup documentation and `gh-ost`/`pt-online-schema-change` documentation for the chosen tooling.
- Managed-provider backup/failover documentation for the detected platform; discover canonical URLs.
- MariaDB documentation for replication command differences.

## Legacy knowledge to preserve

`library/skills/db-migrate/SKILL.md` — preserve rehearsing on a copy, recording exact commands and results, and disclosing data loss; applied migrations are immutable and a down migration cannot restore dropped data.

`library/skills/db-perf/SKILL.md` — preserve read-only production review; failover, `KILL`, `PURGE` and restore require explicit approval.

## Open questions

- Should the plan recommend semi-synchronous replication as a default, or leave it to the RPO decision?
- How should provider-managed binlog retention be verified without direct filesystem access?
