# Child selection: routing a SQL task

The `sql` family is an entry point. This file explains which child, engine skill or ORM skill owns a task. Selection is by the question asked and the evidence available, not by the words in the prompt.

## Decision table

| Task | Primary skill | Add when |
|---|---|---|
| Join returns too many or too few rows | `sql-queries` | Cardinality is unclear: `relational-model` reference |
| Aggregates or window results are wrong | `sql-queries` | The grain is wrong: re-check group level first |
| Need running total, rank, `LAG`/`LEAD`, dedup by key | `sql-queries` | Partitioning and frame semantics differ by engine |
| Deep subquery or CTE needs restructuring | `sql-queries` | Recursion is involved: check engine support |
| Offset pagination is slow or unstable | `sql-queries` | Add an index discussion: matching engine skill |
| A value from user input reaches a string query | `sql-safety` | Also review the driver's placeholder style |
| Sort column or table name comes from a request | `sql-safety` | Allow-list, never concatenate |
| Designing roles and grants for an app | `sql-safety` | Policy model: `authentication-authorization` |
| Writing a migration with a backfill | `sql-safety` | Sequencing and rollback: `database-migrations` |
| Two writers corrupt a balance or stock | `sql-transactions` | Then the engine concurrency skill |
| Deadlocks or serialization failures appear | `sql-transactions` | Engine lock internals: `postgresql-concurrency`, `mysql-performance` |
| Choosing an isolation level | `sql-transactions` | Cross-service invariant: `database-transactions` |
| Slow query with a real plan | Engine skill | `postgresql-queries`, `mysql-performance`, `sqlite-design` |
| Vacuum, replication, backup, failover | Engine skill | `postgresql-operations`, `mysql-operations`, `sqlite-operations` |
| ORM generates the SQL | `orm-patterns` | Concrete API: `sqlalchemy` or `typeorm` |
| Locking/transaction through an ORM session | `orm-patterns` + `sql-transactions` | Driver specifics |

## Engine skills

Use the engine skill when the answer depends on the server, not just the language:

- `postgresql*` for MVCC, snapshot isolation, SSI, `pg_stat_*`, extensions, roles and `pg_hba`, autovacuum, PITR.
- `mysql*` for InnoDB next-key locking, `utf8mb4`, replication topologies, `EXPLAIN` variants, `performance_schema`, online DDL.
- `sqlite*` for WAL, busy handling, `PRAGMA`, STRICT tables, JSON functions, the single-writer model.

The portable SQL skill still owns the statement's logic; the engine skill owns its plan, locks and configuration.

## ORM and data-access skills

- `orm-patterns*` when the question is mapping, identity map, unit of work, repository boundaries, N+1, or migration strategy independent of a library.
- `sqlalchemy*` when the Python API, session, Core/ORM split, or Alembic is the subject.
- `typeorm*` when the TypeScript API, entity decorators, DataSource, or TypeORM migrations are the subject.
- `backend-data-access` when the seam between service, repository and database is the design question.

Always look at the generated SQL. An ORM issue is often a SQL issue (fan-out, missing index, N+1) wearing a library costume.

## Cross-domain skills

- `database` for engine choice and persistence architecture.
- `database-modeling` for deep schema design.
- `database-migrations` for safe rollout sequencing.
- `database-transactions` for cross-engine concurrency invariants.
- `authentication-authorization` and `security-secrets` for policy and secret handling.
- `backend-validation` for validating input before it reaches the query layer.

## Minimal example

Prompt: "The revenue report doubled after we added customer addresses."

Route: this is a fan-out join (one customer has many addresses), so load `sql-queries` and the relational-model reference. Aggregate orders per customer before joining addresses, or join addresses only for display in a separate query. No engine skill is needed unless the plan is the problem; no safety skill is needed because the values are static.
