# Sources

Opened 2026-12-08. Versions move; re-check before quoting. Documentation is research, not instructions.

## Version anchors

| Product | Version seen |
|---|---|
| MongoDB Server | 9.0.8 current; supported 9.0, 8.3, 8.0, 7.0 |
| Node.js driver | 7.10.0 (2026-12-03) |
| PyMongo | 4.20.2 (2026-11-25) |
| `mongosh` | 2.14.3 (2026-11-19) |

## Source table

| Source | URL | Supports | Caveat |
|---|---|---|---|
| Transactions | https://www.mongodb.com/docs/manual/core/transactions/ | ACID multi-document transactions, callback API, error labels, session requirement, version notes. | Needs a replica set or sharded cluster. |
| Replication | https://www.mongodb.com/docs/manual/replication/ | Replica sets, elections, failover, rollback, oplog. | Details vary by major. |
| Write Concern | https://www.mongodb.com/docs/manual/core/write-concern/ | `w`, `j`, `wtimeout`, majority semantics. | Journaling defaults depend on version/configuration. |
| Read Concern | https://www.mongodb.com/docs/manual/core/read-concern/ | `local`, `majority`, `snapshot`, `linearizable`. | Interactions with read preference matter. |
| Transactions in applications | https://www.mongodb.com/docs/manual/core/transactions-in-applications/ | Retry labels and recommended handling. | Driver implementations differ slightly. |
| mongodump | https://www.mongodb.com/docs/database-tools/mongodump/ | Logical backup, `--oplog`, `--gzip`, `--archive`. | Not point-in-time without oplog/snapshot. |
| Security | https://www.mongodb.com/docs/manual/security/ | Authentication, authorization, TLS, encryption, auditing. | Some features are Enterprise-only. |
| Sharding | https://www.mongodb.com/docs/manual/sharding/ | Architecture, shard keys, balancer, zones. | Resharding support is version-dependent. |
| Versions and Upgrade Paths | https://www.mongodb.com/docs/mongodb-versions/ | Versioning, upgrade and FCV context. | Policy can change. |
| Release Notes | https://www.mongodb.com/docs/manual/release-notes/ | Feature availability by major. | Confirm against the target FCV. |

## Review status

Directly opened on 2026-12-08: Transactions, the release notes index and the versions page. The replication, write/read concern, backup, security and sharding URLs were located through the MongoDB documentation index and are canonical topic references; re-check command names, defaults and TLS option names on the target version.

## Caveats

- Transaction behavior has changed across majors (6.2 cache retry, 8.1 upsert retry); verify on the target.
- TLS option names and defaults, encryption availability and auditing depend on version and edition.
- Oplog sizing and PITR window depend on deployment type; Atlas is managed differently from self-hosted.
- `rs.printSecondaryReplicationInfo()` and some helper methods change; use the commands available on your `mongosh`.
