---
name: mysql
description: "Use for MySQL-family work that crosses more than one concern: identifying the actual server (MySQL 8.0/8.4 LTS/9.7 LTS/innovation, MariaDB, Percona, Aurora or another managed engine), reviewing schema, query performance and operations together, planning an upgrade, or deciding which MySQL capability applies. Discovers version, variant, storage engine, SQL mode, charset and topology before selecting the smallest useful set of children."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: mysql
  category: data-persistence
  kind: framework
---

# MySQL

## Purpose and activation

Produce a scoped, evidence-backed decision for MySQL-family work that spans concerns, then hand each concern to the capability that owns it. "MySQL" is not one product: Oracle MySQL, MariaDB, Percona Server, Aurora MySQL, Cloud SQL and RDS share a protocol and diverge on features, replication commands, privileges and optimizer behavior. The family establishes what is actually running before anyone recommends DDL, a setting or a recovery procedure.

Activate when:

- the request is broad ("review our MySQL setup", "fix the orders query and plan backups", "migrate 5.7 to 8.4") and no single child owns it;
- several concerns interact: schema, query plans, locking, replication, privileges;
- a new MySQL deployment needs a baseline before schema or code is written;
- the version, variant, engine or platform must be discovered before routing, or the right capability is not obvious.

Deactivate once the task resolves to one concern. A single slow query is `mysql-performance`; one table design is `mysql-schema`; one backup, replica or grant change is `mysql-operations`.

## When not to use

- **Portable SQL construction** (joins, window functions, aggregation, parameterization): use `sql`.
- **Engine choice or generic persistence design**: use `database`; this family supplies MySQL-specific constraints only.
- **A measured slow query, lock wait or connection-pool question**: use `mysql-performance`.
- **Types, keys, constraints, indexes, charset or online DDL design**: use `mysql-schema`.
- **Replication, backup/PITR, privileges, upgrades or failover**: use `mysql-operations`.
- **Rollout sequencing for a live schema change**: use `database-migrations`; the schema child owns the DDL, migrations owns the compatibility path.
- **Application connection code, ORM setup or repository design**: use `backend-data-access` plus the detected driver or ORM.
- **Provisioning the RDS/Aurora/Cloud SQL instance**: the cloud/platform skill owns it; this family supplies MySQL requirements.
- **A live outage**: stabilize with `reliability-incident-response` first; resume design after recovery.

## Project discovery

Record evidence, not the version you last used. Every later recommendation must trace back to a query result or a provider document.

| Area | Evidence to collect |
|---|---|
| Server identity | `SELECT VERSION();` `SELECT @@version_comment;` `SELECT @@innodb_version;` — distinguishes Oracle MySQL, MariaDB, Percona and managed forks. |
| Support line | MySQL 8.0 reached end of life in April 2026 (final 8.0.46). 8.4 and 9.7 are LTS; innovation lines use calendar versions. Record the exact patch. |
| Platform | Self-hosted, RDS, Aurora MySQL, Cloud SQL, Azure Database, Percona or another provider; admin surface, parameter groups, binlog access, backup surface. |
| Storage engines | `SHOW ENGINES;` and `SELECT TABLE_SCHEMA, TABLE_NAME, ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA NOT IN ('mysql','sys','performance_schema','information_schema') AND ENGINE <> 'InnoDB';` |
| SQL mode | `SELECT @@sql_mode;` — strict mode, `ONLY_FULL_GROUP_BY`, `NO_ZERO_DATE`, `ERROR_FOR_DIVISION_BY_ZERO`. |
| Charset and collation | `SELECT @@character_set_server, @@collation_server, @@character_set_database, @@collation_database;` plus column-level outliers. |
| Topology | Primary/replica, GTID, semi-sync, group replication, router or proxy, read/write split. |
| Durability | `log_bin`, `binlog_format`, `sync_binlog`, `innodb_flush_log_at_trx_commit`, last proven restore, binlog retention. |
| Workload | Read/write ratio, peak QPS, largest tables, growth, slow-query log state, lock waits, connection peak. |
| Change process | Migration tool, deploy model, live application versions, who applies DDL, maintenance windows. |
| Acceptance | The observable result: p95 under target, replica lag bounded, restore proven, zero failed requests during deploy. |

```sql
SELECT VERSION() AS version, @@version_comment AS comment, @@innodb_version AS innodb_version;
SELECT @@sql_mode AS sql_mode, @@character_set_server AS charset, @@collation_server AS collation;
SELECT @@log_bin AS log_bin, @@binlog_format AS binlog_format, @@gtid_mode AS gtid_mode,
       @@sync_binlog AS sync_binlog, @@innodb_flush_log_at_trx_commit AS flush_at_commit;
SELECT TABLE_SCHEMA, TABLE_NAME, ENGINE FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE() AND ENGINE <> 'InnoDB';
```

Provider checks are mandatory when the server is managed: confirm the supported majors, the admin role, whether `SUPER` or binlog access exists, backup/PITR retention and whether `LOAD DATA LOCAL` or plugins are available. Do not recommend a setting the platform cannot grant.

## Workflow

1. **Identify the server.** Version, variant, storage engine, `sql_mode`, charset/collation, binlog format, GTID, topology and managed platform.
2. **Frame the outcome.** One sentence plus an acceptance check, for example "the 40 GB `orders` table gains a column without blocking writes for more than a second".
3. **Classify the concerns.** Schema, query, concurrency/locking, operations, security. Rank by data-loss and availability risk, not by the order mentioned.
4. **Select the minimum children.** Use the table below. Name each rejected child and why; a task rarely needs all three.
5. **Baseline.** Table and index sizes, `EXPLAIN`, lock waits, buffer pool, replication lag, backup age, as applicable. Without a baseline a change cannot be shown to help.
6. **Sequence by risk.** Availability and data-loss risks first, then schema and rollout, then performance, then operational hardening. Destructive steps need explicit approval and a verified backup.
7. **Delegate detail.** Keep cross-child MySQL decisions here; let each child own its method, references and verification.
8. **Verify end to end.** Run version-specific checks and an application path against both schema versions during a deploy.
9. **Report.** Server identity, selected and rejected children, evidence, rollback and open decisions.

### Child selection

| Child | Select when | Do not select when |
|---|---|---|
| `mysql-schema` | InnoDB table design, types, keys, constraints, indexes, charset, partitioning, online DDL choice. | The schema is fixed and only a query or backup changes. |
| `mysql-performance` | Plan analysis, index selection for a known query, buffer pool, locks, pooling, isolation. | The problem is replication, backup or a grant. |
| `mysql-operations` | Replication, backups/PITR, privileges, upgrades, online schema-change tooling, failover. | The problem is a single query's access path. |

Two children may be needed; all three rarely are. State why each selected child is needed and why the others are not.

### Cross-domain selection

- `sql` owns portable query shape; bring it in when the question is the SQL itself rather than the MySQL plan or schema.
- `database` owns engine choice and engine-neutral persistence method; this family supplies MySQL constraints.
- `postgresql` is a peer family, not a dependency. Use it only when PostgreSQL is actually part of the estate; never transpose PostgreSQL semantics (no native RLS, different repeatable-read and DDL behavior, heap tables versus clustered primary key).
- `sqlite` is a separate engine family; do not apply MySQL DDL or privilege guidance to it.

## Correctness, security and operations

### Correctness and data safety

- InnoDB is the transactional engine: row locking, foreign keys, crash recovery and MVCC. A "transactional" workflow that touches a MyISAM table is not transactional. Find mixed engines.
- InnoDB stores rows in primary-key order and copies the primary key into every secondary index. A wide or random primary key inflates every index and scatters inserts.
- DDL is non-transactional: it causes an implicit commit and cannot be rolled back as part of a business transaction. A failed `ALTER TABLE` can still have rebuilt part of the table.
- Strict SQL mode prevents silent truncation and zero dates. Verify `sql_mode` on the server and on the session, because a client can change it.
- `utf8mb4` is required for full Unicode. Legacy `utf8` is a 3-byte alias and cannot store emoji or some scripts. Verify connection charset as well as column charset.

### Security

- There is no native row-level security. Tenant isolation relies on a tenant key in every query, views with `WHERE`, and application enforcement. Test with the application role.
- The application account is not `root` and does not hold `SUPER` or `SYSTEM_VARIABLES_ADMIN`. Use least-privilege grants, roles where the version supports them, TLS-required accounts and default-deny.
- Treat connection strings, dumps, binlogs and query logs as secrets.

### Performance and operability

- Measure before changing. A plan, timing, wait statistic or slow-query row is evidence; intuition is not.
- Every index has write, buffer-pool and storage cost. Name it when proposing one.
- Replicas are asynchronous unless semi-sync proves otherwise; they can serve stale reads. Route reads consciously and measure lag.
- A backup is unproven until a restore has been rehearsed. Record date, scope and result.

Version-dependent advice: `CHECK` enforcement (8.0.16+), `EXPLAIN ANALYZE` (8.0.18+), roles (8.0+), invisible and descending indexes (8.0+), instant column add (8.0.12+ and later refinements), `SKIP LOCKED`/`NOWAIT` (8.0+), and calendar versioning after 9.7. State the floor and verify it on the target server.

## Failure modes and recovery

- **Treating MySQL as one product.** MariaDB, Percona and Aurora differ on features, replication and privileges. Discover the variant.
- **Assuming PostgreSQL semantics.** No native RLS, different repeatable-read behavior, clustered primary key, non-transactional DDL.
- **Wrong charset.** `utf8mb3` silently rejects or mangles 4-byte characters. Use `utf8mb4` and check the connection.
- **Non-strict SQL mode.** Silent truncation and zero dates corrupt data. Verify `sql_mode`.
- **DDL on a large table during peak traffic.** Metadata locks and table rebuilds block writes. Choose an online mechanism and a window.
- **Mixing storage engines.** Check `information_schema.TABLES`.
- **Replica reads after writes.** Lag produces stale reads. Route consistently and measure lag.
- **Loading all three children.** Conflicting advice and wasted context. Use the selection table.
- **Destructive operations without approval.** `DROP`, `TRUNCATE`, a rewriting `ALTER`, `RESET MASTER`, `PURGE BINARY LOGS`, failover and restore need explicit approval, a verified backup and a blast-radius statement.

Recovery: stop at the agreed threshold; do not improvise on a blocked primary. When a recommendation depends on an unverified fact, label it as an assumption and give the check that would confirm it.

## Verification and completion criteria

The family task is complete when:

- the server variant, version, storage engine and platform are recorded from evidence;
- selected and rejected children are justified, and the smallest set was used;
- a baseline exists for the chosen concern;
- each change has a verification method, an expected observation and a rollback;
- MySQL-specific constraints (charset, SQL mode, clustered key, DDL locking) are addressed rather than assumed away;
- no check is reported as passed unless it was actually run.

Evidence to capture, as applicable:

```sql
SHOW CREATE TABLE orders;
EXPLAIN SELECT ...;
SHOW ENGINE INNODB STATUS;
SHOW REPLICA STATUS;   -- SHOW SLAVE STATUS on older servers
SELECT * FROM sys.innodb_lock_waits;
```

If no database is available, mark the work `blocked` and name the environment, data and access needed.

## Related first-party skills

Load on demand; none is mandatory. All three MySQL children are ready in this family.

- `mysql-schema`: InnoDB keys, types, charset, constraints, indexes, partitioning and online DDL.
- `mysql-performance`: `EXPLAIN`, optimizer statistics, index selectivity, buffer pool, locks and pooling.
- `mysql-operations`: replication, backup/PITR, privileges, upgrades, online schema change and failover.
- `database`: engine-neutral persistence method and engine selection.
- `sql`: portable SQL construction; bring it in when the query text is the subject.
- `database-modeling`, `database-migrations`, `database-transactions`, `database-security`, `database-reliability`, `database-performance`: cross-engine method this family does not duplicate.
- `postgresql`: peer engine family; consult only when PostgreSQL is part of the estate, never as a semantic substitute.
- `backend-data-access`: application data-access boundaries and pooling from the service side.
- `observability`, `reliability`, `reliability-incident-response`, `devops-deployment`: telemetry, outage response and rollout when database risk crosses those boundaries.

## External recommendations

None. No verified entry in `catalog/external-skills.yaml` applies to the MySQL family; use official MySQL, MariaDB and provider documentation. Recommendations are optional, disabled by default and never bundled.

## Sources

- MySQL 8.4 Release Notes, latest 8.4.13.1 (2026-11-24), opened 2026-12-08: https://dev.mysql.com/doc/relnotes/mysql/8.4/en/
- MySQL 9.7 Release Notes, latest 9.7.4.1 (2026-11-24), opened 2026-12-08: https://dev.mysql.com/doc/relnotes/mysql/9.7/en/
- MySQL 8.0 Release Notes, final 8.0.46 (2026-04-21), end of life April 2026, opened 2026-12-08: https://dev.mysql.com/doc/relnotes/mysql/8.0/en/
- MySQL 26.10 Release Notes, latest 26.10.0.1 (2026-11-24), opened 2026-12-08: https://dev.mysql.com/doc/relnotes/mysql/26.10/en/
- MySQL 8.4 Reference Manual, opened 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/
- MySQL 9.7 Reference Manual, opened 2026-12-08: https://dev.mysql.com/doc/refman/9.7/en/
- MariaDB Server all releases (13.1.2 Stable 2026-11-23; 12.3.4, 11.8.10, 11.4.14 and 10.11.20 LTS), opened 2026-12-08: https://mariadb.org/mariadb/all-releases/
- MariaDB documentation, opened 2026-12-08: https://mariadb.com/docs/
- MariaDB versus MySQL compatibility, opened 2026-12-08: https://mariadb.com/kb/en/mariadb-vs-mysql-compatibility/

## Reference map

- [Server variants](references/server-variants.md): load when the version, fork or managed platform changes the answer, or before an upgrade.
- [Child routing](references/child-routing.md): load when selecting or sequencing children, or handing work to another capability.
- [Shared rules](references/shared-rules.md): load for InnoDB, charset, SQL mode, clustered-key and DDL rules that every child must honour.
- [Sources](references/sources.md): load when recording evidence, checking a version claim or writing the source list for a review.
