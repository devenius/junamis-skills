---
name: mongodb
description: "Use when a MongoDB task is broad or spans several concerns: choosing a deployment shape (standalone, replica set, sharded cluster, Atlas), discovering server and driver versions, reasoning about BSON and the 16 MB document limit, deciding what transactions can and cannot guarantee, or routing a modeling, query/index or operations problem to the right child capability. Establishes the shared document-database rules and selects the minimum child set."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: mongodb
  category: data-persistence
  kind: framework
---

# MongoDB

## Purpose and activation

Produce a coherent MongoDB decision across modeling, querying and operations. MongoDB is a document database: data is stored as BSON documents in collections, the unit of atomicity is a single document, there is no schema-in-DDL and no foreign keys, and a document cannot exceed 16 MB. Those properties drive every design choice, so this family establishes them once and then routes to the narrowest capability.

Activate when:

- the deployment shape or version is still open, or a request mixes modeling, query and operational concerns;
- a task names MongoDB but no specific capability ("review our MongoDB usage");
- documents approach the 16 MB limit or updates have become slow;
- someone is choosing between MongoDB, a relational database or a document store;
- Atlas versus self-hosted changes transactions, backups or limits;
- a migration from a relational or JSONB workload is being evaluated.

Deactivate once the task resolves to one narrow concern; load that child directly.

## When not to use

| Concern | Use instead |
|---|---|
| Embedding versus referencing, validation, growth bounds | `mongodb-modeling` |
| Index design, `explain`, aggregation, pagination | `mongodb-queries` |
| Replica sets, transactions, backup, security, sharding | `mongodb-operations` |
| Engine-neutral persistence method | `database` |
| Isolation, retry classification, outbox | `database-transactions` |
| Tenant isolation or encryption policy across engines | `database-security` |
| RPO/RTO and restore rehearsal method | `database-reliability` |
| ORM/ODM session, mapping or connection handling | `backend-data-access` |
| Choosing between database engines | `database` (this family supplies MongoDB constraints) |

## Project discovery

Record evidence before advising. Never assume a version or topology.

| Area | Evidence to collect |
|---|---|
| Server and FCV | `db.version()`, `db.adminCommand({ getParameter: 1, featureCompatibilityVersion: 1 })`, `buildInfo`. |
| Topology | Standalone, replica set (`rs.status()`), sharded (`sh.status()`), Atlas tier or serverless. |
| Storage engine | WiredTiger is the default; confirm with `db.serverStatus().storageEngine`. |
| Driver/ODM | Manifest or lockfile entry, driver major, ODM (Mongoose, Prisma, PyMongo, Motor, MongoDB driver for Node). |
| Auth and transport | `authorization` enabled, users and roles, TLS mode, network exposure, encryption at rest. |
| Defaults | Default read/write concern, read preference, retryable writes, server selection timeout. |
| Data | Collection and document counts, average and maximum document size, index count and size, tenant fields. |
| Durability | Oplog window, replication lag, last backup and last successful restore, RPO/RTO. |
| Acceptance | What "done" means: bounded query latency, a document size budget, a proven restore, a passing failover. |

Version anchors change behavior. As of 2026-12-08 the current server is 9.0.x (9.0.8), with 8.3.x, 8.0.x and 7.0.x supported. Do not assume the newest version is installed; several features (time-series, `$setWindowFields`, `$merge`, hidden indexes, wildcard indexes, FCV-gated behavior) differ by major. Verify rather than quoting this list as a fact about the user's deployment.

## Workflow

1. **Discover the deployment.** Run the version, FCV, topology and driver checks above. Distinguish Atlas from self-hosted.
2. **Frame the outcome and acceptance check.** Example: "catalog reads stay under the agreed budget at peak load and no document exceeds 1 MB."
3. **Classify concerns.** Modeling, query/index, operations/security. Put data-loss and exposure risk first.
4. **Select children.** Use the table below; state why each selected child is needed and why the others are not.
5. **Baseline.** Collection sizes, document size distribution, index set, `explain` for the top queries, oplog window, lag, backup age.
6. **Sequence.** Security and data-loss first, then model, then indexes and queries, then operational hardening.
7. **Delegate detail.** Each child owns its method; keep only cross-child MongoDB decisions here.
8. **Verify.** Run the real queries against realistic data, inspect `explain`, test failover and restore where in scope.
9. **Report.** Deployment and versions, selected children, evidence, rollback, open decisions.

### Child selection

| Child | Select when | Do not select when |
|---|---|---|
| `mongodb-modeling` | Embedding versus referencing, document shape, validation, growth bounds, migration. | The model is fixed and the issue is query speed or operations. |
| `mongodb-queries` | Index design, `explain`, aggregation, pagination, sort/collation, query rewrites. | The issue is document shape or backup/failover. |
| `mongodb-operations` | Transactions, replica sets, sharding, backups/PITR, security, upgrades, monitoring. | The issue is a single slow query or a modeling decision. |

Two children are common; all three are rare. Add `database` for engine-neutral method, `database-transactions` for transaction semantics, `database-security` for tenancy, and `backend-data-access` only for the application layer.

## Correctness, security and operations

### Correctness

- Model from access patterns, not entity diagrams. The shape that serves the hot read is usually the right one.
- BSON is typed: `ObjectId`, `Date` (UTC milliseconds), `Decimal128`, `Int32`/`Int64`, `BinData`, `Double`. Pick deliberately; `Double` for money and string dates are common defects.
- `_id` is immutable and indexed by default. Choose its type before writing data.
- There is no foreign key. Referential integrity is application-owned; orphaned references are normal unless a cleanup path exists.
- `$lookup` is not a relational join. It can fan out and spill memory; model for access instead where possible.
- Bound document growth. Unbounded embedded arrays eventually hit 16 MB and make every update rewrite a large document.
- MongoDB is not schemaless by intent. Add `$jsonSchema` validation for fields the application relies on.

### Security

- Authentication and TLS are not optional on a reachable port. Deny by default and bind to known interfaces.
- Use least-privilege roles. The application user is not `root` on `admin`.
- Tenant isolation is application- and index-enforced: a tenant key on every document, tenant-scoped unique indexes, and filters that cannot be forgotten. There is no row-level security.
- Treat connection strings, dumps and profiler output as secrets.
- Encryption at rest, client-side field-level encryption and auditing depend on edition and version; verify availability.

### Operations

- Standalone is for development. Production needs a replica set for transactions, oplog, failover and majority write concern.
- Choose write concern against the RPO. `w:1` is acknowledged, not necessarily durable across failover.
- Secondary reads can be stale. Measure lag and route deliberately.
- Every index costs writes, memory and build time. Derive indexes from queries and remove unused ones with evidence.
- A backup is unproven until a restore has been rehearsed and timed.
- Watch lag, oplog window, connections, cache pressure, disk and backup age.

Version-dependent advice: transactions, time-series collections, hidden and wildcard indexes, `$setWindowFields`, `$merge`, plan cache fields and explain output all vary by server major and FCV. Verify on the target.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Treating MongoDB as schemaless | Missing fields, type drift, broken queries | Add `$jsonSchema`; migrate existing documents first. |
| Unbounded array | Documents near 16 MB, slow updates | Bucket, subset or reference; migrate in batches. |
| Standalone in production | No transactions, no oplog, no failover | Convert to a replica set before relying on those features. |
| `w:1` assumed durable | Acknowledged writes lost after failover | Raise write concern to majority/journaled per RPO. |
| Stale secondary reads | Read-your-writes broken | Route to primary or use causal sessions; measure lag. |
| `$lookup` at scale | Memory spill, slow pipelines | Index the foreign field or embed the data. |
| Index explosion | Slow writes, cache pressure | Use `$indexStats`, drop unused indexes with evidence. |
| Exposed deployment | Unauthenticated access possible | Enable auth and TLS, restrict network, audit users. |
| Destructive command without a plan | Data loss | Require explicit approval, a verified backup and a blast-radius statement. |

Destructive operations (`dropDatabase`, `dropCollection`, `deleteMany({})`, `shutdownServer`, replica-set reconfiguration, restore) need explicit confirmation, a verified backup and a statement of what will be lost.

## Verification and completion criteria

The family task is complete when:

- topology, server version, FCV and driver version are recorded with evidence;
- selected and rejected children are justified;
- document growth and validation have been assessed against a stated size budget;
- write/read concern and backup expectations are stated in user terms (what can be lost, what a read may miss);
- tenancy and access controls are identified;
- each proposed change has a verification method and a rollback path;
- Atlas or self-hosted limits and unverified behavior are listed explicitly;
- no command, restore, failover or benchmark is reported as run unless it was run.

Useful checks: `db.version()`, `rs.status()`, `sh.status()`, `db.collection.stats()`, `db.collection.explain('executionStats')`, `db.currentOp()`, `serverStatus()` metrics, and a restore into an isolated deployment.

## Related first-party skills

Load only what the task needs.

| Skill | Load when | Boundary |
|---|---|---|
| `mongodb-modeling` | Document shape, embedding, validation, growth | Child capability |
| `mongodb-queries` | Indexes, aggregation, pagination, explain | Child capability |
| `mongodb-operations` | Replica sets, transactions, backup, security, sharding | Child capability |
| `database` | Engine-neutral persistence method is needed | Family entry |
| `database-modeling` | Invariants and relationships before document translation | Relational discipline |
| `database-transactions` | Isolation, retry classification, outbox | Cross-engine semantics |
| `database-security` | Tenant isolation, encryption, audit | Cross-engine controls |
| `database-reliability` | RPO/RTO and restore rehearsal method | Cross-engine reliability |
| `database-migrations` | Backfill and validation change sequencing | Cross-engine migration |
| `backend-data-access` | Driver/ODM sessions, mapping, connection pool | Application layer |
| `observability` | Metrics, profiler and alert routing | Monitoring |
| `reliability-incident-response` | Live outage or data-loss incident | Incident response |

## External recommendations

None. `catalog/external-skills.yaml` contains no MongoDB-specific entry, and no external skill, extension or tuning pack is required or bundled. First-party fallback is this family and the official documentation below.

## Sources

- MongoDB, *Release Notes* (current stable 9.0-series; 9.0.8 current), accessed 2026-12-08: https://www.mongodb.com/docs/manual/release-notes/
- MongoDB, *Versions and Upgrade Paths*, accessed 2026-12-08: https://www.mongodb.com/docs/mongodb-versions/
- MongoDB, *Software Lifecycle Schedules*, accessed 2026-12-08: https://www.mongodb.com/legal/support-policy/lifecycles
- MongoDB Node.js driver 7.10.0, released 2026-12-03: https://github.com/mongodb/node-mongodb-native/releases
- PyMongo 4.20.2, released 2026-11-25: https://github.com/mongodb/mongo-python-driver/releases
- `mongosh` 2.14.3, released 2026-11-19: https://www.mongodb.com/try/download/shell

Exact patch versions move; re-check before quoting a number. See `references/sources.md` for the full table and caveats.

## Reference map

- [Deployment and versions](references/deployment-and-versions.md): load when the topology or version is open, or feature availability is in question.
- [Shared rules](references/shared-rules.md): load for document limits, BSON types, validation, concern and tenancy rules common to all children.
- [Child routing](references/child-routing.md): load when deciding which capabilities a mixed task needs.
- [Sources](references/sources.md): load when citing versions, checking dates or confirming a documentation URL.
