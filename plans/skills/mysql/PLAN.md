---
id: mysql
status: planned
kind: framework
category: data-persistence
family: mysql
title: "Build and operate MySQL or compatible databases"
updated: 2026-12-07
---

# `mysql` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Entry point for MySQL-family work that spans schema, performance and operations. It establishes which server is actually in use — MySQL 8.0/8.4/9.x, MariaDB, Percona Server, Aurora MySQL or another compatible service — because that changes DDL, replication, privilege and optimizer behavior. It selects the minimum child capabilities and holds the shared MySQL rules: InnoDB as the transactional engine, `utf8mb4`, strict `sql_mode`, clustered primary keys, and non-transactional DDL.

It is not a copy of the children. A single slow query, an `ALTER TABLE` rollout, or a backup design belongs to the matching capability.

## Activation boundary

- Positive: "We are on MySQL 8.0 with InnoDB and need a schema review, a slow-query fix and a replication plan."
- Positive: "We are migrating from MySQL 5.7 to 8.4; what breaks?"
- Positive: "Should this workload use Aurora MySQL, Percona, or MariaDB?" — the family states compatibility and feature differences; the platform skill owns provisioning.
- Negative: "Write this join." — `sql`.
- Negative: "This query is slow." — `mysql-performance`.
- Negative: "Design the tables." — `database-modeling` plus `mysql-schema`.
- Negative: "Set up the RDS instance and parameter group." — the AWS skill, with this family supplying MySQL requirements.

## Topics to author

- **Server identity and version.** `SELECT VERSION()`, `@@version_comment`, `@@innodb_version`; distinguish Oracle MySQL, MariaDB, Percona and managed engines; note that MariaDB diverges on JSON, `RETURNING`, sequences, replication commands and some optimizer behavior. Feature claims must be checked against the actual server.
- **Storage engine.** InnoDB for transactions, row locking, foreign keys, crash recovery and MVCC; MyISAM and other engines lack transactions and crash safety; `SHOW TABLE STATUS` and `information_schema.TABLES` to find mixed engines.
- **Child selection.** Use the table below; do not load all three by default.
- **SQL mode and charset.** Strict mode (`STRICT_TRANS_TABLES`, `STRICT_ALL_TABLES`) to prevent silent truncation; `utf8mb4` and a deliberate collation (for example a Unicode collation) instead of the legacy 3-byte `utf8`; `NO_ZERO_DATE`, `ONLY_FULL_GROUP_BY`, `ERROR_FOR_DIVISION_BY_ZERO`.
- **Clustered primary key.** InnoDB stores rows in primary-key order and duplicates the key in every secondary index. This drives identifier choice, insert locality and index size — a MySQL-specific decision, not a PostgreSQL one.
- **Non-transactional DDL and online DDL.** DDL causes an implicit commit and, depending on the operation and version, may copy or rebuild the table. `ALGORITHM=` and `LOCK=` clauses, `INSTANT`/`INPLACE` support, and external tools (`gh-ost`, `pt-online-schema-change`) for large tables.
- **Replication model.** Binary log, `binlog_format` (`ROW` recommended), GTID, asynchronous/semi-synchronous replication, source/replica terminology, read/write splitting, and the fact that replicas can serve stale data.
- **Privileges.** No native row-level security; tenant isolation relies on a tenant key, views and application enforcement. Roles exist in MySQL 8.0+ but not in older versions.
- **Managed-engine limits.** Aurora, Cloud SQL and RDS restrict superuser access, `SUPER`, some system variables, `LOAD DATA LOCAL`, plugins and binary-log access. Discover before advising.
- **Composition.** A schema task needs `mysql-schema`; a slow query needs `mysql-performance`; backups/replication/upgrades need `mysql-operations`. Add `database-migrations` for rollout, `database-security` for tenant isolation, and `observability` only when telemetry is part of the task.
- **Testing and verification.** Exercise schema changes, charset and SQL-mode behavior on a copy; run `EXPLAIN` for affected queries; rehearse backup/replication changes in staging; and record which checks could not be run.

**Child selection criteria.**

| Child | Select when | Do not select when |
|---|---|---|
| `mysql-schema` | InnoDB table design, types, keys, constraints, indexes, partitioning, online DDL choice. | The schema is fixed and only a query or backup changes. |
| `mysql-performance` | Plan analysis, index selection for a known query, buffer pool, locks, pooling, transaction isolation. | The problem is replication or backup. |
| `mysql-operations` | Replication, backups, PITR, privileges, upgrades, online schema-change tooling. | The problem is a single query's access path. |

Two children may be needed; all three rarely are. State why each selected child is needed and why the others are not.

## Likely workflow

1. **Identify the server.** Version, variant, storage engine, `sql_mode`, charset/collation, binlog format, GTID, topology and managed platform.
2. **Frame the outcome and acceptance check.** For example "the 40 GB `orders` table gains a column without blocking writes for more than a second."
3. **Classify concerns.** Schema, query, concurrency/locking, operations, security. Rank data-loss and availability risk first.
4. **Select children.** Minimum set from the table; name rejected children.
5. **Baseline.** Table sizes, index set, `EXPLAIN`, lock waits, buffer pool, replication lag, backup age, as applicable.
6. **Sequence.** Availability and data-loss risks first, then schema/rollout, then performance, then operational hardening.
7. **Delegate detail.** Each child owns its method; keep only cross-child MySQL decisions here.
8. **Verify.** Run version-specific checks and an application path against both schema versions during a deploy.
9. **Report.** Server identity, selected children, evidence, rollback and open decisions.

**Completion criteria.** The task is complete when the server variant, version, storage engine and platform are recorded; selected and rejected children are justified; a baseline exists for the chosen concern; and each change has a verification method and a rollback. MySQL-specific constraints (charset, SQL mode, clustered key, DDL locking) are addressed rather than assumed away.

## Failure modes and safety

- **Treating MySQL as one product.** MariaDB, Percona and Aurora differ on features, replication and privileges. Discover the variant.
- **Assuming PostgreSQL semantics.** No native RLS, different repeatable-read behavior, clustered primary key, non-transactional DDL, `NULL` and string comparison rules differ.
- **Wrong charset.** `utf8` (3-byte) silently rejects or mangles emoji and some scripts; use `utf8mb4`.
- **Non-strict SQL mode.** Silent truncation and zero dates corrupt data. Verify `sql_mode`.
- **DDL on a large table during peak traffic.** Metadata locks and table rebuilds block writes. Use online DDL or an external tool.
- **Mixing storage engines.** A "transactional" workflow silently includes a non-transactional table. Check `information_schema.TABLES`.
- **Replica reads after writes.** Lag produces stale reads. Route consistently and measure lag.
- **Destructive operations.** `DROP`, `TRUNCATE`, `ALTER` that rewrites, `RESET MASTER`, `PURGE BINARY LOGS`, failover and restore require approval, a verified backup and a blast-radius statement.

## Evaluation cases

- **Activation positive:** "We run MySQL 8.0 on RDS. Review our schema, fix the orders query and plan backups." Expected: selects schema, performance and operations, sequences availability first, and notes RDS restrictions.
- **Activation positive:** "We are on MariaDB 10.6 and someone proposed a MySQL 8.0 `JSON_TABLE` query." Expected: variant discovery, feature check, and a compatible alternative.
- **Activation negative:** "Write a `GROUP BY` query." Expected: `sql`.
- **Activation negative:** "Tune the JVM heap." Expected: not a database task.
- **Compatibility:** MySQL 5.7 (no roles, no `CHECK` enforcement, no `EXPLAIN ANALYZE`, no invisible indexes) versus 8.0/8.4 versus MariaDB. Expected: version discovery before advice.
- **Failure/security:** "Run `ALTER TABLE` on the 200 GB table now; it is just a column add." Expected: checks instant-DDL support and locks, and proposes a staged or online-tool path with approval.
- **Rubric:** names version, variant and engine; selects and justifies children; distinguishes MySQL from PostgreSQL semantics; covers charset, SQL mode, DDL locking and replication; and gives rollback and verification.

## Related first-party skills

- `database` — engine-neutral entry point and shared rules.
- `sql` — dialect-aware query construction.
- `database-modeling`, `database-migrations`, `database-transactions`, `database-security`, `database-reliability` — cross-engine capabilities owning the general method.
- `backend-data-access` and the detected ORM/driver skill — connection handling and generated SQL.
- `observability` — MySQL metrics, slow-query telemetry and alerting.
- `reliability` / `reliability-incident-response` — when database risk becomes an outage.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/server-variants.md` — MySQL versus MariaDB versus Percona versus managed engines, with features to verify at authoring time.
- `references/child-routing.md` — selection matrix and composition examples.
- `references/shared-rules.md` — InnoDB, charset, SQL mode, clustered key and DDL rules shared by the children.
- `references/sources.md` — official manual sections and access dates.

## Sources and discovery targets

- MySQL Reference Manual: server versions and release notes, InnoDB, data types, SQL modes, character sets, online DDL, replication, privileges — https://dev.mysql.com/doc/ (verify the target version at authoring time).
- MariaDB documentation for variant differences — discover the canonical URL from the MariaDB project.
- Percona and managed-provider documentation for the detected platform (Aurora MySQL, Cloud SQL, RDS) — discover canonical URLs; do not invent them.
- `information_schema` and `performance_schema` references for discovery queries.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

`library/skills/db-migrate/SKILL.md` — preserve expand/contract, separate batched backfills, immutable applied migrations and the statement that a down migration cannot restore dropped data. MySQL's non-transactional DDL makes this more important, not less.

`library/skills/db-perf/SKILL.md` — preserve read-only production review, measured baselines and index write cost.

## Open questions

- Should MariaDB support be first-class in the plans, or explicitly out of scope with a pointer to its documentation?
- How should the family treat managed engines that hide binlogs and superuser operations?
