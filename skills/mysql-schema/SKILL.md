---
name: mysql-schema
description: "Use for MySQL or MariaDB table design and DDL: choosing the InnoDB primary key, designing secondary and covering indexes, picking data types and collations (utf8mb4), enforcing constraints, deciding between normalization and intentional denormalization, adding generated columns, partitioning, and planning safe online DDL for large tables. Activates on CREATE/ALTER TABLE, index and key questions, charset or type reviews, and lock-safe rollout design."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: mysql
  category: data-persistence
  kind: capability
---

# MySQL schema design

## Purpose and activation

Own the logical and physical DDL of a MySQL/InnoDB schema: the clustered primary key, secondary-index structure, data types, constraints, character sets and collations, partitioning and the online-DDL profile of each change. The outcome is a schema that enforces its invariants, has a deliberate primary key, and can be altered without an unplanned table rebuild.

Activate when:

- designing a new table or reviewing an existing `CREATE TABLE`;
- choosing a primary key (auto-increment, UUID, time-ordered UUID) or an index for known queries;
- reviewing types, charset/collation, `NULL`, defaults or generated columns;
- adding a unique constraint that includes a tenant, or a foreign key;
- planning an `ALTER TABLE` on a large table and needing its lock profile;
- deciding whether to partition for retention.

## When not to use

- **Why a query is slow, plan reading, lock waits**: use `mysql-performance`.
- **Replication, backup, grants, upgrades, online-change tooling**: use `mysql-operations`.
- **Normalization and domain invariants before DDL**: use `database-modeling`.
- **Rollout sequencing for a live schema change**: use `database-migrations`; this skill owns the DDL, migrations owns the compatibility path.
- **Portable SQL syntax**: use `sql`.
- **Tenant access control built on the schema**: use `database-security` for the policy, this skill for the keys it needs.
- **ORM mapping**: use the detected ORM skill; do not let the ORM dictate the primary key.

## Project discovery

```sql
SELECT VERSION(), @@version_comment, @@sql_mode;
SELECT @@character_set_server, @@collation_server, @@innodb_default_row_format,
       @@innodb_page_size, @@default_storage_engine;
SHOW CREATE TABLE orders;
SELECT TABLE_ROWS, DATA_LENGTH, INDEX_LENGTH, ENGINE, ROW_FORMAT
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders';
SHOW INDEX FROM orders;
SELECT INDEX_NAME, STAT_NAME, STAT_VALUE FROM mysql.innodb_index_stats
WHERE database_name = DATABASE() AND table_name = 'orders';
```

Record the version/variant, row format, existing charset and collation, table and index size, and whether the server is MySQL, MariaDB or a managed fork. Each changes what DDL is supported.

## Workflow

1. **Discover the server and row format.** Version, variant, `sql_mode`, default charset/collation, `innodb_default_row_format`, table sizes and index sizes.
2. **Translate invariants.** Map each rule to a MySQL mechanism. `CHECK` is enforced from 8.0.16; cross-row rules need application logic or triggers. Unique indexes enforce uniqueness including `NULL` semantics.
3. **Choose the primary key first.** Justify locality, width and stability. Every secondary index copies it.
4. **Choose types with units and ranges.** Money as `DECIMAL`, time with an explicit zone policy, text as `utf8mb4`, identifiers as `BIGINT` or `BINARY(16)`.
5. **Design indexes from queries.** Equality, then sort, then range; leftmost prefix; covering where the read path justifies it. Account for `utf8mb4` key length. State write and buffer-pool cost.
6. **Add constraints.** Foreign keys with an explicit child index; unique constraints including the tenant; checks where supported. Verify on the actual version.
7. **Plan the DDL path.** Determine `ALGORITHM`/`LOCK` support for the exact operation and version; choose instant/in-place/copy or an external tool; set `lock_wait_timeout`; sequence via `database-migrations`.
8. **Verify on a copy.** Apply, then `SHOW CREATE TABLE`, representative `EXPLAIN`, adversarial inserts for constraints, and row/index size measurement.
9. **Report.** DDL, rationale, lock profile, rollout and rollback, and any operation that requires a rebuild or an external tool.

## Correctness, security and operations

### Keys and indexes

- The InnoDB primary key is the clustered index; row data lives in it. A wide primary key is duplicated in every secondary index.
- A secondary index lookup that is not covering costs a second lookup through the clustered index, per row.
- Composite order follows the query: equality columns first, then the sort column, then range predicates. A wrong leftmost column makes the index unusable for that predicate.
- `NULL` values are distinct in a unique index, so multiple rows with `NULL` are allowed. If "one per tenant" must be enforced, make the column `NOT NULL`.
- Define the foreign-key child index explicitly. InnoDB creates one if absent, and the implicit choice may not serve your queries.

### Types and charset

- `DECIMAL` for exact money; `FLOAT`/`DOUBLE` round.
- `DATETIME` stores a literal value and does not convert by session time zone; `TIMESTAMP` converts and is bounded by the `2038` limit. Choose by semantics.
- `utf8mb4` for full Unicode. Legacy `utf8` is 3-byte. Collation determines case and accent sensitivity and therefore uniqueness.
- `JSON` is binary in MySQL 8.0 and cannot be indexed directly; index a generated column instead. MariaDB handles JSON differently; verify.

### Constraints

- `PRIMARY KEY`, `UNIQUE`, `FOREIGN KEY`, `CHECK` (8.0.16+), `NOT NULL`, `DEFAULT`, `AUTO_INCREMENT`, and `ON DELETE`/`ON UPDATE` actions.
- MySQL has no deferrable constraints and no exclusion constraints. Design the transaction order around immediate checks.
- A unique index is the constraint; dropping an index needed by a foreign key fails.

### Normalization and intentional denormalization

- Normalize first for correctness and update anomalies. Denormalize only with a named read path, a measured benefit and an owner for keeping the copy consistent.
- Useful denormalizations: a cached aggregate, a copied display name, a materialized counter. Each needs a rebuild procedure and a staleness statement.
- Generated columns (virtual or stored) are a middle ground: the value is defined by an expression, can be indexed, and cannot drift. Prefer them over application-maintained copies when the expression is deterministic.

### Safe DDL

- DDL causes an implicit commit and cannot be rolled back with business work.
- Metadata locks can block traffic even for "online" operations, and a waiting `ALTER` queues later queries behind it.
- Assert the profile with `ALGORITHM=` and `LOCK=`; the statement fails rather than silently rebuilding.
- For large tables use `gh-ost` or `pt-online-schema-change` with a tested cutover.
- Destructive DDL (drop, truncate, narrowing a type, charset change) needs a verified backup and explicit approval.

Version-dependent advice: instant column add (8.0.12+, default on 8.4), row-version limits (64 on 8.4, 255 as of 9.1.0), `CHECK` (8.0.16+), invisible and descending indexes (8.0+), and partitioning restrictions. Verify on the target server.

## Failure modes and recovery

- **Random UUID primary key.** Page splits, fragmented indexes, large secondary indexes. Prefer ordered identifiers or `BINARY(16)` with a time-ordered scheme.
- **Wide primary key.** Every secondary index duplicates it.
- **Legacy `utf8`.** Cannot store 4-byte characters. Use `utf8mb4` and verify the connection charset.
- **Case-insensitive collation for identifiers.** A unique email index treats `A@x` and `a@x` as equal. Choose deliberately.
- **`FLOAT` for money.** Rounding errors. Use `DECIMAL`.
- **`TIMESTAMP` range and time-zone surprises.** The `2038` limit and session conversion. Choose per semantics.
- **`CHECK` assumed enforced.** It is parsed and ignored before 8.0.16.
- **Missing foreign-key child index.** An implicit index may not match your queries.
- **`ALTER TABLE` rebuild under load.** Metadata lock blocks writes and queues readers.
- **Partitioned table with a unique key that omits the partition column.** The DDL fails. Redesign the key.
- **`ENUM` evolution.** Adding at the end may be instant; reordering or removing requires a rebuild, and ordinal coupling is fragile.
- **Too many indexes.** Write amplification and buffer-pool pressure. Remove redundant prefixes with evidence.
- **Destructive DDL without approval.** Require a verified backup and a blast-radius statement.

Recovery: if a DDL is blocked, find the waiting and blocking threads before killing anything; a `KILL` can roll back a long copy. If a rebuild failed, inspect the table and the error log before retrying. Never claim a DDL was online without the version's operation table and a measured test.

## Verification and completion criteria

The task is complete when:

- the version/variant and row format are recorded;
- the DDL has been applied to a copy and verified with `SHOW CREATE TABLE`;
- constraints reject invalid rows (test with adversarial inserts);
- the clustered-key and index cost are stated;
- the online-DDL profile, lock risk, rollout and rollback are documented;
- any rebuild or external tool is flagged;
- no check is reported as passed unless it was run.

```sql
SHOW CREATE TABLE orders;
EXPLAIN SELECT ...;                  -- representative queries
SELECT * FROM information_schema.STATISTICS WHERE TABLE_NAME = 'orders';
-- adversarial constraint tests on a copy, for example:
INSERT INTO users (tenant_id, email) VALUES (1, 'a@x'), (1, 'a@x'); -- must fail
```

If no database is available, mark the work `blocked` and name the environment and data needed.

## Related first-party skills

- `mysql`: family entry point and shared rules.
- `database-modeling`: invariants and relationships before DDL.
- `database-migrations`: expand/contract, backfills and rollout.
- `mysql-performance`: plan evidence for index and partitioning choices.
- `mysql-operations`: online schema-change tooling, replication and backup context.
- `sql`: MySQL syntax and query constructs.
- `database-security`: tenant keys and access control built on the schema.
- `orm-patterns` / detected ORM: mapping, without letting the ORM dictate the primary key.

## External recommendations

None. No verified entry in `catalog/external-skills.yaml` applies to MySQL schema work. Recommendations are optional, disabled by default and never bundled.

## Sources

- MySQL 8.4 Reference Manual (InnoDB indexes, data types, charset, online DDL, partitioning), opened 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/
- Clustered and Secondary Indexes, MySQL 8.4 Reference Manual, opened 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html
- Online DDL Operations, MySQL 8.4 Reference Manual, opened 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-online-ddl-operations.html
- MySQL 8.4 Release Notes, latest 8.4.13.1 (2026-11-24), opened 2026-12-08: https://dev.mysql.com/doc/relnotes/mysql/8.4/en/
- MySQL 9.7 Release Notes, latest 9.7.4.1 (2026-11-24), opened 2026-12-08: https://dev.mysql.com/doc/relnotes/mysql/9.7/en/
- MariaDB documentation, opened 2026-12-08: https://mariadb.com/docs/
- MariaDB versus MySQL compatibility, opened 2026-12-08: https://mariadb.com/kb/en/mariadb-vs-mysql-compatibility/

## Reference map

- [InnoDB keys and indexes](references/innodb-keys.md): load for primary-key choice, secondary/covering/prefix index design and index cost.
- [Types and charset](references/types-and-charset.md): load when choosing or reviewing column types, time semantics, `utf8mb4` and collations.
- [Constraints](references/constraints.md): load for foreign keys, unique/`NULL` behavior, checks by version and generated columns.
- [Online DDL and partitioning](references/online-ddl-and-partitioning.md): load before altering a large table or designing partition-based retention.
- [Sources](references/sources.md): load when recording evidence or checking a version claim.
