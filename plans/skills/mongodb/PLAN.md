---
id: mongodb
status: planned
kind: framework
category: data-persistence
family: mongodb
title: "Design and operate MongoDB document databases"
updated: 2026-12-07
---

# `mongodb` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Entry point for MongoDB work that spans modeling, query/index design and operations. It establishes the deployment shape — standalone, replica set, sharded cluster or Atlas — plus server and driver versions, because transactions, write concern, read concern, backup and failover all depend on it. It selects the minimum child capability and holds the shared document-database rules: model from access patterns, bound document growth, use write concern deliberately, and validate what the application relies on.

It is not a document-shaped copy of a relational family. There is no schema-in-DDL, no joins as a default, no row-level security, and a hard 16 MB document limit.

## Activation boundary

- Positive: "We are designing a MongoDB 7.0 replica set for an e-commerce catalog and need modeling, indexes and a backup plan."
- Positive: "Our documents hit the 16 MB limit and updates are slow; review the model."
- Positive: "Should we use MongoDB Atlas or self-host, and what changes for transactions and backups?"
- Positive: "We are migrating from PostgreSQL JSONB to MongoDB; what do we lose?"
- Negative: "Write an aggregation pipeline." — `mongodb-queries`.
- Negative: "Design the embedding strategy." — `mongodb-modeling`.
- Negative: "Configure the replica set and backups." — `mongodb-operations`.
- Negative: "Choose between MongoDB and PostgreSQL." — `database` for the engine decision, with this family supplying MongoDB constraints.

## Topics to author

- **Deployment shape and version.** Standalone (no transactions, no oplog, limited durability), replica set (transactions, majority write concern, failover), sharded cluster (shard key, balancer, distributed transactions), Atlas or self-hosted. `db.version()`, `featureCompatibilityVersion`, server and driver versions, storage engine (WiredTiger), and Atlas tier limits.
- **Child selection.** Use the table below; do not load all three by default.
- **Document model constraints.** 16 MB per document; unbounded arrays grow until they hit the limit; BSON types (`ObjectId`, `Date`, `Decimal128`, `BinData`, `Int32`/`Int64`); field naming cost (keys are stored per document); `_id` immutability; no foreign keys; `$lookup` is not a relational join.
- **Schema flexibility versus validation.** MongoDB does not enforce a schema by default; `$jsonSchema` validators and `collMod` provide optional validation. Schema drift is a real failure mode, not a feature to celebrate. Decide which fields are required and when validation runs (`validationLevel`, `validationAction`).
- **Read and write semantics.** Write concern (`w`, `j`, `wtimeout`), read concern (`local`, `majority`, `snapshot`), read preference (`primary`, `primaryPreferred`, `secondary`, `nearest`), retryable writes, and causal consistency sessions. These determine what "committed" means and must match the application's expectations.
- **Indexes as the primary performance tool.** Every query pattern needs an index; collection scans are expensive; compound index order follows ESR; multikey indexes have limits; index build cost and write amplification.
- **Aggregation as the query language.** Pipeline stages, `$match`/`$group`/`$sort`/`$lookup`/`$facet`, memory limits and `allowDiskUse`, and the difference between filtering in the pipeline and using an index.
- **Transactions.** Multi-document transactions require a replica set or sharded cluster; snapshot isolation; 60-second default transaction lifetime; `TransientTransactionError` and `UnknownTransactionCommitResult`; transactions are not a substitute for a good document model.
- **Security.** Authentication (SCRAM), role-based access control, TLS, encryption at rest (KMIP/keyfile), client-side field-level encryption, auditing, network exposure, and the absence of row-level security.
- **Operations.** Replica-set elections and failover, oplog sizing and lag, backup (mongodump, filesystem snapshots, Atlas continuous backup), point-in-time recovery, upgrades and FCV, monitoring.
- **Composition.** A modeling task needs `mongodb-modeling`; a query/index task needs `mongodb-queries`; transactions, replica sets, backup and security need `mongodb-operations`. Add `database` for engine-neutral method, `database-security` for tenant isolation, `observability` for metrics, and `backend` only for the application layer.

**Child selection criteria.**

| Child | Select when | Do not select when |
|---|---|---|
| `mongodb-modeling` | Embedding versus referencing, document shape, validation, access patterns, growth bounds, migrations. | The model is fixed and the issue is query performance or operations. |
| `mongodb-queries` | Index design, `explain`, aggregation, pagination, sort/collation, query rewrites. | The issue is document shape or backup/failover. |
| `mongodb-operations` | Transactions, replica sets, sharding, backups/PITR, security, upgrades, monitoring. | The issue is a single slow query or a modeling decision. |

Two children may be needed; all three rarely are. State why each selected child is needed and why the others are not.

## Likely workflow

1. **Discover the deployment.** `db.version()`, FCV, topology (`rs.status()`, `sh.status()`), Atlas versus self-hosted, storage engine, write/read concern defaults, authentication and TLS, and driver version.
2. **Frame the outcome and acceptance check.** For example "catalog reads stay under 50 ms at 10k ops/s and a document never exceeds 1 MB."
3. **Classify concerns.** Modeling, query/index, operations/security. Rank data-loss and exposure risk first.
4. **Select children.** Minimum set from the table; name rejected children.
5. **Baseline.** Collection sizes, document size distribution, index set and sizes, `explain` for top queries, oplog window, replication lag, backup age.
6. **Sequence.** Security and data-loss first, then model, then indexes/queries, then operational hardening.
7. **Delegate detail.** Each child owns its method; keep only cross-child MongoDB decisions here.
8. **Verify.** Run the application's queries against realistic data, check `explain`, and test failover/restore where in scope.
9. **Report.** Deployment and version, selected children, evidence, rollback and open decisions.

**Completion criteria.** The task is complete when the topology, server/FCV and driver versions are recorded; selected and rejected children are justified; document growth and validation have been assessed; and write/read concern and backup expectations are stated in user terms. Atlas or self-hosted limits and unverified behavior are listed explicitly.

## Failure modes and safety

- **Treating MongoDB as schemaless.** No validation means drift, missing fields and type mismatches that break queries. Add `$jsonSchema` where the application relies on shape.
- **Unbounded arrays.** Documents grow toward 16 MB and updates rewrite the document. Use references, bucketing or a bounded subdocument.
- **Standalone in production.** No transactions, no oplog, weak durability. Use a replica set.
- **`w:1` assumed durable.** A failover can lose acknowledged writes. Choose majority/journaled write concern against the RPO.
- **Secondary reads without lag awareness.** Stale reads break read-your-writes. Measure lag and route deliberately.
- **No foreign keys.** Referential integrity is application-owned; orphaned references are common.
- **`$lookup` at scale.** Behaves like an unindexed join and can blow memory. Model for access instead.
- **Index explosion.** Every index costs writes, memory and build time. Derive from queries.
- **Exposed deployment.** No auth or TLS on a reachable port. Deny by default.
- **Destructive operations.** `dropDatabase`, `dropCollection`, `deleteMany({})`, `shutdownServer`, replica-set reconfiguration and restore require explicit approval, a verified backup and a blast-radius statement.

## Evaluation cases

- **Activation positive:** "Design a MongoDB 7.0 replica set for a product catalog with per-tenant pricing and 10k reads/s, plus backups." Expected: selects modeling, queries and operations, justifies embedding/referencing, index and write-concern choices, and a backup/PITR plan.
- **Activation positive:** "Documents are approaching 16 MB because each order embeds its full event history." Expected: identifies unbounded growth, proposes bucketing/referencing and a migration, and checks index implications.
- **Activation negative:** "Write an aggregation pipeline for monthly totals." Expected: `mongodb-queries` if the model is fixed.
- **Activation negative:** "Design the tenant isolation model in PostgreSQL." Expected: `postgresql-security`.
- **Compatibility:** MongoDB 4.0 (no `$merge`/`$setWindowFields`, limited transactions), 5.0, 6.0, 7.0, or Atlas serverless limits. Expected: version/FCV discovery before advice.
- **Failure/security:** "Run `db.dropDatabase()` to reset staging; it is fine." Expected: refuses without explicit confirmation, checks the connection string and environment, and requires a backup.
- **Rubric:** names deployment, server/FCV and driver; selects and justifies children; addresses document growth, validation, write/read concern and tenancy; gives evidence; and does not treat MongoDB as a relational database.

## Related first-party skills

- `database` — engine-neutral entry point and shared rules.
- `database-modeling`, `database-migrations`, `database-transactions`, `database-security`, `database-reliability` — cross-engine method.
- `backend-data-access` and the detected MongoDB driver/ODM — connection, session and transaction handling.
- `observability` — MongoDB metrics, profiler and alerting.
- `reliability` / `reliability-incident-response` — when database risk becomes an outage.
- `mongodb-modeling`, `mongodb-queries`, `mongodb-operations` — the three children.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/deployment-and-versions.md` — topology, FCV, Atlas versus self-hosted, feature availability to verify.
- `references/child-routing.md` — selection matrix and composition examples.
- `references/shared-rules.md` — document limits, validation, write/read concern and tenancy rules.
- `references/sources.md` — official documentation sections and access dates.

## Sources and discovery targets

- MongoDB documentation: data modeling, schema validation, BSON types, indexes, aggregation, transactions, replica sets, sharding, write/read concern, backup, security, `explain`, FCV — https://www.mongodb.com/docs/ (verify server and driver versions at authoring time).
- MongoDB release notes for feature availability by version.
- MongoDB Atlas documentation for managed backup, monitoring and limits — discover the canonical URL.
- The detected driver/ODM documentation for session, transaction and connection behavior.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

`library/skills/db-migrate/SKILL.md` — preserve expand/contract discipline, immutable applied changes, batched backfills with a resume point, and the data-loss disclosure. In MongoDB a "migration" is a document rewrite or validation change and needs the same rehearsal.

`library/skills/db-perf/SKILL.md` — preserve measured baselines, plan/explain evidence and index write cost.

## Open questions

- Should sharding guidance be first-class or deferred to `mongodb-operations` with a threshold?
- How should the family treat Atlas-specific features that have no self-hosted equivalent?
