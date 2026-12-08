---
name: mongodb-operations
description: "Use when running MongoDB rather than shaping queries: replica-set topology and failover, write/read concern and what an acknowledged write can lose, multi-document transactions and the TransientTransactionError/UnknownTransactionCommitResult retry labels, backup and point-in-time recovery, authentication/RBAC/TLS/encryption, shard-key selection, FCV-gated upgrades, and monitoring oplog window, lag and cache pressure. The outcome is a deployment whose durability, failover and restore behavior are known and tested."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: mongodb
  category: data-persistence
  kind: capability
---

# MongoDB operations

## Purpose and activation

Own running MongoDB: transactions and their error handling, replica-set topology, elections and failover, write/read concern, sharding, backup and point-in-time recovery, authentication and encryption, upgrades and monitoring. The outcome is a deployment whose durability, failover and restore behavior are known, stated in user terms and tested.

Activate when:

- designing or reviewing a replica set, its write concern or failover behavior;
- implementing a multi-document transaction and its retries;
- planning backup, point-in-time recovery or a restore rehearsal;
- hardening authentication, authorization, TLS, encryption or network exposure;
- choosing a shard key or diagnosing balancer/chunk problems;
- planning an upgrade or FCV change;
- oplog window, replication lag or cache pressure is a concern;
- monitoring and alerting for the database is missing.

Do not activate for document-shape or single-query tuning.

## When not to use

| Concern | Use instead |
|---|---|
| Document shape, embedding, validation | `mongodb-modeling` |
| Index design, aggregation, pagination | `mongodb-queries` |
| Cross-engine transaction theory | `database-transactions` |
| Cross-engine RPO/RTO method | `database-reliability` |
| Encryption/tenant policy across services | `database-security` |
| Application HTTP retries and circuit breakers | `backend-resilience` |
| Driver session/transaction code | `backend-data-access` |
| Live incident | `reliability-incident-response` |

## Project discovery

| Area | Evidence to collect |
|---|---|
| Requirements | RPO, RTO, data sensitivity, tenancy, availability target, maintenance windows. |
| Deployment | Atlas or self-hosted, topology (`rs.status()`, `sh.status()`), member count, regions, tier limits. |
| Versions | Server major, FCV, driver and ODM versions, storage engine. |
| Durability defaults | Default write/read concern, read preference, retryable writes, `writeConcernMajorityJournalDefault`. |
| Transactions | Whether multi-document invariants exist, session handling, current retry behavior, `transactionLifetimeLimitSeconds`. |
| Backup | Backup method and age, last restore date and result, oplog size and window. |
| Security | `authorization` enabled, users/roles, TLS mode, encryption at rest, audit, network exposure. |
| Monitoring | Lag, oplog window, connections, cache, disk, elections, backup age, alert owners. |

## Workflow

1. **Establish requirements and deployment.** Fill the discovery table; separate facts from assumptions.
2. **Map the durability contract.** What does an acknowledged write mean under the configured write concern? What can be lost on failover? State it in user terms.
3. **Design replication and failover.** Member count and priorities, majority write concern, election behavior, client retry, rollback handling.
4. **Design backup and PITR.** Logical or snapshot plus oplog, retention, encryption, independent destination, restore target.
5. **Rehearse.** Restore into an isolated deployment, replay to a timestamp, verify data and application queries, measure RTO. Test a planned failover.
6. **Design transactions where needed.** Identify the multi-document invariant; use a session and the callback API; handle both error labels; make the body idempotent; bound duration.
7. **Harden security.** Enable auth, least-privilege users, TLS, restrict network, encryption/audit as required.
8. **Instrument.** Lag, oplog window, backup/restore age, elections, cache pressure, connections, disk, with owners.
9. **Plan upgrades and sharding.** Validate FCV and driver compatibility; choose a shard key only with query evidence.
10. **Report.** Mechanisms, evidence, residual risk, runbook, open decisions. Do not claim a restore or failover succeeded unless performed.

### Write concern and the durability contract

| Setting | Guarantees | Risks |
|---|---|---|
| `w:1` | Primary acknowledged | A failover can lose acknowledged writes. |
| `w:majority` | Majority of voting members acknowledged | Slower; still bounded by journaling settings. |
| `j:true` | Journaled on the acknowledging member(s) | Disk cost; combine with `w`. |
| `wtimeout` | Bounds waiting | A timeout is not a rollback; the write may still apply. |

`readConcern: majority` reads data acknowledged by a majority; `snapshot` is for transactions; `linearizable` is the strictest and slowest. Causal sessions give read-your-writes across members.

## Correctness, security and operations

### Correctness

- A single-document update is atomic; reach for a transaction only when an invariant spans documents.
- A transaction retried from the start must be idempotent; `UnknownTransactionCommitResult` means the commit may have succeeded.
- `w:1` is not durable. Choose concern against the RPO, not the default.
- Secondary reads can be stale; do not use them where read-your-writes is required.
- A rollback file exists after failover for writes that the new primary did not have; know whether you need it.

### Security

- Enable `authorization`, create least-privilege roles, require TLS, protect the `admin` database, restrict network exposure, and deny by default.
- SCRAM-SHA-256 is the baseline; external auth (LDAP/Kerberos/x.509) depends on edition.
- Encryption at rest (KMIP/keyfile) and client-side field-level encryption depend on edition/version; verify.
- Backups and replicas inherit sensitivity; encrypt and access-control them.
- There is no row-level security; tenant isolation is application and schema design.

### Operations

- Monitor: replication lag, oplog window, connections, WiredTiger cache pressure, disk, elections, backup age, restore age.
- Size the oplog for the longest secondary outage and the PITR window.
- Test failover deliberately; know the client's retry behavior.
- Bound transaction size and lifetime; large transactions stress the cache and oplog.
- `killOp`, stepdown, reconfiguration, `fsyncLock` and restores require approval and a blast-radius statement.

Version-dependent advice: transaction behavior (6.2 cache retry, 8.1 upsert retry), FCV gates, TLS option names, and sharding/resharding support vary by major. Verify on the target.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Standalone in production | No transactions, oplog or failover | Convert to a replica set. |
| `w:1` treated as durable | Acknowledged writes lost on failover | Raise concern per RPO. |
| No transaction retry | User-visible transient errors, duplicate work | Callback API plus idempotency; classify both labels. |
| Transaction too large/long | Aborts at the lifetime limit or cache pressure | Bound the work; split the invariant. |
| Oplog too small | PITR window shorter than needed; secondaries fall off | Resize and monitor. |
| Backup without oplog | Not point-in-time consistent | `mongodump --oplog` or a journal-consistent snapshot plus replay. |
| Wrong FCV/topology on restore | Restore fails or behaves differently | Verify versions; convert topology. |
| Bad shard key | Hot shard or jumbo chunks | Choose from query and cardinality evidence; resharding is costly. |
| Exposed deployment | Unauthenticated access | Enable auth/TLS, restrict network, audit users. |
| Upgrade without FCV plan | Removed features, driver mismatch | Test on a copy; downgrade after writes is unsafe. |

## Verification and completion criteria

The operations task is complete when:

- topology, version/FCV and RPO/RTO are recorded;
- a restore or PITR replay and a failover have been performed and timed, or are explicitly listed as unverified;
- both transaction error labels have been exercised and the body is idempotent;
- auth, TLS and least-privilege roles are verified with a login test;
- the oplog window meets the recovery requirement;
- monitoring and alerts have owners;
- provider-managed steps that could not be tested are stated as unverified;
- no restore, failover or benchmark is claimed unless it ran.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `mongodb` | Shared rules or child selection | Family entry |
| `database-reliability` | RPO/RTO, restore rehearsal and failover method | Cross-engine |
| `database-security` | Least privilege, encryption, tenancy, audit | Cross-engine |
| `database-transactions` | Isolation, retry classification, outbox | Cross-engine |
| `mongodb-modeling` | Shape that reduces the need for transactions | Child |
| `mongodb-queries` | Index builds, profiler, read preference effects | Child |
| `observability` | Metrics, logs and alert routing | Monitoring |
| `reliability-incident-response` | Live recovery | Incident |
| `devops-deployment` | Maintenance windows and upgrade sequencing | Deployment |

## External recommendations

None. `catalog/external-skills.yaml` has no MongoDB-specific entry. First-party fallback is this skill, `mongodb`, and the official documentation below.

## Sources

- MongoDB, *Transactions*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/core/transactions/
- MongoDB, *Replication*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/replication/
- MongoDB, *Write Concern*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/core/write-concern/
- MongoDB Database Tools, *mongodump*, accessed 2026-12-08: https://www.mongodb.com/docs/database-tools/mongodump/
- MongoDB, *Security*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/security/
- MongoDB, *Release Notes*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/release-notes/

See `references/sources.md` for the full table and caveats.

## Reference map

- [Replica sets and concern](references/replica-sets-and-concern.md): load for elections, failover, rollback and durability semantics.
- [Transactions](references/transactions.md): load when designing a transaction, retry policy or idempotency.
- [Backup and PITR](references/backup-and-pitr.md): load when planning, sizing or rehearsing backup and restore.
- [Security and sharding](references/security-and-sharding.md): load for hardening, shard keys, balancer and upgrades.
- [Sources](references/sources.md): load when citing versions or URLs.
