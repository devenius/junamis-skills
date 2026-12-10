# Child routing

## When to load this reference

Load when a PostgreSQL request touches several concerns and you must choose the minimum set of children, order the work, or hand a concern to another capability. Load when the user asks for "a review", "tenant isolation plus performance", "zero-downtime migration", or any combination that could otherwise load all seven children. Do not load it for a single, already-classified concern.

## Routing questions

Answer these before selecting a child:

1. What must be true at the end, and how will it be observed?
2. Is the primary risk data loss, security exposure, incorrect results, latency, or an outage?
3. Is there a measured baseline, or is the request still exploratory?
4. Which object changes: schema, query text, role/policy, transaction, backup, or nothing?
5. Which decisions must stay consistent across children (identifier type, tenant key, `search_path`, lock budget)?

## Selection matrix

| Child | Select when | Deliverable | Handoff evidence | Do not select when |
|---|---|---|---|---|
| `postgresql-schema` | Types, identifiers, keys, constraints, indexes, partitioning, storage or DDL lock design. | DDL with catalog proof, lock profile, index cost and rollback. | Version, table sizes, top predicates, existing indexes, write rate. | The schema is fixed and only a query, policy or restore changes. |
| `postgresql-queries` | A measured slow query, plan reading, statistics, join or pagination strategy, index choice for a known query. | Plan evidence and the smallest query/index change. | `EXPLAIN (ANALYZE, BUFFERS)`, `pg_stat_statements`, row estimates, indexes. | The problem is lock waits, isolation, vacuum or schema invariants. |
| `postgresql-concurrency` | MVCC, isolation anomalies, deadlocks, lock waits, `SKIP LOCKED` queues, long transactions, vacuum interaction. | Isolation and lock design with retry, timeout and queue behaviour. | Lock graph, wait events, transaction age, retry policy, isolation level. | The problem is a single query's access path. |
| `postgresql-security` | Roles, grants, RLS, TLS, `pg_hba`, connection limits, `SECURITY DEFINER`, auditing. | Least-privilege role model, policy set and negative tests. | Roles, ownership, grants, RLS state, auth path, tenant context. | The problem is application login, session storage or secret management outside the database. |
| `postgresql-operations` | Autovacuum/bloat/wraparound, backup/PITR, replication, failover, monitoring, upgrades. | Proven restore/failover path, maintenance plan or upgrade runbook. | Backup age, restore result, slot lag, autovacuum age, disk growth, provider limits. | The problem is a schema or query change. |
| `pgbouncer` | Pool mode, prepared statements, SCRAM authentication, pooler TLS, admin console, pool sizing or connection exhaustion. | Pool configuration, authentication path, size and failover behaviour. | Client/server counts, pool mode, prepared-statement policy, auth method, TLS, `max_connections`. | The question is server-side connection limits or RLS context, or application pool code. |
| `timescaledb` | Hypertables, chunk intervals, continuous aggregates, compression, retention or the edition/version split. | Hypertable, aggregate and retention DDL with policy rationale. | Installed PostgreSQL and TimescaleDB versions, edition, chunk sizes, compression policy, disk growth. | The data is ordinary relational, or generic partitioning/index/vacuum design owns the question. |

## Family versus `database`

- `database` owns engine-neutral method: modeling, migration theory, durability vocabulary, access-control principles.
- This family owns PostgreSQL behaviour that changes the advice: catalog and planner, MVCC and vacuum, roles/RLS semantics, WAL/PITR, extensions, and managed-platform deltas.
- A request to compare PostgreSQL with another engine starts in `database`; this family supplies PostgreSQL constraints and operational costs.
- A request to write application data-access code goes to `backend-data-access` plus the detected driver/ORM; this family supplies only database limits and semantics.

## Sequencing

| Order | Stage | Owner | Exit condition |
|---|---|---|---|
| 1 | Contain security or data-loss risk | `postgresql-security`, `postgresql-concurrency` | Cross-tenant access and unbounded writes are stopped. |
| 2 | Fix the logical model | `database-modeling` or the project's model | Invariants and relationships are named. |
| 3 | Design and stage DDL | `postgresql-schema`, `database-migrations` | DDL validates on a copy; expand/contract is written. |
| 4 | Prove the query path | `postgresql-queries` | Before/after plans and timings exist. |
| 5 | Harden operations | `postgresql-operations` | Restore, replication and vacuum evidence exist. |
| 6 | Re-verify end to end | Family | Acceptance check passes with the application role. |

A security or data-loss finding jumps the queue. Performance work never precedes a correctness fix that could invalidate the measurement.

## Composition scenarios

- **"PostgreSQL 15 on RDS: tenant isolation across 40 tables, fix the orders query, no downtime."** Security first (role and RLS design, `FORCE RLS`), then schema and `database-migrations` (tenant columns, composite keys, expand/contract), then queries (measured plan). Concurrency and operations are not primary unless lock waits or backup risk are observed.
- **"Will this self-hosted server survive a disk failure and a bad deploy?"** `postgresql-operations` for backup/PITR, replication, WAL archiving and restore evidence; `postgresql-security` for roles and TLS; family for version, platform and acceptance. Add `reliability` only when the answer becomes an incident or SLO decision.
- **"Design an events table with 500M rows and 90-day retention."** `postgresql-schema` for types, partitioning, indexes and DDL locks; `timescaledb` when hypertables, continuous aggregates or retention policies fit better than hand-rolled partitions; `postgresql-queries` only when a real query plan must justify the choice. `database-migrations` for the rollout.
- **"One query is slow."** `postgresql-queries`; do not load the family. If the fix requires a new index, the schema child supplies the DDL and lock profile.
- **"Two updates deadlock."** `postgresql-concurrency`; schema changes only if the fix changes keys or indexes.
- **"Connect a Node service with a pool."** `backend-data-access` and the driver/ORM skill; `pgbouncer` when pool mode, authentication, TLS or sizing is in scope; this family supplies `max_connections`, pooler mode and session-state constraints.
- **"PostgreSQL or another engine?"** `database` owns the decision; this family supplies the PostgreSQL-specific costs, constraints and migration path.

## Handoff contract

When passing work to a child or another skill, include:

- server version, provider, extensions and pooler mode;
- the object names and current catalog definitions;
- the measured baseline (plan, timing, size, lock wait, backup age);
- the invariant or acceptance check that must hold;
- the lock, downtime and data-loss budget;
- the rollout and rollback constraints already agreed;
- open assumptions and the evidence still missing.

Without this, the receiving skill repeats discovery or produces advice for the wrong version.

## Anti-patterns

- Loading all seven children "to be safe".
- Treating `related` as a transitive dependency.
- Sending a schema question to queries, or a plan question to schema, without the evidence the other needs.
- Using the family to re-teach child depth; keep only cross-child decisions here.
- Selecting a child by name rather than by the artifact that must change.
- Claiming a child is "not needed" without stating why.

## Sources

- PostgreSQL 19 documentation and release notes, accessed 2026-12-07: https://www.postgresql.org/docs/19/
- PostgreSQL versioning policy (15–19 supported, 14 EOL), accessed 2026-12-07: https://www.postgresql.org/support/versioning/
- PostgreSQL 19 `EXPLAIN`, `ALTER TABLE`, `CREATE INDEX`, concurrency and routine vacuuming, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-altertable.html
- PostgreSQL 19 row security policies, accessed 2026-12-07: https://www.postgresql.org/docs/19/ddl-rowsecurity.html
- PostgreSQL 19 backup and replication chapters, accessed 2026-12-07: https://www.postgresql.org/docs/19/backup.html
