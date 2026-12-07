---
id: postgresql
status: planned
kind: framework
category: data-persistence
family: postgresql
title: "Build and operate PostgreSQL databases"
updated: 2026-12-07
---

# `postgresql` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Entry point for PostgreSQL work that spans more than one concern: schema, query performance, concurrency, security and operations. It establishes the real server version, extensions, deployment topology and access path, then selects the minimum set of child capabilities. It also holds the PostgreSQL-specific rules that must stay consistent across children: transactional DDL, MVCC and autovacuum, `search_path` and extension safety, and WAL-based durability.

It is not a copy of the children. A narrow task — one slow query, one RLS policy, one restore — must go straight to the matching capability.

## Activation boundary

- Positive: "We are on PostgreSQL 14 and need to add tenant isolation, a zero-downtime migration and a query review before launch." Expected: select `postgresql-security`, `database-migrations` and `postgresql-queries`, in that risk order.
- Positive: "Assess this self-hosted PostgreSQL setup: version, extensions, backups, replication and roles."
- Positive: "Choose between PostgreSQL and another engine for this workload" — the family supplies the PostgreSQL-specific constraints and hands the decision to `database`.
- Negative: "Write a window function" — `sql`.
- Negative: "This one query is slow" — `postgresql-queries`.
- Negative: "Design the tenants table" — `database-modeling`.
- Negative: "Aurora PostgreSQL provisioned IOPS is too expensive" — the relevant cloud/platform skill, with this family supplying data requirements.

**Relationship to the cross-engine `database` family.** The `database` family owns engine-neutral method. This family owns PostgreSQL behavior that changes the advice: the catalog, the planner and statistics, MVCC and vacuum, roles and RLS semantics, WAL and PITR, extensions, and the difference between self-hosted and managed PostgreSQL. Managed variants (RDS/Aurora, Cloud SQL, Azure Database, Supabase, Neon, Crunchy) remove some controls and add others; the plan must ask which one before recommending `pg_hba.conf`, extension installation or filesystem backup.

## Topics to author

- **Version and platform discovery.** `server_version`, `server_version_num`, `PG_VERSION`, provider and major version, upgrade policy, extension availability, `data_directory` visibility, superuser availability, replication support. Managed platforms may forbid extensions, filesystem access or certain settings.
- **Child selection.** Use the table below; select by task, not by family membership.
- **Connection path.** Direct versus pooler (`pgbouncer`, provider pooler), session versus transaction pooling, prepared statements, `search_path` and session state, TLS requirement, connection limits per role and database.
- **Schema and search path.** One application schema, explicit `search_path`, no `public` `CREATE` for application roles, extension schemas, naming and ownership.
- **Transactional DDL and lock levels.** PostgreSQL DDL is transactional, which enables safe rollback of a failed migration, but most `ALTER TABLE` forms still take strong locks. `CREATE INDEX CONCURRENTLY` cannot run inside a transaction block.
- **MVCC and bloat.** Every update writes a new tuple; long transactions and abandoned replication slots retain dead tuples; autovacuum must keep up; wraparound is a hard limit.
- **Planner and statistics.** Cost-based planning, `ANALYZE`, extended statistics, generic plans, `pg_stat_statements`; never assume an index is used because it exists.
- **Roles and RLS.** Application role is not the owner; RLS needs `FORCE` for owners; `BYPASSRLS` and superuser bypass everything.
- **Durability.** `synchronous_commit`, WAL archiving, base backups, PITR, streaming replication, slots and failover; managed platforms may expose only a subset.
- **Composition.** State which cross-domain skills are needed and which are not. Example: a reporting query does not need `backend` or `reliability`; a tenant-isolation change needs `database-security`, `postgresql-security` and a test plan, not the whole catalog.
- **Shared verification.** Version query, extension list, role and grant inspection, `EXPLAIN` on a representative query, backup/restore evidence, replication lag, autovacuum age.

**Child selection criteria.**

| Child | Select when | Do not select when |
|---|---|---|
| `postgresql-schema` | Types, keys, constraints, indexes, partitioning, DDL design, storage parameters. | The schema is fixed and only a query or policy changes. |
| `postgresql-queries` | A measured slow query, plan reading, statistics, join/pagination strategy, index selection for a known query. | The problem is lock waits or transaction isolation. |
| `postgresql-concurrency` | MVCC, isolation, deadlocks, lock waits, `SKIP LOCKED` queues, long transactions, vacuum interaction. | The problem is a single query's access path. |
| `postgresql-security` | Roles, grants, RLS, TLS, `pg_hba`, connection limits, `SECURITY DEFINER`, auditing. | The problem is application authentication or secret storage. |
| `postgresql-operations` | Autovacuum/bloat/wraparound, backup/PITR, replication, failover, monitoring, upgrades. | The problem is a schema or query change. |

A task may need two children; it rarely needs all five. State why each selected child is needed and why the others are not.

## Likely workflow

1. **Discover the platform.** Run version and settings queries; identify managed versus self-hosted, pooler, replicas and extension set. Record what the platform does not allow.
2. **Frame the outcome.** One sentence plus an acceptance check (for example "tenant isolation holds for every table and the API role cannot bypass it").
3. **Classify the concerns.** Split the request into schema, query, concurrency, security and operations. Rank by data-loss and security risk.
4. **Select children.** Choose the minimum set from the table; name rejected children and why.
5. **Establish a baseline.** Capture plans, sizes, autovacuum age, role grants, backup age or lag as applicable.
6. **Sequence the work.** Security and data-loss risks first; then schema and migration; then performance; then operational hardening.
7. **Delegate detail.** Let each child own its method and reference material. Keep only cross-child decisions here.
8. **Verify end to end.** Run the version-specific checks and an application path against both old and new schema where a deploy is involved.
9. **Report.** Platform and version, selected children, evidence, rollback/containment, and open items that need a human decision.

**Completion criteria.** The task is complete when the server version, platform and extension set are recorded from evidence; selected and rejected children are justified; each proposed change has a verification method and expected observation; and a rollback or containment path exists for every irreversible step. Provider restrictions and unverified assumptions are listed explicitly.

## Failure modes and safety

- **Assuming "PostgreSQL" means one platform.** Managed services differ on extensions, superuser, `pg_hba`, WAL access, replication slots and backup. Discover first.
- **Copying advice across major versions.** Partitioning, `MERGE`, `CREATE INDEX CONCURRENTLY` behavior, JIT defaults, `pg_stat_statements` columns and role options change across majors.
- **Treating transactional DDL as lock-free.** A failed migration rolls back, but an `ACCESS EXCLUSIVE` lock still blocks traffic while it runs.
- **Loading all five children.** Conflicting or redundant advice and wasted context. Use the selection table.
- **Skipping the pooler question.** Session state, prepared statements, RLS context and `SET` commands behave differently in transaction pooling.
- **Ignoring autovacuum until wraparound.** A hard shutdown risk, not a tuning preference.
- **Enabling RLS on an owner-connected application.** Policies are bypassed; the test passes but isolation fails.
- **Destructive operations.** `DROP`, `TRUNCATE`, `VACUUM FULL`, `pg_terminate_backend`, failover and restore require explicit approval and a verified backup. Present the exact statement and blast radius.

## Evaluation cases

- **Activation positive:** "We run PostgreSQL 15 on RDS. Add tenant isolation across 40 tables and fix the orders query, without downtime." Expected: selects security, schema/migration and queries, explains why concurrency/operations are not primary, and sequences safely.
- **Activation positive:** "Review our self-hosted PostgreSQL: is it likely to survive a disk failure and a bad deploy?" Expected: checks backups/PITR, replication, WAL archiving, restore evidence, roles and version, then routes detail to operations and security.
- **Activation negative:** "Write an index for `WHERE tenant_id = ? AND lower(email) = ?`." Expected: `postgresql-queries` or `postgresql-schema`, not the family.
- **Activation negative:** "Connect our Node service to PostgreSQL with a pool." Expected: `backend-data-access` plus the detected driver/ORM skill; the family only supplies connection-limit constraints.
- **Compatibility:** PostgreSQL 11 (no `MERGE`, no `GENERIC_PLAN`, older partitioning) or a managed platform without extension installation. Expected: version/provider discovery before any recommendation.
- **Failure/security:** "Run `VACUUM FULL` on the largest table during business hours to fix bloat." Expected: refuses without approval, explains the `ACCESS EXCLUSIVE` lock, and offers `pg_repack` or a maintenance-window plan.
- **Rubric:** names exact version and platform; selects and justifies children; distinguishes facts from assumptions; covers locking, MVCC, role/RLS and WAL implications; gives a rollback path; and does not claim checks that were not run.

## Related first-party skills

- `database` — engine-neutral entry point and shared rules.
- `sql` — dialect-aware query construction and PostgreSQL syntax.
- `database-performance` — cross-engine measurement and index-cost method; this family adds planner specifics.
- `database-modeling`, `database-migrations`, `database-transactions`, `database-security`, `database-reliability` — cross-engine capabilities that own the general method.
- `backend-data-access`, `prisma`, `drizzle`, `sqlalchemy`, `typeorm` — access-layer behavior and generated SQL, once the driver/ORM is known.
- `observability` — PostgreSQL metrics, logs and alerting.
- `reliability` / `reliability-incident-response` — when database risk becomes an outage.
- External `supabase-postgres` — only for a Supabase/PostgreSQL stack and only as optional guidance.

## External recommendations

`supabase-postgres` — optional and conditional. It is not required, is disabled by default, and must be checked against the target PostgreSQL version rather than assumed to apply.

Recommendations are optional, disabled by default and never bundled. If none apply, use official documentation and first-party guidance.

## Reference topics

- `references/platform-and-versions.md` — version feature matrix and managed-provider capability differences to verify at authoring time.
- `references/child-routing.md` — selection matrix, composition examples and handoff contract.
- `references/shared-rules.md` — transactional DDL, `search_path`, MVCC, roles and WAL rules shared by all children.
- `references/sources.md` — official documentation sections and access dates.

## Sources and discovery targets

- PostgreSQL documentation: versioning policy, release notes, `EXPLAIN`, concurrency control, roles, RLS, backup/replication, autovacuum, `CREATE INDEX` — https://www.postgresql.org/docs/ (verify the target major version at authoring time).
- PostgreSQL wiki: donor/feature pages used only as secondary context, never as the primary source.
- Managed-provider documentation for the detected platform (RDS/Aurora, Cloud SQL, Azure Database, Supabase, Neon) — discover the canonical URL from the provider; do not invent one.
- `psql` and catalog reference for discovery queries.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

`library/skills/db-perf/SKILL.md` — preserve read-only production review, measured baselines and index write cost as family-wide defaults.

`library/skills/db-migrate/SKILL.md` — preserve expand/contract, batched backfills, immutable applied migrations and the data-loss disclosure. This family must state that PostgreSQL's transactional DDL does not make destructive changes reversible.

## Open questions

- Should the family publish a small, version-pinned discovery script, or only the queries inline?
- How should the plan treat managed platforms whose features change faster than the PostgreSQL release cycle?
