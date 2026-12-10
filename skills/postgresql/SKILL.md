---
name: postgresql
description: "Use for PostgreSQL work that crosses more than one concern: assessing a server or managed platform, adding tenant isolation with a zero-downtime migration, reviewing schema, queries, concurrency, security and operations together, or deciding which PostgreSQL capability applies. Discovers the actual server version, provider, extensions, topology and pooler first, then selects the smallest useful set of the seven children and keeps the PostgreSQL-wide rules consistent across them."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: postgresql
  category: data-persistence
  kind: framework
---

# PostgreSQL

## Purpose and activation

Produce a scoped, evidence-backed decision for PostgreSQL work that spans concerns, then hand each concern to the capability that owns it. PostgreSQL is not one platform: a managed service can remove superuser, `pg_hba.conf`, filesystem access and extension installation, while the same server major behaves differently from its neighbours. The family establishes what is actually running before anyone recommends DDL, a setting or a recovery procedure.

Activate when:

- the request is broad ("review our PostgreSQL setup", "add tenant isolation and fix the orders query", "can this survive a disk failure and a bad deploy") and no single child owns it;
- several concerns interact: schema, query plans, isolation, roles and operations;
- a new PostgreSQL deployment needs a baseline before schema or code is written;
- the version, provider, topology or connection path must be discovered before routing, or the correct capability is not obvious.

Deactivate once the task resolves to one concern. A single slow query is `postgresql-queries`; one lock wait is `postgresql-concurrency`; one policy is `postgresql-security`; one restore is `postgresql-operations`; one table design is `postgresql-schema`; one pool-mode or pool-sizing decision is `pgbouncer`; one hypertable, aggregate or retention policy is `timescaledb`.

## When not to use

- **Engine choice or generic persistence design**: use `database`; this family supplies PostgreSQL-specific constraints only.
- **Isolation, deadlocks, `SKIP LOCKED` or advisory locks**: use `postgresql-concurrency`.
- **A measured slow query, plan node or index-access question**: use `postgresql-queries`.
- **Roles, grants, RLS, `pg_hba`, TLS or `SECURITY DEFINER` hardening**: use `postgresql-security`.
- **Autovacuum, backup/PITR, replication, upgrades or recovery**: use `postgresql-operations`.
- **Types, keys, constraints, indexes, partitioning or DDL lock design**: use `postgresql-schema`.
- **Pooler mode, authentication, TLS termination, pool sizing or pooler failure**: use `pgbouncer`.
- **Hypertables, continuous aggregates, compression or retention policy**: use `timescaledb`.
- **The rollout sequence for a live schema change**: use `database-migrations`; schema owns the DDL, migrations owns the compatibility path.
- **Application connection code, ORM setup or repository design**: use `backend-data-access` plus the detected driver or ORM skill.
- **A live outage**: stabilize with `reliability-incident-response` first; resume design after recovery.

## Project discovery

Record evidence, not the version you last used; every later recommendation must trace back to a query result or provider document. Complete this table, then run these queries and record the output:

| Area | Evidence to collect |
|---|---|
| Server version | `SHOW server_version`, `current_setting('server_version_num')`, `SELECT version()`, and the installed minor. Community support is 15–19 on 2026-12-07; 14 is EOL. |
| Platform | Self-hosted, Amazon RDS/Aurora, Cloud SQL, Azure Database, Supabase, Neon or another provider. Record the admin role, extension policy, filesystem access and backup surface. |
| Extensions | `pg_extension` and `pg_available_extensions`; which schema each extension uses; whether `shared_preload_libraries` changes require a restart. |
| Topology | Primary, synchronous or asynchronous replicas, logical subscribers, pooler, proxy, read/write split. Check `pg_is_in_recovery()` on the endpoint you were given. |
| Connection path | Direct or pooler; session, transaction or statement pooling; prepared-statement policy; TLS requirement; `max_connections` and per-role limits. |
| Schema and search path | Application schema, `search_path`, `public` privileges, extension schemas, owners and default privileges. |
| Roles and policy | Application role, migration role, ownership, `BYPASSRLS`, superuser availability, RLS and `FORCE ROW LEVEL SECURITY`. |
| Workload and size | Read/write ratio, peak transactions, largest tables, growth, retention, lock and statement timeouts, reporting jobs. |
| Change process | Migration tool, deploy model, number of live application versions, who applies DDL, maintenance windows. |
| Durability | Backup schedule, last proven restore, PITR window, replication lag, WAL retention, failover ownership. |
| Acceptance | The observable result: denied cross-tenant request, lock wait under threshold, restore proven, zero failed requests during deploy. |

```sql
SELECT version(), current_setting('server_version_num')::int AS version_num, pg_is_in_recovery();
SELECT extname, extversion, extnamespace::regnamespace FROM pg_extension ORDER BY 1;
SELECT current_database(), current_user, session_user, current_schema(),
       current_setting('search_path') AS search_path;
SELECT current_setting('max_connections') AS max_connections,
       current_setting('wal_level') AS wal_level,
       current_setting('synchronous_commit') AS synchronous_commit;
SELECT rolname, rolsuper, rolbypassrls, rolconnlimit FROM pg_roles
WHERE rolname IN (current_user, 'app_rw', 'migrator');
```

Provider checks are mandatory when the server is managed: confirm the supported majors, the admin role, the extension allowlist, backup/PITR retention and whether replication slots or `pg_hba.conf` are exposed. Do not recommend a setting or extension the platform cannot grant.

## Workflow

1. **Discover the platform.** Complete the table above. Separate observed facts from assumptions and name the evidence that is still missing.
2. **Frame the outcome.** One sentence plus an acceptance check, for example "no tenant can read another tenant's rows, and the API role cannot bypass the policy".
3. **Classify the concerns.** Split the request into schema, query, concurrency, security, operations, pooling and time-series. Rank by data-loss and security risk, not by the order the user mentioned them.
4. **Select the minimum children.** Use the table below. Name each rejected child and why; a task rarely needs all seven.
5. **Establish a baseline.** Capture plans, timings, table sizes, autovacuum age, role grants, backup age or replication lag as applicable. Without a baseline, a change cannot be shown to help.
6. **Sequence by risk.** Security and data-loss risks first, then schema and migration, then query performance, then operational hardening. Destructive steps need an explicit approval and a verified backup.
7. **Delegate detail.** Keep cross-child decisions here; let each child own its method, references and verification.
8. **Verify end to end.** Run version-specific checks and, where a deploy is involved, an application path against both old and new schema.
9. **Report.** Platform and version, selected and rejected children, evidence, rollback or containment, and open items that need a human decision.

### Child selection

| Child | Select when | Do not select when |
|---|---|---|
| `postgresql-schema` | Types, identifiers, keys, constraints, indexes, partitioning, storage or DDL lock design. | The schema is fixed and only a query, policy or restore changes. |
| `postgresql-queries` | A measured slow query, plan reading, statistics, join or pagination strategy, index selection for a known query. | The problem is lock waits, isolation or vacuum. |
| `postgresql-concurrency` | MVCC, isolation anomalies, deadlocks, lock waits, `SKIP LOCKED` queues, long transactions, vacuum interaction. | The problem is a single query's access path. |
| `postgresql-security` | Roles, grants, RLS, TLS, `pg_hba`, connection limits, `SECURITY DEFINER`, auditing. | The problem is application authentication or secret storage. |
| `postgresql-operations` | Autovacuum/bloat/wraparound, backup/PITR, replication, failover, monitoring, major upgrades. | The problem is a schema or query change. |
| `pgbouncer` | Connection pooling, pool mode (session/transaction/statement), prepared statements or SCRAM through the pooler, pooler TLS, admin-console security, pool sizing from connection math, connection exhaustion or a pooler upgrade. | The question is server-side `max_connections`, role limits or RLS policy design (`postgresql-security`), or application pool code and ORM settings (`backend-data-access`). RLS bugs caused by transaction pooling belong here. |
| `timescaledb` | Time-series or event data on PostgreSQL: hypertables and chunk intervals, continuous aggregates, retention policies, columnstore compression, the Apache-2 versus TSL edition split, or planning TimescaleDB and PostgreSQL upgrades together. | The table is ordinary relational data, or the question is generic partitioning, indexing or vacuum design that `postgresql-schema` or `postgresql-operations` owns. |

### Sequencing and non-selection

Order work so a later step cannot invalidate an earlier guarantee:

1. **Contain risk**: revoke excess privileges, fix cross-tenant access, stop unbounded writes.
2. **Change schema safely**: expand first, backfill, validate, then contract in a later release.
3. **Prove the query path**: measure plans before and after; do not add indexes speculatively.
4. **Harden operations**: backups, restore drills, replication, autovacuum and monitoring.
5. **Re-verify**: run the acceptance check and state what was not exercised.

Record non-selection explicitly: "no `postgresql-concurrency` because there is no measured lock wait", "no `postgresql-operations` because backup and failover are out of scope", "no `postgresql-queries` because the SQL text is unchanged". A non-selection reason is a decision, not an omission.

### Composition examples

- **Tenant isolation plus a slow query, no downtime**: `postgresql-security` (RLS and role model), `postgresql-schema` and `database-migrations` (schema and rollout), `postgresql-queries` (measured plan). Do not load operations or concurrency without evidence.
- **Self-hosted survival review**: `postgresql-operations` (backups, PITR, replication), `postgresql-security` (roles, TLS) and this family (version and platform). Bring in `reliability` only when the review becomes an outage decision.
- **Single index question**: `postgresql-schema` or `postgresql-queries`, not the family. Route by whether the question is index design or plan evidence.
- **Connection pool sizing for a Node service**: `backend-data-access` plus the detected driver/ORM; this family supplies PostgreSQL limits and pooler semantics only.
- **PostgreSQL versus another engine**: `database` owns the decision; this family supplies version, extension, operational and migration constraints.

## Correctness, security, performance and operability

### Correctness and data safety

- PostgreSQL DDL is transactional: a failed migration can roll back, but the locks it took still block traffic while it runs. Rollback is not a licence to run an unbounded `ALTER TABLE` at peak.
- `CREATE INDEX CONCURRENTLY`, `REINDEX CONCURRENTLY`, `DETACH PARTITION ... CONCURRENTLY` and `VACUUM` cannot run inside a transaction block. A failed concurrent index build leaves an invalid index that must be dropped and rebuilt.
- Every update writes a new row version. Long transactions, abandoned replication slots and disabled autovacuum retain dead tuples; wraparound is a hard shutdown limit, not a tuning preference.
- Enforce invariants with keys, constraints and foreign keys. Application checks race; constraints do not.
- Use `timestamptz` with a defined zone policy, exact `numeric` or integer minor units for money, and an explicit identifier strategy. Treat applied migrations as immutable; fix forward.

### Security

- The application role is not the schema owner, is not a superuser and must not have `BYPASSRLS`. Migrations use a separate, narrowly scoped role.
- RLS is bypassed for the table owner unless `FORCE ROW LEVEL SECURITY` is set; superusers and `BYPASSRLS` roles bypass it always. Test with the application role, not the owner.
- Set an explicit `search_path`; do not let application roles create in `public`; put extensions in a dedicated schema. Harden `SECURITY DEFINER` functions with a fixed `search_path`.
- Treat connection strings, dumps and query logs as secrets; never put credentials in SQL, migrations or repository files. Managed platforms may not expose `pg_hba.conf` or superuser, so use the provider's network, TLS and role controls and do not present an unavailable control as implemented.

### Performance

- Measure before changing. A plan, timing, wait statistic or `pg_stat_statements` row is evidence; intuition is not.
- An index is not used because it exists. The planner is cost-based; statistics, selectivity and plan shape decide.
- Every index has write, WAL and storage cost. Name it when proposing one, and remove redundant or unused indexes deliberately.
- Large scans, backfills and index builds compete with production traffic: bound their rate, set `lock_timeout`/`statement_timeout`, and watch replication lag. Connection pooling is part of the design; unbounded pools and transaction pooling without session-state discipline turn latency problems into outages.

### Operability

- A backup is unproven until a restore has been rehearsed. Record the date, scope and result; managed PITR still needs a restore test.
- WAL archiving, replication slots and long transactions consume disk. Monitor retention, slot lag and free space before changing durability settings.
- Observe lock waits, autovacuum age, bloat, replication lag, connection saturation, disk growth and error rate. Major upgrades require `pg_upgrade`, logical replication or dump/reload and application compatibility testing; providers lag the community release, so do not assume 19 features on a managed 15 instance.

Version-dependent advice: partitioning, `MERGE`, `NULLS NOT DISTINCT`, virtual generated columns, `uuidv7()`, `REPACK`, `WAIT`, identity columns on partitioned tables and `NOT NULL NOT VALID` all have major-version floors. State the floor and verify it on the target server.

## Failure modes and recovery

- **Assuming one platform or the current major.** Managed services differ on extensions, superuser, `pg_hba`, WAL access, slots and backup, and advising 19 behaviour on 15 produces failed DDL. Discover first; provider documentation wins.
- **Treating transactional DDL as lock-free.** A failed migration rolls back, but an `ACCESS EXCLUSIVE` lock still queues traffic. Use `lock_timeout` and a rehearsed window.
- **Loading all seven children.** Conflicting advice and wasted context. Use the selection table and justify each choice.
- **Skipping the pooler question.** Session state, `SET`, `LISTEN/NOTIFY`, temporary tables, SQL `PREPARE` and RLS context behave differently under transaction pooling.
- **Ignoring autovacuum until wraparound.** The server can stop accepting writes. Treat age, slots and long transactions as availability signals.
- **Enabling RLS on an owner-connected application.** Policies are bypassed; the test passes and isolation fails. Use `FORCE` and test as the application role.
- **Destructive operations without approval.** `DROP`, `TRUNCATE`, `VACUUM FULL`, `REPACK`, `pg_terminate_backend`, failover and restore need explicit approval and a verified backup. State the exact statement and blast radius.
- **Reporting unverified measurements.** Never invent plans, timings, row counts or provider limits. Mark the work `blocked` and name the missing evidence.

Recovery: stop at the agreed threshold; do not improvise on a blocked primary. For a partial migration, prefer a forward-repair migration over hand-editing the catalog. When a recommendation depends on an unverified fact, label it as an assumption and give the check that would confirm it.

## Verification and completion criteria

The family task is complete when:

- the server version, provider, extensions, topology and connection path are recorded from evidence;
- selected and rejected children are justified, and the smallest set was used;
- every proposed change has a verification method and an expected observation;
- a rollback or containment path exists for every irreversible step;
- security, MVCC/vacuum, role/RLS, WAL and lock implications are addressed where relevant, and no check is reported as passed unless it was actually run.

Evidence to capture, as applicable:

```sql
-- version and platform
SELECT version(), current_setting('server_version_num')::int;
-- extension and schema state
SELECT extname, extversion, extnamespace::regnamespace FROM pg_extension;
-- lock waits and long transactions
SELECT pid, state, wait_event_type, wait_event, xact_start
FROM pg_stat_activity
WHERE xact_start IS NOT NULL
ORDER BY xact_start;
-- replication and vacuum risk
SELECT slot_name, active, age(xmin), age(catalog_xmin) FROM pg_replication_slots;
SELECT relname, age(relfrozenxid) AS xid_age FROM pg_class
WHERE relkind = 'r' ORDER BY xid_age DESC LIMIT 10;
-- plan evidence for the representative query
EXPLAIN (ANALYZE, BUFFERS) SELECT ...;
```

Also run the application's smoke test against both schema versions where a deploy is involved, and a least-privilege login test with the application role. If no database is available, set `status: blocked` and name the environment, data and access needed.

## Related first-party skills

Load on demand; none is mandatory. All seven PostgreSQL children are ready; cross-domain IDs marked `(planned)` are not yet implemented, so apply this skill's method and record the gap rather than inventing their guidance.

- `postgresql-schema`: types, identifiers, keys, constraints, indexes, partitioning and DDL lock design.
- `postgresql-queries`: plan nodes, statistics, sargability, joins, pagination and plan regression.
- `postgresql-concurrency`: MVCC, isolation, lock modes, queues, advisory locks and deadlocks.
- `postgresql-security`: roles, grants, RLS, TLS, `pg_hba`, `SECURITY DEFINER` and auditing.
- `postgresql-operations`: autovacuum, bloat, wraparound, backup/PITR, replication, monitoring and upgrades.
- `pgbouncer`: pooling modes, authentication, TLS, pool sizing and failure handling; `timescaledb`: hypertables, continuous aggregates, compression and retention.
- `database`: engine-neutral persistence method and engine selection.
- `database-migrations`: expand/contract sequencing, backfills, rehearsal and rollback limits.
- `backend-data-access`: application data-access boundaries and pooling from the service side.
- `prisma`, `drizzle`, `nestjs-persistence`: ORM/framework integration once the data layer is known.
- `security`, `authentication-authorization`: application security and authorization when they cross the database boundary.
- `reliability`, `reliability-incident-response`, `devops-deployment`: when database risk becomes an outage or migration ordering moves into a pipeline.
- `sql`, `database-modeling`, `database-transactions`, `database-performance`, `database-reliability`, `database-security`, `observability`: cross-engine depth this family deliberately does not duplicate.

## External recommendations

`supabase-postgres` — `supabase/agent-skills`, selector `supabase-postgres-best-practices`, MIT. Optional and disabled by default; relevant only when Supabase is the selected PostgreSQL platform and its performance or platform behaviour is involved. It is never bundled, must be checked against the target PostgreSQL version and Supabase project settings, and does not override this family, provider documentation or the schema/query children. For every other platform the recommendation is **none**; use official PostgreSQL and provider documentation.

## Sources

- PostgreSQL 19 documentation (current release 19.0, released 2026-11-19), versioning policy and supported-major table, and 19 release notes, accessed 2026-12-07: https://www.postgresql.org/docs/19/, https://www.postgresql.org/support/versioning/ and https://www.postgresql.org/docs/19/release-19.html
- PostgreSQL 18, 17, 16 and 15 release notes, accessed 2026-12-07: https://www.postgresql.org/docs/18/release-18.html (and the corresponding 17, 16, 15 pages)
- PostgreSQL documentation: `ALTER TABLE`, `CREATE INDEX`, concurrency control, routine vacuuming, WAL and roles/RLS, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-altertable.html
- Managed-provider documentation, accessed 2026-12-07: Amazon RDS for PostgreSQL common DBA tasks and `rds_superuser` limits (https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Appendix.PostgreSQL.CommonDBATasks.html), Cloud SQL for PostgreSQL extensions and `cloudsqlsuperuser` (https://cloud.google.com/sql/docs/postgres/extensions), and Azure Database for PostgreSQL flexible server extension allowlist (https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/concepts-extensions).
- Pooling guidance: Supabase direct versus pooler connections (https://supabase.com/docs/guides/database/connecting-to-postgres) and Neon connection pooling, PgBouncer transaction mode, last updated 2026-11-26 (https://neon.com/docs/connect/connection-pooling), both accessed 2026-12-07.

## Reference map

- [Platform and versions](references/platform-and-versions.md): load when the version, provider or feature floor decides the advice, or before a major upgrade.
- [Child routing](references/child-routing.md): load when selecting or sequencing children, or when handing work to another capability.
- [Shared rules](references/shared-rules.md): load for transactional DDL, MVCC/vacuum, `search_path`, roles, WAL and connection-pool rules that all children must honour.
- [Sources](references/sources.md): load when recording evidence, checking a version claim or writing the source list for a review.
