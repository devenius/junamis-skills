# Deployment and versions

Load this when the topology is undecided or a feature's availability is in question. Record what you observed; do not assume the latest release.

## Deployment shapes

| Shape | What it gives | What it costs or lacks |
|---|---|---|
| Standalone `mongod` | Simplest local development. | No multi-document transactions, no oplog, no automatic failover, weakest durability. Not for production. |
| Replica set (3+ voting members) | Primary/secondary replication, automatic failover, oplog, transactions, majority write concern, read preferences. | Election windows, possible rollbacks of uncommitted writes, more hosts. |
| Sharded cluster (`mongos` + config server replica set + shards) | Horizontal scale and large data sets. | Shard-key choice is hard to reverse, balancer and chunk migration cost, distributed transactions. |
| Atlas (dedicated, shared, serverless) | Managed backup/PITR, monitoring, upgrades, built-in majority write concern on standard connection strings. | Tier limits, fewer knobs, version and feature constraints, cost. |

A replica set is the default production shape. Use sharding only when a single replica set cannot meet data size or write throughput, and only with evidence.

## Discovery commands

```javascript
db.version()
db.adminCommand({ getParameter: 1, featureCompatibilityVersion: 1 })
db.adminCommand({ buildInfo: 1 })
db.serverStatus().storageEngine
db.hello()                       // topology, primary, tags
rs.status(); rs.conf()           // replica set
sh.status()                      // sharded cluster
db.getSiblingDB("admin").runCommand({ getDefaultRWConcern: 1 })
```

Drivers: read the manifest or lockfile (for example `package.json`/`pnpm-lock.yaml` for the Node.js driver, `pyproject.toml`/`requirements.txt` for PyMongo), then `db.hello()` for the server it talks to. Driver major and server major are independent; consult the driver compatibility matrix.

## Version anchors (checked 2026-12-08)

- Current server: 9.0-series, 9.0.8.
- Supported server lines: 9.0, 8.3, 8.0, 7.0. 8.2 was a rapid release and is end of life; older lines are end of life.
- 8.0 is the long-lived line many self-managed deployments still run; 7.0 reaches end of life in 2027.
- Node.js driver: 7.10.0. PyMongo: 4.20.2. `mongosh`: 2.14.3.

These numbers change. Re-verify against the release notes and lifecycle page before quoting them to a user, and never assume the installed version equals the newest.

## Feature availability to verify, not assume

| Feature | Caveat |
|---|---|
| Multi-document transactions | Require a replica set or sharded cluster; unavailable on standalone. |
| Time-series collections | Introduced in 5.0; views and options changed across later majors. |
| `$setWindowFields`, `$merge`, `$out` | Version-gated; check the target major. |
| Hidden indexes | Version-gated. |
| Wildcard indexes | Version-gated and costly. |
| `$search`, `$vectorSearch` | Atlas Search / Vector Search, not plain self-hosted MongoDB. |
| Clustered collections | 5.3+; affects `explain` stage names. |
| Cost-based plan selection changes | 8.3 changed default plan selection for eligible queries; explain output differs by version. |
| `expressionEvaluationPeakMemoryBytes` | New in 9.0 explain output. |

FCV matters as much as the binary version: during an upgrade, features of the new major may be disabled until `setFeatureCompatibilityVersion` is raised. Read FCV before recommending a feature.

## Atlas versus self-hosted

- Backups: Atlas offers continuous backup and PITR; self-hosted needs `mongodump --oplog`, filesystem snapshots or an oplog replay strategy you rehearse.
- Limits: Atlas tiers cap storage, connections, IOPS and some server parameters; serverless has further limits.
- Write concern: standard Atlas connection strings set majority write concern; self-hosted defaults may not.
- Security: Atlas handles auth, TLS and network controls, but database users and roles are still your responsibility.
- Version: you may not control the patch, and upgrade timing.

State which deployment you are advising for, and mark any provider-managed behavior you could not verify as unverified.
