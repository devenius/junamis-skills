# MySQL operations sources

## When to load this reference

Load when recording replication, backup or privilege evidence, checking a version floor, or writing the source section of an operations review.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [MySQL 8.4 Reference Manual](https://dev.mysql.com/doc/refman/8.4/en/) | Replication, binlog, backup/recovery, `mysqldump`, accounts, privileges, roles, TLS, encryption, upgrades, online DDL | 8.4 | 2026-12-08 |
| [MySQL 9.7 Reference Manual](https://dev.mysql.com/doc/refman/9.7/en/) | Current LTS behavior | 9.7 | 2026-12-08 |
| [MySQL 8.4 Release Notes](https://dev.mysql.com/doc/relnotes/mysql/8.4/en/) | 8.4 patch history, latest 8.4.13.1 (2026-11-24) | 8.4.13.1 | 2026-12-08 |
| [MySQL 9.7 Release Notes](https://dev.mysql.com/doc/relnotes/mysql/9.7/en/) | 9.7 patch history, latest 9.7.4.1 (2026-11-24) | 9.7.4.1 | 2026-12-08 |
| [MySQL 8.0 Release Notes](https://dev.mysql.com/doc/relnotes/mysql/8.0/en/) | 8.0 end of life April 2026, final 8.0.46 (2026-04-21) | 8.0.46 | 2026-12-08 |
| [MySQL 26.10 Release Notes](https://dev.mysql.com/doc/relnotes/mysql/26.10/en/) | Innovation line, calendar versioning | 26.10.0.1 | 2026-12-08 |
| [MariaDB Server all releases](https://mariadb.org/mariadb/all-releases/) | MariaDB lines: 13.1.2 Stable (2026-11-23); 12.3.4, 11.8.10, 11.4.14, 10.11.20 LTS | Live page | 2026-12-08 |
| [MariaDB documentation](https://mariadb.com/docs/) | MariaDB replication, backup and privilege differences | Live docs | 2026-12-08 |
| [Percona XtraBackup 8.4](https://www.percona.com/doc/percona-xtrabackup/8.4/index.html) | Physical backup method | 8.4 docs | 2026-12-08 |
| [gh-ost](https://github.com/github/gh-ost) | Binlog-driven online schema change | Repository | 2026-12-08 |
| [pt-online-schema-change](https://docs.percona.com/percona-toolkit/pt-online-schema-change.html) | Trigger-based online schema change | Percona Toolkit docs | 2026-12-08 |

## Version statements used in this skill

- **MySQL 8.0 reached end of life in April 2026 (final 8.0.46).** 8.4 and 9.7 are LTS; innovation releases use calendar versions after 9.7.
- **Replication command names changed in 8.0.22–8.0.23** (`START REPLICA`, `SHOW REPLICA STATUS`, `CHANGE REPLICATION SOURCE TO`). Older servers use the `SLAVE`/`MASTER` names.
- **`mysql_native_password` is deprecated and disabled by default in newer releases.** Verify the target and the driver.
- **Roles and dynamic privileges are MySQL 8.0+.**
- **`caching_sha2_password` is the modern default.** Old drivers may need an upgrade or TLS/RSA exchange.
- **`binlog_expire_logs_seconds` is 8.0.30+; older servers use `expire_logs_days`.**
- **`--source-data` replaced `--master-data` in newer `mysqldump`.** Check the target's options.
- **`mysqlpump` may be deprecated or removed.** Check before relying on it.

## Assumptions to label, not assert

| Claim | Required evidence |
|---|---|
| "The replica is caught up" | `SHOW REPLICA STATUS` plus GTID executed sets |
| "Failover loses no data" | The replication mode, the measured lag, and an explicit RPO decision |
| "The backup restores" | A timed restore rehearsal with verification queries |
| "PITR reaches T" | Binlogs retained back to T and a replay test |
| "The app is least-privilege" | `SHOW GRANTS` and `mysql.user`/`mysql.global_grants` review |
| "The upgrade is safe" | `util.checkForServerUpgrade` on a copy plus application tests |
| "The DDL is online" | The version's online-DDL table and a measured test on a copy |

## How to use sources

1. Name the exact version and page.
2. Record the access date.
3. Separate documented, observed and assumed facts.
4. Prefer the target version's page when the server is older.
5. Never cite a restore time, lag value or benchmark that was not measured.
6. When the live server disagrees with a source, investigate the server first.

## Sources

- All pages in the register were opened on 2026-12-08. Version lines were read from the official MySQL release notes indexes and the official MariaDB release page. No external skill recommendation applies.
