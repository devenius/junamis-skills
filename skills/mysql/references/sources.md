# MySQL sources

## When to load this reference

Load when recording review evidence, checking whether a claim is documented or assumed, writing the source section of a MySQL report, or resolving a version/provider disagreement. The observed server output and the provider's current page outrank every entry here.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [MySQL 8.4 Release Notes](https://dev.mysql.com/doc/relnotes/mysql/8.4/en/) | 8.4 LTS patch history, latest 8.4.13.1 (2026-11-24), DDL and InnoDB changes | 8.4.13.1 | 2026-12-08 |
| [MySQL 9.7 Release Notes](https://dev.mysql.com/doc/relnotes/mysql/9.7/en/) | 9.7 LTS patch history, latest 9.7.4.1 (2026-11-24) | 9.7.4.1 | 2026-12-08 |
| [MySQL 8.0 Release Notes](https://dev.mysql.com/doc/relnotes/mysql/8.0/en/) | 8.0 end of life April 2026, final 8.0.46 (2026-04-21) | 8.0.46 | 2026-12-08 |
| [MySQL 26.10 Release Notes](https://dev.mysql.com/doc/relnotes/mysql/26.10/en/) | Innovation line, calendar versioning, latest 26.10.0.1 (2026-11-24) | 26.10.0.1 | 2026-12-08 |
| [MySQL 8.4 Reference Manual](https://dev.mysql.com/doc/refman/8.4/en/) | Server administration, InnoDB, replication, security, types, charset, partitioning, optimization | 8.4 | 2026-12-08 |
| [MySQL 9.7 Reference Manual](https://dev.mysql.com/doc/refman/9.7/en/) | Current LTS behavior and feature floors | 9.7 | 2026-12-08 |
| [MariaDB Server all releases](https://mariadb.org/mariadb/all-releases/) | MariaDB version lines: 13.1.2 Stable (2026-11-23); 12.3.4, 11.8.10, 11.4.14 and 10.11.20 LTS | Live page | 2026-12-08 |
| [MariaDB documentation](https://mariadb.com/docs/) | MariaDB-specific syntax, types and replication | Live docs | 2026-12-08 |
| [MariaDB versus MySQL compatibility](https://mariadb.com/kb/en/mariadb-vs-mysql-compatibility/) | Known divergences to verify rather than assume | Live page | 2026-12-08 |

## Version statements used in this skill

- **As of 2026-12-08, MySQL 8.4 and 9.7 are LTS lines, and innovation releases use calendar versions after 9.7.** 8.0 reached end of life in April 2026 with 8.0.46 as the final release. Managed providers can lag these lines; check the provider.
- **MySQL 8.0 is not the current baseline.** Do not present 8.0-only behavior as current, and do not present 8.4 or 9.7 features as available on 8.0.
- **MariaDB is not MySQL with a different logo.** Version numbers, JSON handling, replication commands, collation names and some DDL differ; verify each claim on the server.
- **A managed platform can remove features.** `SUPER`, binlog access, plugins and some variables may be unavailable even on a recent version.

## Assumptions to label, not assert

| Claim | Required evidence |
|---|---|
| "The server is version X" | `SELECT VERSION()` and `@@version_comment` from the target endpoint |
| "The table is InnoDB" | `SHOW CREATE TABLE` or `information_schema.TABLES` |
| "The charset is utf8mb4" | Server, database, table, column and connection values |
| "The SQL mode is strict" | `@@global.sql_mode` and `@@session.sql_mode` |
| "The backup is restorable" | A completed restore test with date and scope |
| "The index will be used" | `EXPLAIN` on representative data, and `EXPLAIN ANALYZE` only on a safe copy |
| "The DDL is online" | The operation's online-DDL table entry for the exact version, then a measured test on a copy |
| "The replica is caught up" | `SHOW REPLICA STATUS` lag and GTID executed sets, not a single number |
| "The platform supports this setting" | Provider documentation and a parameter-group test |

## How to use sources

1. Name the exact version and page, not "the MySQL docs".
2. Record the access date; provider pages change without a MySQL release.
3. Separate "documented", "observed" and "assumed" in the report.
4. Prefer the target version's page over the current one when the server is older.
5. Never cite a benchmark, row count or timing that was not measured.
6. When a source conflicts with the live server, the live server wins; investigate why before advising.

## Sources

- Every page in the register was opened on 2026-12-08. MySQL version lines and patch releases were read from the official release notes indexes; MariaDB lines from the official MariaDB release page. No external skill recommendation applies.
