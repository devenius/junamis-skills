# Child routing and composition

## When to load this reference

Load when the request spans concerns and you must choose between `mysql-schema`, `mysql-performance` and `mysql-operations`, or when handing work to a cross-domain skill.

## Selection matrix

| Signal in the request | Primary child | Add | Reason |
|---|---|---|---|
| New table, type change, index design, charset, constraint, partitioning | `mysql-schema` | `database-modeling` for invariants; `database-migrations` for rollout | The deliverable is DDL. |
| Slow query, bad plan, unexplained lock wait, pool exhaustion | `mysql-performance` | `mysql-schema` if the fix is an index; `observability` for telemetry | The deliverable is a measured diagnosis. |
| Backup, restore, replica, failover, grant audit, upgrade, online schema change | `mysql-operations` | `database-reliability` for RPO/RTO; `database-security` for privilege design | The deliverable is an operational procedure. |
| Incidents affecting availability | `mysql-operations` | `reliability-incident-response`, `reliability-rollback` | Stabilize first, design after. |
| Engine or product choice | `database` | This family for MySQL constraints | The engine decision is cross-engine. |
| Query text itself, dialect-neutral | `sql` | `mysql-performance` only if a plan is involved | Do not turn a SQL question into an operations task. |
| ORM-generated SQL or N+1 | `backend-data-access` plus the ORM skill | `mysql-performance` for the plan | The ORM owns generation; MySQL owns execution. |

## Non-selection is a decision

Write it down. Examples:

- "No `mysql-operations`: no backup, replica or grant change is in scope; the binlog setting is only mentioned because it bounds the schema rollout."
- "No `mysql-schema`: the schema is fixed; the only change is a query rewrite and an index proposal returned to the schema owner."
- "No `mysql-performance`: the question is replication lag, not a query plan."

## Composition examples

- **"Review our MySQL 8.0 on RDS: schema, slow orders query, backups."** Discover the version and RDS limits, then `mysql-schema` (table/index review), `mysql-performance` (plan and index for the orders query), `mysql-operations` (backup and PITR). Sequence availability and data-loss risks first.
- **"We are migrating 5.7 to 8.4; what breaks?"** `mysql` for variant and version facts, `mysql-operations` for the upgrade path and checker, `mysql-schema` for DDL that changed behavior, `mysql-performance` for removed optimizer behavior. Add `database-migrations` for the application rollout.
- **"Add a column and an index to a 300 GB table."** `mysql-schema` owns the online-DDL profile; `mysql-operations` owns the tooling, replica capacity and cutover; `database-migrations` owns expand/contract sequencing.
- **"Deadlocks under load."** `mysql-performance` owns lock diagnosis; `mysql-schema` owns index/PK changes that narrow locks; `mysql-operations` only if the resolution needs failover or `KILL`.
- **"Should we use Aurora MySQL, Percona or MariaDB?"** `database` for the engine decision, this family for compatibility differences, the cloud skill for provisioning. Do not present a provider feature that was not checked.

## Handoff contract

When routing to a child or another skill, pass:

1. the observed server identity (version, variant, engine, platform);
2. the concrete outcome and acceptance check;
3. the baseline evidence already captured;
4. the constraints (traffic window, RPO/RTO, privileges, approval);
5. the open questions that need a human decision.

Do not load every child "just in case". The family's job is the minimum set with a stated reason.
