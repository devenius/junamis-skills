---
id: mysql-schema
status: planned
kind: capability
category: data-persistence
family: mysql
title: "Build and operate MySQL or compatible databases: InnoDB, types, constraints and indexes"
updated: 2026-12-07
---

# `mysql-schema` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns MySQL/InnoDB physical and logical DDL: the clustered primary key, secondary-index structure, data types, constraints, index design, partitioning, character sets and collations, and the online-DDL profile of each change. The outcome is a schema that enforces its invariants, has a deliberate primary key, and can be altered without an unplanned table rebuild.

It does not own the rollout process (`database-migrations`), plan analysis (`mysql-performance`), or backup/replication (`mysql-operations`). MariaDB differences must be called out rather than assumed compatible.

## Activation boundary

- Positive: "Choose a primary key for a high-insert `events` table in InnoDB: `AUTO_INCREMENT BIGINT`, random UUID, or time-ordered UUID."
- Positive: "Add a nullable column and a secondary index to a 300 GB table with minimal locking."
- Positive: "We store money in `FLOAT` and timestamps in `DATETIME`; review the types."
- Positive: "Design a unique constraint that includes the tenant, and explain how the index is ordered."
- Positive: "Can we partition this table by month while keeping the primary key?"
- Negative: "Why does this query do a full scan?" — `mysql-performance`.
- Negative: "Set up a replica." — `mysql-operations`.
- Negative: "Design the normalization and invariants." — `database-modeling`.
- Negative: "Implement zero-downtime deploy sequencing." — `database-migrations`.

## Topics to author

- **Clustered primary key.** InnoDB stores rows in PK order; every secondary index stores the PK value as its row pointer. Consequences: a wide or random PK inflates every index and causes page splits; `AUTO_INCREMENT BIGINT` gives locality; random UUIDs hurt insert throughput; time-ordered UUIDs are a compromise. Tables without an explicit PK get a hidden 6-byte row ID, and you lose control.
- **Secondary index structure.** B-tree, leftmost-prefix rule, covering indexes (all selected columns present), index condition pushdown, prefix indexes for long strings, index key length limits, descending indexes (8.0+), invisible indexes (8.0+) for safe removal testing, and the cost of each index on writes and buffer pool.
- **Data types.** `TINYINT`/`SMALLINT`/`INT`/`BIGINT` signed versus `UNSIGNED`; `DECIMAL` for exact money; `FLOAT`/`DOUBLE` pitfalls; `DATETIME` versus `TIMESTAMP` (range, time-zone conversion, `2038` limit); `DATE`; `CHAR` versus `VARCHAR` versus `TEXT`; `BLOB`; `ENUM`/`SET` and their evolution cost; `JSON` (binary in 8.0, no direct index except generated columns); generated columns (virtual/stored); `BIT`; `YEAR`; UUID storage as `BINARY(16)` versus `CHAR(36)`.
- **Character sets and collations.** `utf8mb4` for full Unicode; `utf8` is 3-byte and cannot store emoji; collation determines case and accent sensitivity and therefore uniqueness (`utf8mb4_0900_ai_ci` versus `_bin` or `_as_cs` in 8.0; MariaDB naming differs). Index length limits interact with `utf8mb4` (up to 4 bytes per character). Set at server, database, table and column level and check for mixed values.
- **Constraints.** `PRIMARY KEY`, `UNIQUE`, `FOREIGN KEY` (requires an index on the child; InnoDB creates one if absent), `CHECK` (enforced from 8.0.16; parsed but ignored earlier), `NOT NULL`, `DEFAULT`, `AUTO_INCREMENT`, and `ON DELETE`/`ON UPDATE` actions. There are no deferrable constraints and no exclusion constraints.
- **Index and constraint interaction.** A foreign key needs an index on both sides; a unique index is a constraint; dropping an index needed by a foreign key fails; `NULL` values are distinct in unique indexes, so multiple `NULL`s are allowed.
- **Online DDL.** `ALGORITHM=INSTANT|INPLACE|COPY`, `LOCK=NONE|SHARED|EXCLUSIVE`; adding a column, index, or changing a default may be instant or in-place depending on version and row format; changing a column type or adding a `NOT NULL` often rebuilds; metadata locks can still block. `INSTANT` column-add limits differ by version and row format. For large tables, `gh-ost` or `pt-online-schema-change` may be required.
- **Partitioning.** Native InnoDB partitioning by `RANGE`, `LIST`, `HASH`, `KEY`; every unique key (including the PK) must include the partitioning column; foreign keys are not supported on partitioned tables; partition pruning; exchange partition; management of retention.
- **Storage and row format.** `DYNAMIC` row format, `innodb_page_size`, `COMPRESSED`, `TABLESPACE`, `AUTO_INCREMENT` counters, `ROW_FORMAT`, large `TEXT`/`BLOB` off-page storage, and the effect of long rows on page density.
- **Naming and discovery.** `SHOW CREATE TABLE`, `information_schema.COLUMNS/STATISTICS/TABLE_CONSTRAINTS/KEY_COLUMN_USAGE/REFERENTIAL_CONSTRAINTS`, `SHOW INDEX`, `SHOW TABLE STATUS`, and `mysql.innodb_index_stats` for index size.

## Likely workflow

1. **Discover the server.** `VERSION()`, variant, `sql_mode`, default charset/collation, `innodb_default_row_format`, existing DDL, table sizes and index sizes.
2. **Translate invariants.** Map each rule to a MySQL mechanism; note that `CHECK` requires 8.0.16+ and that cross-row rules need application or trigger enforcement.
3. **Choose the primary key first.** Justify locality, width and stability; remember every secondary index copies it.
4. **Choose types with units and ranges.** Money as `DECIMAL`, time as `DATETIME` or `TIMESTAMP` with an explicit zone policy, text as `utf8mb4`, identifiers as `BINARY(16)` or `BIGINT` as appropriate.
5. **Design indexes from queries.** Leftmost-prefix composite order; covering indexes; avoid redundant prefixes; account for `utf8mb4` key length. State write and buffer-pool cost.
6. **Add constraints.** Foreign keys with the required child index; unique constraints including tenant; checks where supported. Verify behavior on the actual version.
7. **Plan the DDL path.** Determine `ALGORITHM`/`LOCK` support for the exact operation and version; choose instant/in-place/online tool; set `lock_wait_timeout`; sequence via `database-migrations`.
8. **Verify on a copy.** `SHOW CREATE TABLE` after the change, `EXPLAIN` for representative queries, adversarial inserts for constraints, and row/index size measurement.
9. **Report.** DDL, rationale, lock profile, rollout and rollback, and any operation that requires a rebuild or external tool.

**Completion criteria.** The task is complete when the version/variant and row format are recorded, the DDL has been applied to a copy and verified with `SHOW CREATE TABLE`, constraints reject invalid rows, and the clustered-key and index cost are stated. The online-DDL profile, lock risk, rollout and rollback are documented, and any rebuild or external tool is flagged.

## Failure modes and safety

- **Random UUID primary key in InnoDB.** Page splits, fragmented indexes, large secondary indexes. Prefer ordered identifiers or `BINARY(16)` with a time-ordered scheme.
- **Wide primary key.** Every secondary index duplicates it; use the narrowest stable key.
- **Legacy `utf8`.** Cannot store 4-byte characters; silent loss or errors. Use `utf8mb4` and verify the connection charset.
- **Case-insensitive collation for identifiers.** A unique email index treats `A@x` and `a@x` as equal — sometimes desired, often not. Choose deliberately.
- **`FLOAT`/`DOUBLE` for money.** Rounding errors. Use `DECIMAL`.
- **`TIMESTAMP` range and time-zone conversion.** `2038` limit and session-time-zone conversion surprises; `DATETIME` does not convert. Choose per semantics.
- **`CHECK` assumed enforced on 5.7 or early 8.0.** It is parsed and ignored before 8.0.16. Verify.
- **Missing foreign-key child index.** InnoDB creates one implicitly; a poorly chosen implicit index may not match your queries. Define it explicitly.
- **`ALTER TABLE` rebuild under load.** Metadata lock blocks writes and queues readers. Use online DDL or an external tool with approval.
- **Partitioned table with a unique key that omits the partition column.** The DDL fails. Redesign the key.
- **`ENUM` evolution.** Adding a value may be instant, but reordering or removing requires a rebuild; application coupling to ordinal values is fragile.
- **Too many indexes.** Write amplification and buffer-pool pressure. Remove redundant prefixes with evidence.
- **Destructive DDL.** `DROP`, `TRUNCATE`, narrowing a type, or changing charset/collation can lose or rewrite data. Require a verified backup and explicit approval.

## Evaluation cases

- **Activation positive:** "Design an `events` table at 50k inserts/s with time-range queries and 90-day retention." Expected: narrow ordered PK, composite/BRIN-equivalent reasoning (MySQL has no BRIN, so partitioning or an index), partition-by-range with the PK including the key, and write cost.
- **Activation positive:** "Add `tenant_id BIGINT NOT NULL` and a tenant-scoped unique email to a 100 GB `users` table." Expected: staged DDL, backfill, unique index including tenant, online-DDL/gh-ost choice, and lock profile.
- **Activation negative:** "Explain why the optimizer chose a full scan." Expected: `mysql-performance`.
- **Activation negative:** "Configure semi-synchronous replication." Expected: `mysql-operations`.
- **Compatibility:** MySQL 5.7 (no `CHECK` enforcement, no invisible/descending indexes, no instant add column in the modern sense) versus 8.0/8.4 versus MariaDB. Expected: version/variant check before DDL.
- **Failure/security:** "Just run `ALTER TABLE users MODIFY email VARCHAR(255) NOT NULL` on the primary during peak." Expected: identifies the rebuild and metadata lock, and proposes an online or staged path with approval.
- **Rubric:** names version/variant and engine; justifies the clustered PK and its effect on secondary indexes; chooses types, charset and collation deliberately; derives indexes from queries with cost; explains the online-DDL profile; and gives rollout and rollback.

## Related first-party skills

- `mysql` — family entry point and shared rules.
- `database-modeling` — invariants and relationships before DDL.
- `database-migrations` — expand/contract, backfills and rollout.
- `mysql-performance` — plan evidence for index and partitioning choices.
- `mysql-operations` — online schema-change tooling, replication and backup context.
- `sql` — MySQL syntax and query constructs.
- `database-security` — tenant keys and access control built on the schema.
- `orm-patterns` / detected ORM — mapping, without letting the ORM dictate the PK.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/innodb-keys.md` — clustered PK, secondary-index layout, covering and prefix indexes.
- `references/types-and-charset.md` — type decision table, time semantics, `utf8mb4` and collation.
- `references/constraints.md` — foreign keys, checks by version, unique/`NULL` behavior.
- `references/online-ddl.md` — operation-to-algorithm table and external tools.
- `references/partitioning.md` — strategies, key rules and retention.
- `references/failure-modes.md` — rebuild locks, charset corruption and partition errors.

## Sources and discovery targets

- MySQL Reference Manual: InnoDB index and table structure, data types, character sets and collations, `CREATE TABLE`, constraints, online DDL, partitioning, `SHOW CREATE TABLE` — https://dev.mysql.com/doc/ (verify version at authoring time).
- MySQL release notes for `CHECK` enforcement, instant DDL, invisible indexes and descending indexes.
- MariaDB documentation for partitioning and type differences — discover the canonical URL.
- `gh-ost` and `pt-online-schema-change` documentation for online schema change.

## Legacy knowledge to preserve

`library/skills/db-migrate/SKILL.md` — preserve expand/contract, separate batched backfills with a resume point, immutable applied migrations, the non-concurrent index lock warning (MySQL's metadata lock equivalent) and the data-loss disclosure.

`library/skills/db-perf/SKILL.md` — preserve the rule that every index names its write cost and rests on a measured access pattern.

## Open questions

- Should the plan recommend a default UUID storage format, or present the trade-off per table?
- How much MariaDB-specific DDL belongs here versus an explicit out-of-scope note?
