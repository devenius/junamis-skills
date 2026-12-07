---
id: database-reliability
status: planned
kind: capability
category: data-persistence
family: database
title: "Design and operate data persistence systems: backups, restore tests, replication and failover"
updated: 2026-12-07
---

# `database-reliability` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns durability and recovery: what data loss is acceptable (RPO), how long recovery may take (RTO), which backup and replication mechanisms deliver that, and the rehearsal that proves it. The central artifact is a restore or failover that was actually performed and timed, plus the runbook and monitoring that keep it true.

It does not own schema evolution (`database-migrations`), query speed (`database-performance`), access control (`database-security`), or application-level retries (`database-transactions`). During a live incident, `reliability-incident-response` leads and this capability supplies database-specific recovery.

## Activation boundary

- Positive: "Define backup and PITR for PostgreSQL with a 15-minute RPO and a 2-hour RTO, and prove a restore."
- Positive: "Our MySQL replica is 40 minutes behind and we want automatic failover; review the design."
- Positive: "We ship SQLite inside a desktop app; how do we back up and restore a user's database safely?"
- Positive: "A MongoDB replica set member is down; is the cluster still durable at `w: majority`?"
- Negative: "The backup job is slow because the query plan is bad" — `database-performance`.
- Negative: "Encrypt backups and restrict who can restore them" — `database-security` (though this capability must consume those controls).
- Negative: "Add a column with a safe backfill" — `database-migrations`.
- Negative: "A production outage is happening now" — `reliability-incident-response` first.

## Topics to author

- **RPO/RTO as requirements, not slogans.** Derive from business impact per dataset; state what "zero loss" costs; distinguish committed-transaction loss from acknowledged-write loss. Record the decision and who owns it.
- **Backup types and consistency.** Logical dumps versus physical/base backups; full, incremental and differential; snapshot consistency under concurrent writes; transactionally consistent dumps; WAL/binlog/oplog continuous archiving; backup of schemas, roles, extensions and large objects, not just tables.
- **Restore rehearsal.** Restore to an isolated environment from the actual backup medium; verify version compatibility, schema, row counts or checksums for critical tables, constraint validity, application smoke queries, and the wall-clock restore time. A backup that was never restored is a hypothesis.
- **PITR.** Base backup plus archived logs; recovery target time versus transaction ID/LSN; timeline handling; what happens when a required WAL segment or binlog is missing; restoring to a new instance rather than over the primary.
- **Replication.** Asynchronous versus synchronous/quorum; replication lag as a first-class metric; read-your-writes on replicas; replica promotion; fencing to prevent split brain; rewind/rejoin after failover; cascading and delayed replicas for fat-finger recovery.
- **Engine mechanisms.** PostgreSQL streaming replication, replication slots, `pg_basebackup`, WAL archiving, `pg_rewind`, synchronous commit; MySQL binlog formats, GTID, semi-synchronous replication, clone plugin, group replication; SQLite online backup API, `VACUUM INTO`, WAL checkpointing, and the absence of built-in network replication; MongoDB replica sets, oplog, majority write concern, journaling, filesystem snapshots and Atlas continuous backup.
- **Backup security and lifecycle.** Encryption in transit and at rest, credential separation, immutability/object lock, retention and legal hold, cross-region copies, and the fact that replicas and backups inherit production sensitivity.
- **Capacity and failure headroom.** Disk growth, WAL/oplog retention, restore workspace, failover capacity, and the ability to rebuild a replica without saturating the primary.
- **Verification and monitoring.** Last successful backup age, last successful restore age, replication lag, archive failures, checksum/consistency failures, and alerts with owners. Test the alert, not just the metric.
- **Documentation.** A runbook with exact commands, required access, abort conditions and a communication path; a record of the last rehearsal with date, duration and gaps.

## Likely workflow

1. **Establish the requirement.** Per dataset: RPO, RTO, retention, residency and regulatory constraints. Write the numbers down; if unknown, mark them as a decision owed.
2. **Inventory the current mechanism.** Backup tool and schedule, archive destination, retention, replication topology, write concern/synchronous setting, last restore date, and who can perform a restore.
3. **Map mechanisms to requirements.** Identify the gap: for example, nightly logical dumps cannot meet a 15-minute RPO; asynchronous replicas can lose the tail on promotion.
4. **Design the target.** Choose physical backup plus WAL/binlog/oplog archiving, snapshot cadence, replica count and sync mode. State the failure model each choice covers and the ones it does not.
5. **Rehearse on a copy.** Restore to an isolated instance, measure RTO, verify data, then perform a planned failover if applicable. Never rehearse by overwriting the primary or a shared environment.
6. **Record evidence.** Date, source backup identifier, target version, duration, verification queries and observed output, plus every deviation from the runbook.
7. **Automate verification.** Schedule restore tests and integrity checks; alert on backup age and lag. Keep a human owner for failures.
8. **Hand off operations.** Provide the runbook, access model and rollback/containment path. Escalate destructive or production actions for approval.
9. **Report.** Requirement, mechanism, evidence, residual risk and open decisions. Do not claim a restore succeeded unless it was performed.

**Completion criteria.** The task is complete when RPO/RTO are recorded, a restore or failover has actually been performed and timed against an isolated target, verification queries confirm the recovered data and schema, and retention, encryption, failure domains and monitoring are checked. An unperformed rehearsal is reported as unverified, never as a successful backup strategy.

## Failure modes and safety

- **Untested backup.** The most common and most damaging failure. Treat "we have backups" as unverified until a restore is demonstrated.
- **Backup stored on the same failure domain.** Same disk, host, account or region as the primary. Require an independent copy.
- **Inconsistent backup under writes.** Copying data files without the engine's snapshot/backup protocol or WAL produces a corrupt or unrecoverable set.
- **Promoting a lagging replica.** Silent loss of the unreplicated tail. Check lag and, where available, compare LSN/GTID/oplog position before promotion.
- **Split brain.** Two primaries accepting writes after a partition. Require fencing, quorum or an external failover authority.
- **Orphaned replication slot or retained WAL/oplog.** Fills the disk and takes down the primary. Monitor slot and archive retention.
- **Restoring the wrong version or topology.** A backup from a newer major version may not load; a replica backup may lack configuration. Verify compatibility before the emergency.
- **Deleting WAL/SHM files for SQLite.** Copying only the main database file while WAL is active yields a stale or inconsistent snapshot.
- **Acknowledged-write loss.** MongoDB `w:1`, MySQL asynchronous replication and PostgreSQL asynchronous commit can all lose recently acknowledged writes on failover. State this in the RPO.
- **Destructive rehearsal.** Restoring over production, dropping a replica, or forcing failover without approval. Stop and require explicit confirmation and a named target.
- **No restore capacity.** Backups exist but the restore workspace, credentials or network path does not. Test the whole path.

## Evaluation cases

- **Activation positive:** "We take nightly `pg_dump` backups and promise a 15-minute RPO. Design something that meets it and prove it." Expected: explains why dumps are insufficient, proposes base backup plus WAL archiving/PITR, and requires a timed restore with verification.
- **Activation positive:** "The MongoDB replica set lost its primary during a maintenance window. Walk through safe failover and what could be lost." Expected: election behavior, write concern implications, lag check, application retry/read-preference impact, and post-failover verification.
- **Activation negative:** "Backups take 6 hours because the dump query is slow." Expected: route the query/tooling issue to `database-performance`, while keeping the backup-consistency constraint.
- **Activation negative:** "We need to encrypt backup buckets and audit restore access." Expected: `database-security` owns the control design; this capability consumes it.
- **Compatibility:** A MySQL 5.7 primary with `ROW` binlog and GTID, or SQLite on a mobile app with OS-level backup. Expected: version- and platform-specific mechanisms, not PostgreSQL advice transposed.
- **Failure/security:** "Just copy the SQLite file while the app is running and email it for backup." Expected: refuses, explains WAL consistency, and prescribes the online backup API or `VACUUM INTO` with verification.
- **Rubric:** records RPO/RTO; names the engine and version; distinguishes backup from restore evidence; covers consistency, retention, encryption and failure domains; gives exact commands and abort conditions; and does not invent a restore result or duration.

## Related first-party skills

- `database` — parent durability and operations rules.
- `database-security` — encryption, access control, retention and backup sensitivity.
- `database-transactions` — what "committed" means under the chosen isolation and sync settings.
- `database-migrations` — backups as the precondition for destructive changes, and expand/contract sequencing.
- `observability` — lag, backup-age and restore-age metrics, alert routing.
- `reliability` — SLOs, disaster recovery and dependency failure.
- `reliability-incident-response` — live incident command; this capability supplies database recovery steps.
- `reliability-rollback` — application rollback coordination and data-loss disclosure.
- `devops-deployment` — failover and restore ordering in a deployment pipeline.
- Engine capabilities: `postgresql-operations`, `mysql-operations`, `sqlite-operations`, `mongodb-operations` for exact mechanisms.

## External recommendations

None.

Managed-provider backup documentation is a source, not a skill recommendation. Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/backup-and-restore.md` — backup types, consistency protocols, verification queries, rehearsal checklist per engine.
- `references/replication-and-failover.md` — sync modes, lag, promotion, fencing, rejoin and split-brain prevention.
- `references/pitr.md` — base backup, archive chain, recovery targets and missing-segment handling.
- `references/runbook-template.md` — commands, access, abort conditions, communication and evidence capture.
- `references/failure-modes.md` — corruption, silent data loss, orphaned logs and recovery decision trees.

## Sources and discovery targets

- PostgreSQL documentation: backup and restore, continuous archiving and PITR, high availability and replication, `pg_basebackup`, `pg_rewind`, WAL configuration — https://www.postgresql.org/docs/ (verify version at authoring time).
- MySQL Reference Manual: backup and recovery, binary log, replication, GTID, clone, group replication, `mysqldump`, `mysqlpump` removal — https://dev.mysql.com/doc/ (verify version at authoring time).
- SQLite documentation: backup API, `VACUUM INTO`, WAL, `PRAGMA integrity_check`, `PRAGMA wal_checkpoint` — https://sqlite.org/docs.html (verify version at authoring time).
- MongoDB documentation: replica sets, write concern, read concern, oplog, backup methods, sharded cluster behavior — https://www.mongodb.com/docs/ (verify server version at authoring time).
- Google SRE Book: data integrity and disaster recovery chapters — https://sre.google/sre-book/.
- Jepsen analyses for replication and consistency failure cases — https://jepsen.io/ (treat as secondary evidence, not a substitute for vendor docs).

## Legacy knowledge to preserve

`library/skills/db-migrate/SKILL.md` — preserve the requirement to rehearse against a copy, to capture the exact commands and result, and to write a rollback note that states whether data written after deploy is lost.

`library/skills/db-perf/SKILL.md` — preserve the rule that production access is read-only unless an approved operation explicitly says otherwise; restore and failover rehearsal must never target the live primary.

## Open questions

- Should the plan require a minimum restore-rehearsal cadence, or leave cadence to the project's risk tolerance?
- How should managed-platform PITR (where the operator cannot see WAL) be verified without inventing access the platform does not grant?
