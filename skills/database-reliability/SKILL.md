---
name: database-reliability
description: "Design and prove database durability: derive RPO and RTO, choose backup and continuous-archiving mechanisms, plan replication and failover, rehearse point-in-time recovery on an isolated target, and write runbooks with monitoring. Use when backups have never been restored, a recovery target must be met, replication lag or failover is in question, or a restore/failover drill must be planned. Never claims a restore or failover ran."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: database
  category: data-persistence
  kind: capability
---

# Database reliability

## Purpose and activation

Outcome: durability and recovery that are stated as numbers and demonstrated by evidence. The deliverable records an RPO and RTO per dataset, names the mechanism that meets them, distinguishes a successful backup from a successful restore, times a restore or failover against an isolated target, and leaves a runbook with exact commands, access, abort conditions and monitoring ownership.

Activate when:

- Backup and point-in-time recovery must be designed for a stated RPO and RTO.
- "We have nightly dumps" needs to be tested against a target measured in minutes.
- A replica is lagging, a failover must be planned, or split-brain risk is unclear.
- A restore or failover rehearsal must be designed, recorded or reviewed.
- SQLite data lives on a device or desktop app and needs a safe backup path.
- A MongoDB replica set, MySQL topology or PostgreSQL cluster must be assessed for durability.
- Retention, encryption, immutability or cross-region copies of backups must be defined.
- A recovery runbook, alert or ownership gap must be closed.

The user performs restores, failovers and production changes. This skill prepares evidence, procedure and verification; it never executes a destructive recovery on its own.

## When not to use

- **Production is failing now.** Use `reliability-incident-response` first; this skill supplies database recovery steps.
- **Backup encryption, restore access and retention policy are the core question.** Use `database-security`; this skill consumes those controls.
- **A dump is slow because a query or index is bad.** Use `database-performance`; keep the consistency constraint.
- **A schema change, backfill or migration must be sequenced.** Use `database-migrations`.
- **The requirement is an application-level retry, timeout or queue.** Use `database-transactions` or the relevant service skill.
- **A broad SLO, error budget or disaster-recovery policy is undecided.** Use `reliability`.
- **The provider's backup feature must be configured.** Use the provider documentation; this skill verifies behavior and records what is opaque.
- **Someone must approve data loss or restoring over the primary.** That is an owner decision; prepare the evidence and the safe procedure.

## Project discovery

Record `unknown` rather than guessing. Do not run a restore, promotion or destructive command during discovery.

| Area | Evidence to collect |
|---|---|
| Engine and platform | Engine, exact version, topology, provider and which backup/replication controls it exposes. |
| Requirements | RPO, RTO, retention, residency, legal hold and who owns each number. |
| Backup mechanism | Tool, schedule, full/incremental/differential, destination, encryption, immutability, last success. |
| Restore evidence | Last restore date, target, duration, verification performed, who ran it. |
| Archiving | WAL/binlog/oplog archiving, archive destination, failure count, retention, gaps. |
| Replication | Topology, sync/quorum mode, lag, slots or retained logs, failover authority, fencing. |
| Write semantics | Commit/write concern, synchronous settings, what "acknowledged" means to the caller. |
| Capacity | Database size, growth, WAL/oplog rate, restore workspace, failover headroom. |
| Monitoring | Backup-age, restore-age, lag, archive-failure and disk alerts, routes and owners. |
| Constraints | Maintenance window, change approval, network path to the restore target, credentials. |

```sql
SELECT version();
SELECT archived_count, failed_count, last_archived_time, last_failed_time FROM pg_stat_archiver;
SELECT slot_name, active, wal_status,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS retained
FROM pg_replication_slots ORDER BY 2 DESC;
SELECT application_name, state, sync_state,
       pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS replay_bytes
FROM pg_stat_replication;
```

MySQL, SQLite and MongoDB expose different catalogs; use the detected engine's replication and backup views and record the exact command in the report.

## Workflow

1. **Write the requirement.** Per dataset: RPO, RTO, retention, residency and the owner who accepts the numbers. If unknown, mark them as a decision owed; do not invent a target.
2. **Inventory the mechanism.** Backup tool and cadence, archive destination, retention, replication topology and sync mode, last restore, and who can perform one.
3. **Find the gap.** Compare mechanism to requirement. Nightly dumps cannot meet a 15-minute RPO. Asynchronous replication can lose the tail on promotion. A snapshot without logs cannot reach a point in time.
4. **Design the target.** Choose physical base backup plus continuous archiving for PITR, plus the replica count and sync mode the RPO needs. State which failures each choice covers and which it does not.
5. **Separate backup from restore evidence.** A green backup job proves the copy ran, not that it is usable. Plan a restore into a new, isolated instance with its own credentials and network path.
6. **Rehearse.** Restore the actual artifact, replay to a target time, validate schema and data, run application smoke queries, and time the whole path. Never rehearse over the primary or a shared environment.
7. **Record evidence.** Date, source backup identifier, target version, commands, measured duration, verification output and every deviation from the runbook.
8. **Automate checks.** Scheduled restore tests, integrity checks, backup-age alerts, archive-failure alerts and lag alerts, each with an owner and a threshold.
9. **Plan failover.** Promotion authority, fencing, client reconnection, replica rejoin or rebuild, and the accepted loss window. Test the decision path, not only the command.
10. **Hand off and report.** Deliver the runbook, access model, rollback/containment path and residual risk. Mark unperformed drills `unverified`.

### Requirement to mechanism

| Requirement | Mechanism | Trade-off to state |
|---|---|---|
| RPO near zero, low latency | Synchronous or quorum replication | Commit latency; write availability depends on enough replicas |
| RPO seconds to minutes | Asynchronous replication plus continuous log archiving | The unreplicated tail is lost on promotion |
| RTO minutes | Warm standby with tested promotion and fencing | Needs failover authority and client reconnection |
| RTO hours | Base backup plus log restore into a new instance | Restore time must be measured, not estimated |
| Recover from a bad deploy or delete | PITR plus a delayed replica where supported | Delayed replica is not a backup; it shares the account and region |
| Logical portability or major upgrade | Dump/restore or logical replication | No physical PITR; sequences, DDL and large objects need care |

## Correctness, security and operations

**Correctness.** A backup is a hypothesis until restored. Verify the full log chain, the timeline and the recovery target; a missing segment or a wrong timeline blocks PITR even when archiving looked healthy. Copying data files without the engine's backup protocol or its logs produces an inconsistent set. A replica is not a backup: it replicates mistakes and deletion. Freeze or snapshot consistency matters: an open WAL/binlog/oplog window defines what can be recovered.

**Security.** Backups, archives and replicas hold the same data as the primary. Encrypt in transit and at rest, separate credentials from the runtime role, use immutability or object lock where available, and restrict who may restore. Restore into an isolated network and account. Never widen permissions to make a restore work; request the specific grant with an owner. Recovery and break-glass access need the same audit trail as normal access.

**Performance.** Backups consume I/O and network; schedule and throttle them against production peaks. Rebuilding a replica can saturate the primary; cap it. Restore speed depends on artifact size, network, disk and replay volume, so measure the whole path. Capacity must cover the restore workspace and the surviving nodes after one failure, not only steady state. Log retention grows with write volume; a stalled archiver fills the disk and can take down the primary.

**Operability.** Every alert needs an owner, a runbook and a threshold derived from measured behavior. Track last successful backup age, last successful restore age, archive failures, replication lag and retained log size. Keep decision authority explicit: who may promote, who may authorise a restore over production, who communicates. Version- and provider-dependent: archive settings, slot behavior, clone features, snapshot consistency and PITR windows differ by major and by managed service. Confirm before quoting one.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Untested backup | Jobs green; restore fails at the worst moment | Restore into an isolated target and record the result |
| Same failure domain | Backup and primary share disk, host, account or region | Create an independent copy and test from it |
| Inconsistent copy | Data files copied without logs or snapshot protocol | Use the engine's backup API or snapshot plus logs; re-verify |
| Promoting a lagging replica | Unreplicated tail is silently lost | Check lag and log position first; refuse if RPO forbids it |
| Split brain | Two primaries accept writes after a partition | Fence one node; require an external failover authority; test it |
| Orphaned slot or retained logs | Disk fills; primary becomes unavailable | Identify the consumer, restore or advance it, add space first |
| Missing archive segment | Recovery stops at a gap | Restore from a newer base backup or accept the loss window |
| Wrong version or topology | Backup will not load or lacks configuration | Verify compatibility and configuration before the emergency |
| SQLite file copied while running | Stale or corrupt snapshot from WAL state | Use the online backup API or `VACUUM INTO`; verify integrity |
| Destructive rehearsal | Restore over production or forced failover without approval | Stop; require a named isolated target and explicit confirmation |
| No restore capacity | Backups exist but workspace, credentials or network do not | Test the full path, not only the artifact |

Never describe a recovery path as working when it has not been exercised. Report it as `unverified` with the missing evidence.

## Verification and completion criteria

```sql
-- Time the recovery, then verify data and schema in the restored instance.
SELECT version();
SELECT count(*) FROM app.invoice;
SELECT count(*) FROM app.invoice WHERE created_at > '<recovery-target>';
-- Constraint and sequence sanity, then application smoke queries.
```

Use the engine's integrity check where it exists (`PRAGMA integrity_check` for SQLite, `CHECK TABLE` for MySQL, `db.collection.validate()` for MongoDB) and record the output, not the exit code alone.

Complete when:

1. RPO, RTO, retention and owners are recorded per dataset.
2. The chosen mechanism is mapped to each requirement, with the failure it cannot cover stated.
3. A restore or PITR replay has run against an isolated target, with source identifier, commands, verification and measured duration.
4. Schema, critical row counts or checksums, constraints and application smoke queries were verified after recovery.
5. Encryption, access control, retention, immutability and failure domains for backups and replicas were checked.
6. Failover names promotion, fencing, client reconnection, rejoin and the accepted loss window.
7. Backup-age, restore-age, archive-failure and lag alerts exist with owners, or the gap is recorded.
8. Every unperformed drill is marked `unverified`; no restore, failover or duration is invented.

## Related first-party skills

- `database` — parent rules: a backup is unproven until restored, backups inherit sensitivity, capacity includes recovery.
- `database-security` — encryption, access, retention and restore authorization for backup artifacts.
- `database-migrations` — backups as the precondition for destructive change and expand/contract sequencing.
- `database-transactions` — what "committed" means under the chosen isolation and sync settings.
- `postgresql-operations` — exact PostgreSQL backup, PITR, replication, failover and upgrade mechanisms.
- `reliability` — SLOs, failure domains and disaster-recovery policy.
- `reliability-incident-response` — live incident command; this skill supplies database recovery steps.
- `reliability-rollback` — application rollback coordination and data-loss disclosure.
- `observability` — lag, backup-age and restore-age metrics and alert routing.
- `devops-deployment` — restore and failover ordering in a release or recovery pipeline.
- Engine skills for the detected engine: `postgresql-*` ready; `mysql`, `sqlite`, `mongodb` (planned) for syntax and platform limits.

## External recommendations

None. Recovery mechanisms and provider behavior depend on the deployed engine, topology and platform, and no external skill can supply your RPO, RTO or failure model. Managed-provider backup documentation is a source, not a recommendation. Any third-party backup tool is a dependency to review and pin.

## Sources

- PostgreSQL 19, *Backup and Restore*, *Continuous Archiving and Point-in-Time Recovery*, `pg_basebackup` and `pg_combinebackup`: https://www.postgresql.org/docs/19/continuous-archiving.html (accessed 2026-12-08).
- PostgreSQL 19, *High Availability, Load Balancing, and Replication* and *Failover*: https://www.postgresql.org/docs/19/warm-standby-failover.html (accessed 2026-12-08).
- MySQL 8.4 Reference Manual, *Backup and Recovery*, binary log, replication and clone: https://dev.mysql.com/doc/refman/8.4/en/backup-and-recovery.html (accessed 2026-12-08).
- SQLite documentation, *Online Backup API*, `VACUUM INTO` and WAL: https://sqlite.org/backup.html (accessed 2026-12-08).
- MongoDB documentation, *Replica Sets*, *Write Concern*, *Back Up and Restore*: https://www.mongodb.com/docs/manual/replication/ (accessed 2026-12-08; MongoDB 8.0 changed majority-read behavior).
- Google SRE Book, *Data Integrity: What You Read Is What You Wrote*: https://sre.google/sre-book/data-integrity/ (accessed 2026-12-08).
- NIST, *SP 800-34 Rev. 1*, contingency planning: https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final (accessed 2026-12-08).

Version, provider and topology change the available mechanisms. Confirm the installed engine's documentation and the provider's backup window before promising a recovery time.

## Reference map

| File | Load when |
|---|---|
| [Backup and restore](references/backup-and-restore.md) | Choosing backup types, proving consistency, writing restore verification or planning a rehearsal. |
| [Replication and failover](references/replication-and-failover.md) | Designing sync mode, diagnosing lag, planning promotion, fencing, rejoin or split-brain prevention. |
| [Point-in-time recovery](references/pitr.md) | Setting up archiving, choosing a recovery target, handling timelines or a missing segment. |
| [Runbook template](references/runbook-template.md) | Writing or reviewing the recovery or failover procedure and its evidence capture. |
| [Failure modes](references/failure-modes.md) | Recovering from a corrupt backup, silent loss, full disk, split brain or a failed restore. |
