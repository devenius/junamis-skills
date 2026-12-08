---
name: mysql-operations
description: "Use for running MySQL or MariaDB over time: binary-log and GTID replication, read/write splitting and promotion, backups and point-in-time recovery, restoring and timing a restore, account and privilege hardening with TLS, online schema-change tooling, major-version upgrades, monitoring and incident-safe failover. Activates on replica lag, PITR design, grant audits, a 400 GB ALTER, an upgrade plan, or a split-brain or failover decision."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: mysql
  category: data-persistence
  kind: capability
---

# MySQL operations

## Purpose and activation

Own running MySQL over time: replication and GTID, backups and point-in-time recovery, privileges and account security, online schema-change operations, upgrades, monitoring and failover. The outcome is a server whose restore has been timed, whose replica lag and failover behavior are known, and whose accounts follow least privilege.

Activate when:

- designing backups and PITR for an RPO/RTO target;
- adding a replica, routing reads, or documenting promotion;
- auditing accounts (`root`/`SUPER` used by an application);
- adding a column or index to a very large table without blocking writes;
- upgrading between major versions;
- responding to replica lag, errant GTID transactions or split brain;
- designing monitoring and binlog retention.

## When not to use

- **A single slow query or lock wait**: use `mysql-performance`.
- **Table, index or type design**: use `mysql-schema`.
- **Application migration files and rollout order**: use `database-migrations`.
- **Provisioning the instance or parameter group**: the cloud/platform skill.
- **Cross-engine RPO/RTO and restore method**: use `database-reliability`; this skill supplies MySQL mechanics.
- **Least-privilege policy beyond MySQL accounts**: use `database-security`.
- **A live outage**: stabilize with `reliability-incident-response` first.

## Project discovery

```sql
SELECT VERSION(), @@version_comment;
SELECT @@log_bin, @@binlog_format, @@binlog_row_image, @@server_id;
SELECT @@gtid_mode, @@enforce_gtid_consistency;
SELECT @@sync_binlog, @@innodb_flush_log_at_trx_commit;
SELECT @@expire_logs_days, @@binlog_expire_logs_seconds;   -- version-dependent names
SHOW REPLICA STATUS\G        -- SHOW SLAVE STATUS on older servers
SHOW BINARY LOGS;
SHOW GRANTS FOR CURRENT_USER();
SELECT user, host, plugin, account_locked, password_expired FROM mysql.user;
```

Record the version/variant, primary/replica topology, GTID state, binlog format and retention, durability settings, last backup and last proven restore, the accounts in use and the managed platform. On a managed service, some of these are unavailable; use the provider console instead.

## Workflow

1. **Establish the requirement and topology.** RPO/RTO, retention, current layout, GTID status, binlog retention, backup method, managed platform and accounts.
2. **Inventory the server.** Version/variant, `log_bin`, `binlog_format`, `gtid_mode`, `sync_binlog`, `innodb_flush_log_at_trx_commit`, replication health, last backup, last restore, privileges.
3. **Fix durability before claiming an RPO.** `sync_binlog=1` and `innodb_flush_log_at_trx_commit=1` bound what a crash can lose; state the throughput trade-off.
4. **Design backup and PITR.** A consistent full backup plus binlog archiving; retention and encryption; a target restore semantic (time or GTID).
5. **Rehearse.** Restore to an isolated instance, replay binlogs to a time/GTID, verify data and application queries, and measure elapsed time against RTO.
6. **Design replication and failover.** Choose async or semi-sync against the RPO; monitor lag and GTID gaps; document promotion, client reconnection and old-primary rejoin or rebuild.
7. **Harden accounts.** Least-privilege roles, no application `root`, TLS-required accounts, no expired or default passwords, audited grants.
8. **Prepare schema-change operations.** Choose the online mechanism, test cutover on a copy, bound the copy rate, plan abort and cleanup.
9. **Plan the upgrade.** Run the upgrade checker on a copy, validate replication and queries, schedule with a fallback.
10. **Report.** Mechanisms, evidence, residual risk, runbook and open decisions. Do not claim a restore or failover succeeded unless it was performed.

## Correctness, security and operations

### Replication

- Binary log plus relay logs; `ROW` format is the safe default for correctness.
- GTID (`gtid_mode=ON`, `enforce_gtid_consistency=ON`) simplifies failover but does not prevent errant transactions or split brain.
- MySQL 8.0.22+ prefers `START REPLICA`/`SHOW REPLICA STATUS`; 8.0.23+ uses `CHANGE REPLICATION SOURCE TO`. Older servers use `CHANGE MASTER TO`/`START SLAVE`. MariaDB has its own command set.
- `Seconds_Behind_Source` (formerly `Seconds_Behind_Master`) is a coarse gauge; check the GTID executed set and relay-log state too.
- Semi-synchronous replication reduces the loss window but is not a guarantee of zero loss; confirm what the timeout does.
- Replication filters cause drift between nodes. Treat a filtered replica as a different dataset for failover.
- A promoted replica loses the unreplicated tail. That is an RPO decision, not a detail.

### Backups and PITR

- Logical: `mysqldump --single-transaction` for InnoDB consistency; include routines, triggers and events; record binlog coordinates (the option name for source data changed across versions). `mysqlpump` may be deprecated or removed; check.
- Physical: Percona XtraBackup, a filesystem snapshot after `FLUSH TABLES WITH READ LOCK` (or a provider snapshot), or the `CLONE` plugin.
- Encrypt backups, keep off-site copies, and test retention.
- PITR = full backup + the binlogs since it. `mysqlbinlog` can replay to a stop position, time or GTID.
- A backup without a timed restore is a hypothesis. Restore to a new instance and verify object counts and application queries.

### Privileges and TLS

- `CREATE USER`, `ALTER USER`, `GRANT`, `REVOKE`, `SHOW GRANTS`.
- `caching_sha2_password` is the modern default; `mysql_native_password` is deprecated and disabled by default in newer releases. Verify on the target.
- Roles and dynamic privileges are MySQL 8.0+; avoid `SUPER` where a specific dynamic privilege exists.
- `mysql.global_grants` holds dynamic privileges on 8.0+.
- Require TLS for remote accounts (`REQUIRE SSL`/`X509`) and consider `require_secure_transport`.
- Enable `FILE` and `PROCESS` only for accounts that need them.

### Online schema change

- Assert `ALGORITHM`/`LOCK`; set `lock_wait_timeout`.
- `gh-ost` (binlog-driven) or `pt-online-schema-change` (trigger-driven) for large tables.
- Cutover still takes a brief metadata lock. Test on a copy, throttle against lag, verify row counts, and keep the old table.

### Upgrades

- Use `mysqlsh` `util.checkForServerUpgrade` on a copy.
- Removed/deprecated features, reserved words, optimizer changes and replication compatibility must be checked against the target release notes.
- Downgrade after writes is generally unsafe; the fallback is a backup restore.
- MariaDB upgrade paths differ from MySQL.

### Monitoring

`SHOW GLOBAL STATUS`, `performance_schema`, the `sys` schema, replica lag, `Slave_open_temp_tables` (older name), binlog growth, disk headroom, connection saturation, InnoDB deadlocks, buffer-pool health, backup/restore age and the error log. Alert on symptoms users feel, not on every counter.

## Failure modes and recovery

- **Untested backup.** A dump that was never restored, or one missing routines/triggers/events. Rehearse and verify object counts.
- **Inconsistent logical backup.** `mysqldump` without `--single-transaction` under writes; MyISAM tables; DDL during the dump.
- **Binlog purged too early.** PITR cannot reach the target. Set retention against the RPO and audit growth.
- **Replica promoted while lagging.** Silent loss of the unreplicated tail. Check lag, GTID executed sets and relay-log state.
- **Errant transactions and GTID gaps.** A write on the wrong node, or a filter, breaks failover. Detect and resolve deliberately.
- **Split brain.** Two writable primaries. Use a single writable endpoint, fencing or an orchestrator with quorum.
- **`SUPER` application account.** Full control including replication and file access.
- **Weak auth or TLS.** Deprecated plugin or unencrypted remote connections.
- **Online schema change gone wrong.** Trigger conflicts, foreign keys, cutover under load. Test on a copy.
- **`RESET MASTER`/`PURGE BINARY LOGS` on a live topology.** Breaks replicas and PITR. Require approval and a topology check.
- **Upgrade without the checker.** Removed features and reserved words break the application.
- **Destructive operations without approval.** `DROP`, `TRUNCATE`, `KILL`, failover, `RESET MASTER`, `PURGE BINARY LOGS` and restore need explicit approval and a blast-radius statement.

Recovery: on lag, find the long query or DDL on the replica and the write burst on the source; on a broken replica, prefer rebuild from a fresh backup over guesswork; on split brain, fence first, then reconcile data with a documented source of truth.

## Verification and completion criteria

The task is complete when:

- RPO/RTO and the version are recorded;
- a backup plus binlog restore has been performed and timed (or explicitly marked unverified);
- replication lag and GTID state were checked;
- accounts follow least privilege with TLS where required;
- the upgrade checker or equivalent was run on a copy;
- the runbook exists;
- unperformed failover or restore steps remain marked unverified;
- no restore, failover or lag value is claimed without evidence.

```sql
SHOW REPLICA STATUS\G
SHOW BINARY LOGS;
SHOW GRANTS FOR 'app'@'%';
SELECT * FROM mysql.user WHERE user = 'app';
-- PITR rehearsal on an isolated instance:
-- mysqlbinlog --stop-datetime="..." mysql-bin.000123 | mysql -h restore-host
```

If the environment or binlogs are unavailable, mark the work `blocked` and name what is needed.

## Related first-party skills

- `mysql`: family entry point and shared rules.
- `database-reliability`: cross-engine RPO/RTO, restore rehearsal and failover method.
- `database-security`: least privilege, encryption and audit.
- `mysql-performance`: binlog/buffer-pool impact and connection behavior.
- `mysql-schema`: online schema-change and partitioning operations.
- `database-migrations`: rollout sequencing for schema changes.
- `observability`: metrics, logs and alert routing.
- `reliability-incident-response` / `reliability-rollback`: live recovery and application rollback.
- `devops-deployment`: maintenance windows and upgrade sequencing.

## External recommendations

None. No verified entry in `catalog/external-skills.yaml` applies to MySQL operations. The Percona, gh-ost and MariaDB documentation cited below are sources, not bundled skills. Recommendations are optional, disabled by default and never bundled.

## Sources

- MySQL 8.4 Reference Manual (replication, binary log, backup and recovery, `mysqldump`, account management, privileges, roles, TLS, encryption, upgrades, online DDL), opened 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/
- MySQL 8.4 Release Notes, latest 8.4.13.1 (2026-11-24), opened 2026-12-08: https://dev.mysql.com/doc/relnotes/mysql/8.4/en/
- MySQL 9.7 Release Notes, latest 9.7.4.1 (2026-11-24), opened 2026-12-08: https://dev.mysql.com/doc/relnotes/mysql/9.7/en/
- MySQL 8.0 Release Notes, final 8.0.46 (2026-04-21), end of life April 2026, opened 2026-12-08: https://dev.mysql.com/doc/relnotes/mysql/8.0/en/
- MariaDB Server all releases, opened 2026-12-08: https://mariadb.org/mariadb/all-releases/
- MariaDB documentation, opened 2026-12-08: https://mariadb.com/docs/
- Percona XtraBackup 8.4 documentation, opened 2026-12-08: https://www.percona.com/doc/percona-xtrabackup/8.4/index.html
- gh-ost repository, opened 2026-12-08: https://github.com/github/gh-ost
- pt-online-schema-change documentation, opened 2026-12-08: https://docs.percona.com/percona-toolkit/pt-online-schema-change.html

## Reference map

- [Replication](references/replication.md): load for binlog/GTID, async versus semi-sync, lag, promotion, errant transactions and split brain.
- [Backup and PITR](references/backup-and-pitr.md): load for logical/physical backup, binlog replay, restore rehearsal and retention.
- [Privileges and TLS](references/privileges.md): load for account inventory, roles, dynamic privileges, authentication plugins and TLS.
- [Online DDL and upgrades](references/online-ddl-and-upgrades.md): load before a large schema change or a major-version upgrade.
- [Sources](references/sources.md): load when recording evidence or checking a version claim.
