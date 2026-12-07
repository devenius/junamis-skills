---
id: mongodb-operations
status: planned
kind: capability
category: data-persistence
family: mongodb
title: "Design and operate MongoDB document databases: transactions, replica sets, backups and security"
updated: 2026-12-07
---

# `mongodb-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns running MongoDB: multi-document transactions and their error handling, replica-set topology, elections and failover, write/read concern, sharding, backup and point-in-time recovery, authentication/authorization/TLS/encryption, upgrades and monitoring. The outcome is a deployment whose durability, failover and restore behavior are known and tested.

It does not own document modeling (`mongodb-modeling`), index/aggregation tuning (`mongodb-queries`), or application-level retry design (`backend-resilience`), though it defines the database side of retries.

## Activation boundary

- Positive: "Design a three-member replica set with majority write concern and prove failover."
- Positive: "Implement a multi-document transaction for an inventory transfer and handle retries."
- Positive: "Set up backup and point-in-time recovery for a self-hosted MongoDB 6.0 cluster."
- Positive: "Harden MongoDB: authentication, RBAC, TLS and network exposure."
- Positive: "Our oplog window is 30 minutes and the secondary lags by 10."
- Positive: "Choose a shard key for a multi-tenant workload."
- Negative: "Design the document shape." — `mongodb-modeling`.
- Negative: "Why is this aggregation slow?" — `mongodb-queries`.
- Negative: "Application-level HTTP retries." — `backend-resilience`.
- Negative: "PostgreSQL RLS." — `postgresql-security`.

## Topics to author

- **Replica sets.** Primary/secondary/arbiter, elections and priorities, `rs.status()`/`rs.conf()`, majority commit point, rollback files, failover, `writeConcernMajorityJournalDefault`, member voting, delayed and hidden members, replica-set tags and read preferences.
- **Write and read concern.** `w:1`, `w:majority`, `j:true`, `wtimeout`; `readConcern: local|majority|snapshot|linearizable`; `readPreference`; causal consistency with sessions (`afterClusterTime`); the meaning of "acknowledged" and what can be lost on failover. Match these to the RPO and the user contract.
- **Transactions.** Sessions, `startTransaction`, `commitTransaction`, `abortTransaction`, `withTransaction`; snapshot isolation; multi-document atomicity; replica set or sharded cluster required; 60-second default `transactionLifetimeLimitSeconds`; error labels `TransientTransactionError` and `UnknownTransactionCommitResult`; idempotency and retry; transaction size and oplog limits; avoiding transactions when a single-document atomic update suffices.
- **Sharding.** Shard key choice (cardinality, frequency, monotonicity), hashed versus ranged, chunk migration and balancer, zones, `mongos` routing, targeted versus scatter-gather queries, distributed transactions, and the operational cost of a bad key. Shard key immutability (until resharding support in newer versions; verify).
- **Backup.** `mongodump`/`mongorestore` (logical, `--oplog` for a consistent point-in-time of a replica set, `--gzip`), filesystem snapshots with `fsyncLock`/`fsyncUnlock` or a journal-consistent snapshot, Atlas continuous backup/PITR, oplog replay, and restore to a different version or topology. Verify by restoring and running application queries.
- **PITR.** Oplog window sizing, `oplogSizeMB`, replay to a timestamp, Atlas PITR limits, and what happens when the window is exceeded.
- **Security.** `authorization: enabled`, SCRAM-SHA-256, `db.createUser` with least-privilege built-in and custom roles, `admin` versus application databases, TLS (`net.tls.mode`), `requireTLS`, encryption at rest (KMIP/keyfile), client-side field-level encryption, auditing, network binding and firewall, and the absence of row-level security.
- **Upgrades.** FCV, `setFeatureCompatibilityVersion`, rolling upgrade order (secondaries, then step down primary), driver compatibility, removed operators, index build behavior, and the inability to downgrade after FCV change without care.
- **Monitoring.** `serverStatus`, `db.currentOp()`, `db.killOp()`, profiler, `mongostat`/`mongotop`, replica lag, oplog window, connection counts, WiredTiger cache (`wiredTiger.cache`), disk, election events, Atlas metrics. Alert on lag, oplog window, backup age and restore age.
- **Capacity and maintenance.** WiredTiger cache sizing, disk headroom for oplog and index builds, `compact`, `reIndex`, connection limits, and the operational cost of large deletions.
- **Runbooks.** Exact commands, required privileges, abort conditions, verification and evidence capture.

## Likely workflow

1. **Establish requirements and deployment.** RPO/RTO, topology, version/FCV, Atlas or self-hosted, auth/TLS status, write/read concern defaults, oplog size and last backup/restore.
2. **Map the durability contract.** What does an acknowledged write mean under the configured write concern? What can be lost on failover? State it in user terms.
3. **Design replication and failover.** Member count and priorities, majority write concern, election behavior, client retry, old-primary rollback handling, and fencing.
4. **Design backup and PITR.** Logical or snapshot plus oplog, retention, encryption, independent destination, and a restore target semantic.
5. **Rehearse.** Restore to an isolated deployment, replay to a timestamp, verify data and application queries, and measure RTO. Test a planned failover.
6. **Design transactions where needed.** Identify the multi-document invariant; use a session and `withTransaction`; handle both error labels; make the body idempotent; bound the transaction.
7. **Harden security.** Enable auth, create least-privilege users, require TLS, protect the admin database, restrict network exposure, enable encryption/audit as required.
8. **Instrument.** Lag, oplog window, backup/restore age, elections, cache pressure, connections and disk. Give alerts owners.
9. **Plan upgrades and sharding.** Validate FCV and driver compatibility; choose a shard key only with query evidence.
10. **Report.** Mechanisms, evidence, residual risk, runbook and open decisions. Do not claim a restore or failover succeeded unless performed.

**Completion criteria.** The task is complete when topology, version/FCV and RPO/RTO are recorded, a restore or PITR replay and a failover have been performed and timed, and both transaction error labels have been exercised. Auth, TLS and least-privilege roles are verified, the oplog window meets the recovery requirement, and any provider-managed step that could not be tested is stated as unverified.

## Failure modes and safety

- **Standalone in production.** No transactions, no oplog, no automatic failover. Use a replica set.
- **`w:1` treated as durable.** A failover can lose acknowledged writes. Choose `majority`/journaled against the RPO.
- **No transaction retry.** `TransientTransactionError` surfaces to the user; `UnknownTransactionCommitResult` can duplicate work. Use `withTransaction` plus idempotency.
- **Transaction too large or too long.** Hits the 60-second limit or oplog/BSON limits. Bound the work.
- **Oplog too small.** The window is shorter than the backup/PITR requirement or a secondary's outage. Size it and monitor.
- **Backup without oplog.** `mongodump` of a live replica set without `--oplog` is not point-in-time consistent.
- **Restoring the wrong FCV or topology.** The restore fails or behaves differently. Verify versions and convert standalone/replica-set targets.
- **Bad shard key.** Monotonic keys create a hot shard; low-cardinality keys create jumbo chunks. Choose from query and cardinality evidence.
- **Exposed deployment.** No auth/TLS on a reachable port. Deny by default.
- **`db.killOp()` or stepdown during peak.** Can abort transactions and trigger elections. Require approval and a blast-radius statement.
- **Upgrade without FCV planning.** Removed features and driver incompatibility. Validate on a copy; downgrade after writes is unsafe.
- **Destructive operations.** `dropDatabase`, `dropCollection`, `deleteMany({})`, `shutdownServer`, replica-set reconfiguration, `fsyncLock`, and restore require explicit approval, a verified backup and a connection-target check.

## Evaluation cases

- **Activation positive:** "Design a three-member replica set with a 5-minute RPO and prove failover and restore." Expected: majority/journaled write concern, oplog sizing, backup plus oplog, a timed restore, failover test and the loss window stated.
- **Activation positive:** "Implement a multi-document inventory transfer with retries." Expected: session transaction, `withTransaction`, both error labels, idempotency, bounded duration and a concurrent test.
- **Activation negative:** "Design the order document." — `mongodb-modeling`.
- **Activation negative:** "This aggregation spills to disk." — `mongodb-queries`.
- **Compatibility:** MongoDB 4.0 (transactions on replica sets, no `$merge`), 4.4/5.0/6.0/7.0, Atlas serverless limits, or a sharded cluster. Expected: version/FCV/topology discovery before commands.
- **Failure/security:** "Promote the secondary immediately; it is only slightly behind." Expected: checks lag and the majority commit point, explains the loss window, and requires an explicit RPO decision.
- **Rubric:** states topology, version/FCV and RPO/RTO; distinguishes acknowledged from durable; covers write concern, oplog, backup/PITR and failover; handles transaction error labels; and does not invent restore or lag figures.

## Related first-party skills

- `mongodb` — family entry point and shared rules.
- `database-reliability` — cross-engine RPO/RTO, restore rehearsal and failover method.
- `database-security` — least privilege, encryption, tenancy and audit.
- `database-transactions` — isolation, retry classification and outbox patterns.
- `mongodb-modeling` — document shape that reduces the need for transactions.
- `mongodb-queries` — index builds, profiler and read preference effects.
- `observability` — metrics, logs and alert routing.
- `reliability-incident-response` / `reliability-rollback` — live recovery and application rollback.
- `devops-deployment` — maintenance windows and upgrade sequencing.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/replica-sets.md` — elections, write/read concern, failover and rollback.
- `references/transactions.md` — sessions, error labels, limits and idempotency.
- `references/backup-and-pitr.md` — mongodump, snapshots, oplog replay and rehearsal.
- `references/security.md` — auth, RBAC, TLS, encryption and auditing.
- `references/sharding.md` — shard-key selection, balancer and zones.
- `references/upgrades.md` — FCV, rolling order and compatibility.
- `references/failure-modes.md` — lost writes, oplog exhaustion, election storms and recovery.

## Sources and discovery targets

- MongoDB documentation: replica sets, write concern, read concern, transactions, sharding, backup and restore, `mongodump`, oplog, security, TLS, encryption, auditing, FCV and upgrades, monitoring — https://www.mongodb.com/docs/ (verify server version at authoring time).
- MongoDB release notes and compatibility matrix for the target version and drivers.
- MongoDB Atlas documentation for continuous backup/PITR, limits and monitoring.
- The detected driver documentation for sessions and transaction retries.

## Legacy knowledge to preserve

`library/skills/db-migrate/SKILL.md` — preserve rehearsing on a copy, recording exact commands and results, and disclosing data loss; applied changes are immutable.

`library/skills/db-perf/SKILL.md` — preserve read-only production review; failover, `killOp`, reconfiguration and restore require explicit approval.

## Open questions

- Should the plan require `w:majority` by default, or derive it from the RPO per collection?
- How should Atlas-managed PITR be verified when the operator cannot replay the oplog manually?
