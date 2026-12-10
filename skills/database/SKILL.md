---
name: database
description: "Use when a data-persistence task is broad or its technology is not yet identified, such as choosing or reviewing a database engine, reviewing a schema, planning a migration, diagnosing slow queries, or deciding how durability, isolation, backups and access control fit together. Acts as the entry point to the eight database capabilities, selects the smallest relevant set, and states the cross-cutting rules they share."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: database
  category: data-persistence
  kind: domain
---

# Database

## Purpose and activation

Produce a coherent, evidence-backed decision about how an application stores and changes data. The family is an entry point, not a catalog to load wholesale: it frames the problem, picks the narrowest capability set, and keeps shared rules consistent across modeling, migrations, performance, reliability, security and transactions.

Activate when:

- the engine, schema or persistence approach is still being chosen;
- a request touches several concerns at once (for example "add tenant audit logging, keep queries fast, and make it survive failover");
- a schema review has no single named concern;
- an existing system needs a persistence assessment before a feature or launch;
- a task names a database technology but no specific capability.

Deactivate once the task resolves to one narrow concern; load that capability directly instead.

## When not to use

- Single SQL statement or dialect question: use `sql`.
- Isolation, deadlocks, atomicity or retry semantics: use `database-transactions`.
- A known slow query or index decision: use `database-performance`.
- Backup, restore, replication or failover execution: use `database-reliability`.
- Least privilege, encryption, tenancy or audit controls: use `database-security`.
- A specific schema change on a live system: use `database-migrations`.
- Multi-engine administration through a shared GUI, DbGate editions, connections or Team roles: use `dbgate`.
- An analytical (OLAP) workload or ClickHouse engine decision: use `clickhouse`; start here only when the engine is still open.
- ORM-specific query or mapping behavior: use the matching ORM skill and come back here only for the persistence decision.
- Infrastructure provisioning, network or managed-service selection: use the cloud or platform skill; this family states the data requirements.
- A live outage: use `reliability-incident-response` first, then `database-reliability`.

## Project discovery

Establish these before recommending anything. Record what is unknown rather than assuming it.

| Area | Evidence to collect |
|---|---|
| Engine and version | Engine name, major/minor version, extensions or compatibility mode. Run the engine's version query, for example `SELECT version();` or `SELECT sqlite_version();`. |
| Access path | Application, ORM/query builder, migration tool, direct SQL, analytics jobs. Name each writer and reader. |
| Schema and size | Tables, keys, constraints, largest tables, row estimates, growth rate, retention. Prefer catalog statistics over full counts on large tables. |
| Workload | Read/write ratio, peak transactions, hot rows, batch jobs, report queries, latency budget. |
| Change process | Migration tool and version, migration directory, who applies migrations, deploy topology (rolling, blue/green, canary), how many application versions run at once. |
| Durability | Backup schedule, last successful restore test, replication mode, RPO/RTO, failover ownership. |
| Constraints | Tenancy model, regulated data, data residency, cost ceiling, maintenance windows, lock and statement timeouts. |
| Acceptance | What "done" means: zero failed requests during deploy, lock wait under a threshold, backfill complete, restore proven. |

Also read the project's conventions: naming, timestamps and time zones, ID strategy, soft deletes, audit columns, migration naming. Existing conventions beat generic advice unless they are unsafe; say so when overriding one.

## Workflow

1. **State the outcome.** One sentence: the persistence decision or change to deliver, and the acceptance test.
2. **Inventory the system.** Complete the discovery table. Separate observed facts from assumptions.
3. **Classify the request.** New design, schema evolution, performance, reliability, security, transaction correctness, or a mix. A mix is expected at family level.
4. **Select capabilities.** Use the table below; pick the minimum, not every child.
5. **Fix the order by risk.** Typical order is model and constraints, then migration path, then transaction boundaries, then performance, reliability and security hardening. A security or data-loss risk moves ahead of everything else.
6. **Establish a baseline.** Capture the current plan, timings, sizes, error rates or restore evidence that the change will be judged against.
7. **Decide with trade-offs.** Name the alternative you rejected and why. Prefer the reversible option when evidence is thin.
8. **Sequence the delivery.** Separate schema change, code change and data change when old and new versions must coexist.
9. **Verify and record.** Attach the command or method, the observed result, and the rollback or containment path. Record open risks.

### Capability selection

| Capability | Select when | Do not select when | Typical deliverable |
|---|---|---|---|
| `database-modeling` | New entities, keys, relationships, constraints, ownership or invariants; normalization or denormalization decision. | The schema is fixed and only a query, migration or policy changes. | Schema and constraint design with rationale. |
| `database-migrations` | Any change to a live schema or existing rows: add, rename, drop, retype, constrain, backfill. | No deployed schema or existing data changes, or the work is only a query plan. | Expand/contract sequence, rehearsal and rollback note. |
| `database-performance` | A query, index, plan, pooling or access-pattern problem that can be measured. | The engine or schema is still being chosen, or the concern is correctness rather than measured speed. | Plan evidence and a minimal, costed change. |
| `database-reliability` | Backup, restore, replication, failover, capacity or durability requirement. | The concern is query speed, schema design or access control, not durability. | Proven restore/failover path and limits. |
| `database-security` | Least privilege, encryption, tenant isolation, auditing, PII or secret exposure. | The concern is application authentication or secret storage outside the database. | Role model and controls with verification. |
| `database-transactions` | Atomicity, isolation level, deadlock, consistency across statements or retries. | The issue is one statement's plan, index choice or schema shape. | Transaction boundary and retry policy. |
| `dbgate` | Administering several engines through one client (desktop, web or Docker), choosing an edition, scoping Team roles, TLS/SSH, read-only mode, import/export, schema compare or backup/restore. | The task is engine-specific DDL, tuning or recovery that the engine child owns; DbGate is the client, not the database. | Edition and deployment decision, least-privilege connections and a change-control workflow. |
| `clickhouse` | An OLAP workload: event or metric tables, MergeTree engine and ordering-key choice, batched ingestion, materialized views, replication/sharding, or deciding whether ClickHouse should replace a transactional store. | The workload is transactional (OLTP), needs heavy ad-hoc joins or per-row updates/deletes, or the engine is still open at family level. | Table engine and order-key design, ingestion and retention plan, and a replication topology note. |

Do not load a capability merely because it is related. A migration does not automatically need performance tuning; a schema review does not automatically need transactions.

## Correctness, security and operations

These rules apply across every capability. A capability may add detail but must not contradict them.

### Correctness

- The schema is code: versioned, reviewed and applied by one migration tool. Never introduce a second tool for the same database.
- Enforce invariants in the database with keys, constraints and foreign keys, not only in application code. Application checks race; constraints do not.
- A migration that has run anywhere is immutable. Fix forward with a new migration.
- Old and new application versions coexist during a rolling deploy. Design every change so both can read and write safely.
- Time, money and identifiers need explicit types and precision. Store timestamps in UTC with a defined zone policy.

### Security

- The application role is not the schema owner and never a superuser. Migrations use a separate, narrowly scoped role.
- Treat connection strings, dumps and query logs as secrets. Never place credentials in a migration or repository file.
- Tenant isolation is enforced in the data layer (row policy, tenant key in every unique constraint) as well as the application.
- Backups and replicas inherit sensitivity; protect them like the primary database.

### Performance

- Measure before changing. A plan, timing or wait statistic is evidence; intuition is not.
- Every index has a write and storage cost. Name it when proposing one.
- Large scans, backfills and index builds compete with production traffic. Bound their rate and duration.
- Connection pooling is part of the design; unbounded pools turn latency problems into outages.

### Operations

- A backup is unproven until a restore has been rehearsed. Record the date and result.
- Migration and deploy ordering is an operational contract. Write it down: who runs what, in which order, with which abort condition.
- Observe the database: slow queries, lock waits, replication lag, connection saturation, disk growth and error rate.
- Capacity decisions need headroom for failover and restore, not just steady state.

Version-dependent advice: online DDL, concurrent index builds, transactional DDL, JSON types, generated columns and row-level security differ by engine and version. Verify support in the target version before relying on it.

## Failure modes and recovery

- **Loading every child.** Produces conflicting advice and wasted context. Return to the selection table and justify each capability.
- **Assuming the engine or version.** Wrong-version advice causes failed migrations. Verify with a query and the deployment manifest.
- **Irreversible change without evidence.** Dropping or retyping data without a verified backup or a reversible path. Stop and require both.
- **Schema and code deployed out of order.** New code reads a column that does not exist yet, or old code reads a dropped one. Sequence explicitly and prefer expand/contract.
- **Treating a managed service as unlimited.** Managed engines still have lock, connection, storage and maintenance limits.
- **Fabricated measurements.** Never invent row counts, timings or plan output. If access is unavailable, report `blocked`, state the exact evidence needed, and leave the recommendation conditional.
- **Copying a child's rules into this file.** Keep shared rules here and detail in the child; duplication drifts.

Recovery: when a recommendation depends on an unverified fact, label it as an assumption and give the check that would confirm it. When the system is mid-incident, stabilize first and defer design work.

## Verification and completion criteria

The family task is complete when:

- the engine, version and access paths are named with evidence;
- the selected capabilities and the rejected ones are justified;
- each proposed change has a verification method and an expected observation;
- the rollback or containment path is written for every destructive step;
- open assumptions and risks are listed with an owner or a next check;
- no check is reported as passed unless it was actually run.

Methods to use, as applicable: version and catalog queries, `EXPLAIN`/plan output, row-count and null checks, constraint validation, restore rehearsal, failover test, least-privilege login test, and application smoke tests against both schema versions. Report exact commands and observed output, or state that they were not run.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

Load on demand; none is mandatory.

- `database-modeling`, `database-migrations`, `database-performance`, `database-reliability`, `database-security`, `database-transactions`: the core children. Select by the table above.
- `dbgate`, `clickhouse`: client administration across engines and analytical (OLAP) storage. Load only when the workload clearly needs them.
- `sql`: dialect and query construction once the engine is known.
- `postgresql`, `mysql`, `mongodb`, `redis`, `sqlite`: engine-specific families once an engine is chosen.
- `security`: broader application security when data protection crosses authentication, secrets or transport.
- `observability`: instrumentation and alerting for database signals.
- `reliability`: SLOs, incident response and rollback when persistence risk becomes an operational risk.
- `software-architecture`: when the data decision changes service boundaries or consistency between services.
- `devops-deployment`: when migration ordering is part of a deployment pipeline.

## External recommendations

None. The eight first-party capabilities cover this family; no external skill is required. Engine-specific tuning guidance may be useful for a narrow performance task, but it does not replace the first-party workflow and must be evaluated against the target version.

## Sources

- Agent Skills specification, frontmatter and description rules (accessed 2026-12-07).
- PostgreSQL current documentation: `ALTER TABLE`, `CREATE INDEX`, concurrency and locking (accessed 2026-12-07). Used as an engine example, not a requirement.
- MySQL 8.4 Reference Manual: InnoDB online DDL operations (accessed 2026-12-07).
- SQLite documentation: `ALTER TABLE` limits and transactional behavior (accessed 2026-12-07).
- Martin Fowler, "ParallelChange" (bliki), accessed 2026-12-07.
- Scott Ambler and Pramod Sadalage, *Refactoring Databases* (2006), for evolutionary schema change.
- Google SRE Book, "Data Integrity: What You Read Is What You Wrote", accessed 2026-12-07.
- Flyway, Alembic, Prisma Migrate and Rails Active Record migrations documentation, for tool behavior differences (accessed 2026-12-07).

## Reference map

- [Engine selection](references/engine-selection.md): when the engine or persistence model is still open. Load for new systems or a proposed engine change.
- [Persistence review checklist](references/persistence-review-checklist.md): when assessing an existing system across several concerns. Load before writing findings.
