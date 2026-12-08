# Server variants and versions

## When to load this reference

Load when the answer depends on which MySQL-family server is running, when a feature may not exist on the target, or before an upgrade or a compatibility claim.

## Identify before advising

```sql
SELECT VERSION() AS version, @@version_comment AS comment, @@innodb_version AS innodb_version;
SELECT @@version_compile_os AS os, @@version_compile_machine AS machine;
SHOW VARIABLES LIKE 'have_ssl';
```

`VERSION()` alone is not enough. A managed fork can keep the MySQL version prefix while removing features; `@@version_comment` and the provider console usually name the platform. Record all three values with the date.

## The families as of 2026-12-08

| Family | Current lines | Notes |
|---|---|---|
| Oracle MySQL LTS | 8.4 (8.4.13.1, 2026-11-24) and 9.7 (9.7.4.1, 2026-11-24) | 8.4 was the first LTS. 9.7 is the newer LTS. 8.0 reached end of life in April 2026 (final 8.0.46). |
| Oracle MySQL Innovation | 26.10 (26.10.0.1, 2026-11-24) | Calendar versioning `YY.M` after 9.7. Short support window; not the production default. |
| MariaDB | 13.1 Stable, 12.3 LTS, 11.8 LTS, 11.4 LTS, 10.11 LTS | Version numbering and features diverge from MySQL; see below. |
| Percona Server | Tracks upstream majors | Adds engines and instrumentation; verify what the specific build exposes. |
| Managed | Aurora MySQL, RDS for MySQL, Cloud SQL for MySQL, Azure Database | Admin surface, binlog access, plugins and settings vary by platform and version. |

Do not assume the newest line is installed. Read the server, the manifest or the provider console.

## Where variants diverge

- **JSON**: MySQL has a native binary `JSON` type and JSON functions. MariaDB's JSON support is historically an alias over `LONGTEXT` with validation rather than a distinct binary type; function coverage and indexing options differ. Verify with `SHOW CREATE TABLE` on the target.
- **`RETURNING` and sequences**: MariaDB supports `RETURNING` for some statements and sequences; MySQL does not have the same syntax. Do not paste MariaDB DDL or DML into MySQL.
- **Replication commands**: MySQL 8.0.22+ prefers `START REPLICA`/`SHOW REPLICA STATUS` and 8.0.23+ `CHANGE REPLICATION SOURCE TO`; older servers use `START SLAVE`/`CHANGE MASTER TO`. MariaDB keeps its own command set and GTID implementation. Read the target's syntax.
- **Privileges**: MySQL 8.0+ has roles and dynamic privileges; older MySQL and some MariaDB versions differ. `SUPER` was split into dynamic privileges in 8.0.
- **Charset defaults**: MySQL 8.0+ defaults to `utf8mb4` and a `_0900_` collation. MariaDB uses `utf8mb4` with different collation names (for example UCA-based collations). Never copy a collation name across products without checking.
- **Partitioning**: both support native partitioning, but engine support and restrictions differ. MySQL InnoDB does not support foreign keys on partitioned tables.
- **Removed features**: `mysql_native_password` is deprecated and disabled by default in newer MySQL releases; `mysqlpump` has been deprecated/removed in newer lines. Check the target release notes instead of assuming a tool exists.

## Version floors worth stating explicitly

| Feature | Floor | Caveat |
|---|---|---|
| `CHECK` constraint enforcement | MySQL 8.0.16 | Parsed and ignored before that. |
| `EXPLAIN ANALYZE` | MySQL 8.0.18 | It executes the statement. |
| Hash joins | MySQL 8.0.18 | Plan shape and `Extra` output differ from nested loops. |
| Roles | MySQL 8.0 | MariaDB roles exist in some versions with different behavior. |
| Invisible indexes | MySQL 8.0 | Useful for testing index removal. |
| Descending indexes | MySQL 8.0 | Older versions accept the syntax but ignore direction. |
| `SKIP LOCKED` / `NOWAIT` | MySQL 8.0 | Needed for queue patterns. |
| Instant add column | MySQL 8.0.12, refined later | Default algorithm on 8.4, with row-version limits. |
| `innodb_redo_log_capacity` | MySQL 8.0.30 | Replaces the older log-file settings. |
| Calendar versions | After MySQL 9.7 | `26.7`, `26.10`, ... |

Always confirm the floor on the actual server; a managed platform can lag or disable a feature.

## Managed-platform checks

- Who is the admin? `SYSTEM_USER`/`SUPER` often unavailable; `rds_superuser` or provider roles instead.
- Is binary logging available, and can you read binlogs for PITR?
- Can you set the parameter, or only through a parameter group with a reboot?
- Are plugins, `LOAD DATA LOCAL`, `SELECT INTO OUTFILE` and `CLONE` available?
- What backup and PITR does the provider already provide, and how long is retention?

If the platform cannot do it, say so and use the provider's control instead of presenting an unavailable feature as implemented.
