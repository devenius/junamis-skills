# Sources: SQL transactions

All sources opened on 2026-12-08.

| Source | Version / edition | URL | Supports |
|---|---|---|---|
| ISO/IEC 9075-2:2023 | 6th ed., 2023-06 (Cor 1:2026) | https://www.iso.org/standard/76584.html | Standard isolation levels and phenomena |
| PostgreSQL *Transaction Isolation* | 19.0 (released 2026-11-19) | https://www.postgresql.org/docs/current/transaction-iso.html | Read committed, repeatable read, serializable/SSI, `40001` |
| PostgreSQL *SELECT* | 19.0 | https://www.postgresql.org/docs/current/sql-select.html | Locking clause modes, `NOWAIT`, `SKIP LOCKED` |
| MySQL 8.4 *InnoDB Locking* | 8.4 LTS | https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html | Record, gap, next-key, insert-intention locks |
| SQLite *Transactions* | updated 2026-02-18 | https://sqlite.org/lang_transaction.html | Single writer, `DEFERRED`/`IMMEDIATE`/`EXCLUSIVE`, `SQLITE_BUSY` |

## Version caveats

- PostgreSQL: read uncommitted behaves as read committed; repeatable read is snapshot isolation and also prevents phantoms; serializable is SSI and aborts with `40001`.
- MySQL InnoDB: repeatable read is the default and uses next-key locking; read committed disables gap locking for many searches; `SKIP LOCKED`/`NOWAIT` require recent versions (8.0+).
- SQLite: one writer at a time; WAL gives readers a snapshot; `BEGIN IMMEDIATE` avoids a deferred upgrade failure; `busy_timeout` bounds waiting.
- Versions change. Verify against the installed server, not only the current manual.
- MySQL 8.4 and 9.7 are LTS; Innovation lines may differ.

## Not verified / not run

- No concurrent test, deadlock or benchmark was executed while writing this skill; the interleavings are illustrative.
- No numbers about throughput or latency are given, because none were measured.
