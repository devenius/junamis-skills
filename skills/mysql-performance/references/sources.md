# MySQL performance sources

## When to load this reference

Load when recording plan evidence, checking a feature floor, or writing the source section of a performance review.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [MySQL 8.4 Reference Manual](https://dev.mysql.com/doc/refman/8.4/en/) | Optimization, `EXPLAIN`, optimizer statistics, InnoDB locking, buffer pool, `performance_schema`, slow query log | 8.4 | 2026-12-08 |
| [EXPLAIN Output Format](https://dev.mysql.com/doc/refman/8.4/en/explain-output.html) | Columns, join types and `Extra` values | 8.4 | 2026-12-08 |
| [InnoDB Locking](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html) | Record, gap, next-key, insert-intention and AUTO-INC locks; READ COMMITTED gap behavior | 8.4 | 2026-12-08 |
| [MySQL 9.7 Reference Manual](https://dev.mysql.com/doc/refman/9.7/en/) | Current LTS behavior | 9.7 | 2026-12-08 |
| [MySQL 8.4 Release Notes](https://dev.mysql.com/doc/relnotes/mysql/8.4/en/) | 8.4 patch history, latest 8.4.13.1 (2026-11-24) | 8.4.13.1 | 2026-12-08 |
| [MySQL 9.7 Release Notes](https://dev.mysql.com/doc/relnotes/mysql/9.7/en/) | 9.7 patch history, latest 9.7.4.1 (2026-11-24) | 9.7.4.1 | 2026-12-08 |
| [Use The Index, Luke!](https://use-the-index-luke.com/) | Index and pagination reasoning, vendor-neutral | Live site | 2026-12-08 |
| [MariaDB documentation](https://mariadb.com/docs/) | MariaDB differences in statistics, locks and commands | Live docs | 2026-12-08 |

## Version statements used in this skill

- **`EXPLAIN ANALYZE` is MySQL 8.0.18+ and executes the statement.** Refuse it on production writes.
- **Hash joins are 8.0.18+.** Plans and `Extra` output differ from nested loops.
- **Histograms are 8.0+.** `ANALYZE TABLE ... UPDATE HISTOGRAM`.
- **`SKIP LOCKED` and `NOWAIT` are 8.0+.** Queue patterns on 5.7 need another approach.
- **`performance_schema.data_locks` and `data_lock_waits` are 8.0+.** Older servers use `information_schema.INNODB_LOCKS`/`INNODB_LOCK_WAITS`.
- **`innodb_redo_log_capacity` is 8.0.30+.** Older servers use the log-file settings.
- **`log_slow_extra` is 8.0.14+.**

## Assumptions to label, not assert

| Claim | Required evidence |
|---|---|
| "This index will be used" | `EXPLAIN` on representative data |
| "The query takes X ms" | A measured timing with dataset, cache state and concurrency |
| "The plan improved" | Before/after `EXPLAIN` and rows examined |
| "This is a deadlock cause" | `SHOW ENGINE INNODB STATUS` or `performance_schema` lock data |
| "The pool is too small/large" | Connection counts, wait metrics and memory headroom |
| "The buffer pool is the bottleneck" | Physical reads, wait-free counters and latency, not hit ratio alone |

## How to use sources

1. Name the exact version and page.
2. Record the access date.
3. Separate documented, observed and assumed facts.
4. Prefer the target version's page when the server is older.
5. Never cite a benchmark or timing that was not measured.
6. When the live server disagrees with a source, investigate the server first.

## Sources

- All pages in the register were opened on 2026-12-08. Version lines were read from the official MySQL release notes indexes. No external skill recommendation applies.
