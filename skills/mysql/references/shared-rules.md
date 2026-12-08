# Shared MySQL rules

## When to load this reference

Load for the MySQL-wide rules that every child must honour: storage engine, charset, SQL mode, clustered key, DDL, replication and privileges.

## Storage engine

- InnoDB is the transactional engine: row-level locking, foreign keys, MVCC, crash recovery, redo and undo.
- MyISAM and other non-transactional engines lack crash safety and transactions. A workflow that writes to one is not atomic even if the rest uses InnoDB.
- Find mixed engines:

```sql
SELECT TABLE_SCHEMA, TABLE_NAME, ENGINE
FROM information_schema.TABLES
WHERE TABLE_SCHEMA NOT IN ('mysql','sys','performance_schema','information_schema')
  AND ENGINE <> 'InnoDB';
```

- `SHOW ENGINES;` shows what the server supports; the per-table query shows what is actually used.

## Character set and collation

- Use `utf8mb4`. The legacy `utf8` alias maps to `utf8mb3` (3 bytes) and cannot store 4-byte characters such as emoji and some scripts.
- Collation decides comparison and uniqueness. `utf8mb4_0900_ai_ci` (MySQL 8.0+) is accent- and case-insensitive; `_bin` is byte-exact; `_as_cs` is accent- and case-sensitive. MariaDB uses different collation names. Choose deliberately, especially for email, usernames and external identifiers.
- Charset is set at server, database, table, column and connection levels. Check all of them; a correct column with a `latin1` connection can still corrupt data.
- Index key length interacts with `utf8mb4`: up to 4 bytes per character.

```sql
SELECT @@character_set_server, @@collation_server, @@character_set_connection, @@collation_connection;
SELECT TABLE_SCHEMA, TABLE_NAME, COLUMN_NAME, CHARACTER_SET_NAME, COLLATION_NAME
FROM information_schema.COLUMNS
WHERE CHARACTER_SET_NAME IS NOT NULL AND CHARACTER_SET_NAME <> 'utf8mb4';
```

## SQL mode

- Strict mode (`STRICT_TRANS_TABLES` or `STRICT_ALL_TABLES`) turns silent truncation into errors. Without it, overlong strings and out-of-range numbers are clipped with warnings.
- `ONLY_FULL_GROUP_BY` rejects nonaggregated columns that are not functionally dependent.
- `NO_ZERO_DATE` and `NO_ZERO_IN_DATE` reject invalid dates.
- `ERROR_FOR_DIVISION_BY_ZERO` makes division by zero an error in strict mode.
- Check both the global and session value: clients and ORMs can change it.

```sql
SELECT @@global.sql_mode, @@session.sql_mode;
```

## Clustered primary key

- InnoDB stores row data in the primary-key index and appends the primary-key value to every secondary index.
- A narrow, stable, ordered primary key keeps secondary indexes small and inserts local. A random UUID scatters inserts and fragments pages.
- If no primary key is declared, InnoDB may use the first `UNIQUE NOT NULL` index, otherwise a hidden 6-byte row ID you cannot query or control.
- Primary-key redesign copies the whole table; decide it at create time.

## DDL

- DDL is not transactional in the business sense: it causes an implicit commit and cannot be rolled back with other work.
- Metadata locks can block the table even for operations that are otherwise online. A waiting `ALTER` can queue every later query behind it.
- `ALGORITHM` and `LOCK` clauses let you assert the expected profile:

```sql
ALTER TABLE orders ADD INDEX idx_tenant_created (tenant_id, created_at), ALGORITHM=INPLACE, LOCK=NONE;
```

- If the requested algorithm is unsupported, the statement fails instead of silently rebuilding. That is the point.
- Set a bounded `lock_wait_timeout` for the session so a blocked `ALTER` does not queue traffic indefinitely.
- On large tables, use `gh-ost` or `pt-online-schema-change` with a tested cutover rather than a direct rebuild.
- `ADD COLUMN` can be `INSTANT` on supported versions (default on 8.4), but there are row-version limits (64 row versions on 8.4; 255 as of 9.1.0) and restrictions for compressed tables, fulltext indexes and temporary tables.

## Replication and durability

- `sync_binlog=1` and `innodb_flush_log_at_trx_commit=1` bound what can be lost in a crash; loosening them trades durability for throughput. State the trade-off rather than claiming an RPO.
- `binlog_format=ROW` is the safe default for correctness with non-deterministic statements; verify the actual value and `binlog_row_image`.
- Replicas are not synchronous copies. Measure lag and understand read-your-writes before routing reads.
- GTID reduces position bookkeeping but does not prevent errant transactions or split brain.

## Privileges

- There is no native row-level security. Tenant isolation is a tenant key, views and application enforcement.
- The application account should not be `root`, should not hold `SUPER`, and should not have `FILE` unless the workload genuinely needs file import/export.
- MySQL 8.0+ supports roles and dynamic privileges; use them instead of broad global grants. `SHOW GRANTS FOR 'app'@'%';` is the evidence.
- Require TLS for remote accounts where the platform supports it (`REQUIRE SSL` / `REQUIRE X509`, `require_secure_transport=ON`).

## Destructive operations

`DROP`, `TRUNCATE`, a table-rebuilding `ALTER`, `RESET MASTER`, `PURGE BINARY LOGS`, `KILL`, failover and restore require explicit approval, a verified backup, a blast-radius statement and a rollback or containment plan. State the exact statement before running it.
