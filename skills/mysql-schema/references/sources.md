# MySQL schema sources

## When to load this reference

Load when recording DDL evidence, checking a version floor, or writing the source section of a schema review.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [MySQL 8.4 Reference Manual](https://dev.mysql.com/doc/refman/8.4/en/) | InnoDB structure, data types, charset, constraints, partitioning, `ALTER TABLE` | 8.4 | 2026-12-08 |
| [Clustered and Secondary Indexes](https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html) | Clustered index, hidden row ID, primary key copied into secondary indexes | 8.4 | 2026-12-08 |
| [Online DDL Operations](https://dev.mysql.com/doc/refman/8.4/en/innodb-online-ddl-operations.html) | Per-operation instant/in-place/copy profile, locks, row-version limits (64 on 8.4; 255 as of 9.1.0) | 8.4 | 2026-12-08 |
| [MySQL 9.7 Reference Manual](https://dev.mysql.com/doc/refman/9.7/en/) | Current LTS behavior and floors | 9.7 | 2026-12-08 |
| [MySQL 8.4 Release Notes](https://dev.mysql.com/doc/relnotes/mysql/8.4/en/) | 8.4 patch history, latest 8.4.13.1 (2026-11-24) | 8.4.13.1 | 2026-12-08 |
| [MySQL 9.7 Release Notes](https://dev.mysql.com/doc/relnotes/mysql/9.7/en/) | 9.7 patch history, latest 9.7.4.1 (2026-11-24) | 9.7.4.1 | 2026-12-08 |
| [MariaDB documentation](https://mariadb.com/docs/) | MariaDB DDL, types and partitioning differences | Live docs | 2026-12-08 |
| [MariaDB versus MySQL compatibility](https://mariadb.com/kb/en/mariadb-vs-mysql-compatibility/) | Divergences to verify, including JSON and collations | Live page | 2026-12-08 |

## Version statements used in this skill

- **`CHECK` is enforced only from MySQL 8.0.16.** Before that it is parsed and ignored; test with a failing insert.
- **Instant column add exists from 8.0.12 and is the default algorithm on 8.4.** Row-version limits apply: 64 on 8.4, 255 as of 9.1.0.
- **Invisible and descending indexes are MySQL 8.0+.** Older servers accept some syntax without the behavior.
- **The primary key is copied into every secondary index.** This is InnoDB architecture, not a tuning detail.
- **A partitioned InnoDB table cannot have foreign keys, and every unique key must include the partitioning column.**
- **MariaDB is not interchangeable with MySQL for DDL.** Collation names, JSON handling and partitioning support differ.

## Assumptions to label, not assert

| Claim | Required evidence |
|---|---|
| "The table is InnoDB" | `SHOW CREATE TABLE` or `information_schema.TABLES` |
| "The charset is utf8mb4 everywhere" | Server, database, table, column and connection values |
| "This ALTER is online" | The version's online-DDL table plus a measured test on a copy |
| "The CHECK is enforced" | A version check (8.0.16+) and a failing insert |
| "The unique index prevents duplicates" | An adversarial duplicate insert, including `NULL` cases |
| "The index will be used" | `EXPLAIN` on representative data |
| "Partition pruning works" | `EXPLAIN` showing only the intended partitions |

## How to use sources

1. Name the exact version and page, not "the MySQL docs".
2. Record the access date.
3. Separate documented, observed and assumed facts.
4. Prefer the target version's page when the server is older.
5. Never cite a benchmark, row count or timing that was not measured.
6. When a source conflicts with the live server, the live server wins; investigate first.

## Sources

- All pages in the register were opened on 2026-12-08. Version lines were read from the official MySQL release notes indexes and the official MariaDB release page. No external skill recommendation applies.
