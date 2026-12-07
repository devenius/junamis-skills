---
id: postgresql-operations
status: planned
kind: capability
category: data-persistence
family: postgresql
title: "Build and operate PostgreSQL databases: vacuum, backups, PITR, replication and monitoring"
updated: 2026-12-07
---

# `postgresql-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns running a PostgreSQL instance over time: autovacuum and bloat, transaction-ID wraparound, backup and point-in-time recovery, streaming replication and failover, monitoring and alerting, capacity, and major-version upgrades. The outcome is an operationally proven database: a restore that has been timed, vacuum that keeps up, and replication whose lag and failover behavior are known.

It does not own deploy sequencing (`database-migrations`), query tuning (`postgresql-queries`), or role/RLS design (`postgresql-security`). It supplies the PostgreSQL mechanisms to `database-reliability`.

## Activation boundary

- Positive: "Autovacuum is not keeping up on a high-churn table and `age(datfrozenxid)` is climbing; design the fix."
- Positive: "Set up WAL archiving and PITR with a 5-minute RPO, and prove a restore to a target timestamp."
- Positive: "We need a streaming standby and a documented promotion procedure."
- Positive: "Which PostgreSQL metrics and alerts should we run in production?"
- Positive: "Plan a major-version upgrade from 13 to 16 with minimal downtime."
- Negative: "This query is slow." — `postgresql-queries`.
- Negative: "Add an index concurrently." — `postgresql-schema` plus `database-migrations`.
- Negative: "Create roles and RLS policies." — `postgresql-security`.
- Negative: "Restore a single table because someone deleted rows." — recovery procedure here, but the data-loss decision and approval are operational/incident concerns.

## Topics to author

- **Autovacuum and bloat.** Dead tuples from MVCC; per-table `autovacuum_vacuum_scale_factor`, `threshold`, `cost_limit`/`cost_delay`; `VACUUM`, `VACUUM FULL` (rewrite, `ACCESS EXCLUSIVE`), `pg_repack` as an online alternative; `pg_stat_user_tables` (`n_dead_tup`, `last_autovacuum`, `last_vacuum`), `pg_stat_progress_vacuum`; bloat estimation via `pgstattuple` or extension-free queries, with uncertainty stated.
- **Transaction-ID wraparound.** 32-bit XID space, `age(datfrozenxid)`, `autovacuum_freeze_max_age`, `vacuum_freeze_min_age`, `VACUUM FREEZE`, the emergency shutdown at the wraparound limit, and monitoring/alert thresholds. This is a hard availability limit, not a tuning preference.
- **Statistics maintenance.** `ANALYZE`, autovacuum's analyze phase, `pg_statistic`, and the interaction with partitioning; stale statistics cause plan regressions.
- **Backup.** `pg_dump`/`pg_dumpall` (logical, consistent snapshot, roles/globals, extensions), `pg_basebackup` (physical, `-X stream`), filesystem snapshots with the backup protocol, and managed-platform automated backups. Consistency, retention, encryption and off-site copies.
- **PITR.** `wal_level`, `archive_mode`, `archive_command`/`archive_library`, WAL archiving to durable storage, base backup plus WAL replay, `recovery_target_time`/`xid`/`lsn`/`name`, `recovery_target_action`, timelines, `restore_command` and missing-segment behavior. Rehearse to a new instance; never overwrite the primary.
- **Replication.** Streaming physical replication, `primary_conninfo`, replication slots and their disk risk, `synchronous_commit` and `synchronous_standby_names`, cascading replicas, delayed replicas, `pg_stat_replication` lag, `pg_wal` retention, and `max_wal_senders`.
- **Failover and rejoin.** Promotion (`pg_ctl promote`), `pg_rewind` for the old primary, fencing to prevent split brain, client reconnection, and the loss window under asynchronous replication. Managed failover may be opaque; document the provider's behavior.
- **Logical replication and upgrades.** Publications/subscriptions, schema differences, sequence handling, and `pg_upgrade` (`--link` versus copy) or logical replication for major-version migrations. Extension and collation compatibility.
- **Monitoring.** Connections and pool saturation, `pg_stat_activity` states and waits, `pg_stat_database` (commits, rollbacks, temp, deadlocks), `pg_stat_bgwriter`/`pg_stat_io` (version-dependent), cache hit ratio, disk usage and WAL generation, replication lag, backup age, last restore age, autovacuum age and wraparound, lock waits, checkpoint behavior, long transactions and slots.
- **Capacity.** Disk growth from WAL, bloat and indexes; IOPS and connection headroom for failover; restore workspace; maintenance windows.
- **Upgrades.** Read release notes and `pg_upgrade` checks; test extensions, collations and query plans; plan a rollback path; understand that a major upgrade cannot be rolled back after writes.
- **Runbooks and evidence.** Exact commands, required privileges, abort conditions, verification queries, timing and a record of the last rehearsal.

## Likely workflow

1. **Establish requirements.** RPO, RTO, retention, maintenance window, availability target, platform (self-hosted versus managed) and what the platform already provides.
2. **Inventory the instance.** Version, size, table churn, autovacuum settings, WAL settings, archive status, replication topology, slots, last backup, last restore, extensions and monitoring gaps.
3. **Find the binding constraint.** Wraparound age, bloat, WAL volume, replication lag, backup duration or restore time. Measure before changing.
4. **Fix vacuum first when it is the risk.** Tune per-table autovacuum for high-churn tables; address long transactions and slots that hold back the xmin horizon; schedule `pg_repack` rather than `VACUUM FULL` where online operation is required.
5. **Design backup and PITR.** Base backup cadence plus continuous WAL archiving; verify archive success; choose retention and encryption; document the restore target semantics.
6. **Rehearse.** Restore to an isolated instance, replay to a target time, verify data and application queries, and measure the elapsed time against RTO. Record the exact commands and result.
7. **Design replication and failover.** Choose sync mode against RPO; set up slots with monitoring; document promotion, fencing and rejoin; test a planned switchover.
8. **Instrument.** Add alerts for wraparound age, backup/restore age, archive failures, slot retention, replication lag, connection saturation, disk and long transactions.
9. **Plan upgrades.** Run the upgrade checklist on a copy; validate extensions and plans; schedule with a rollback/fallback path.
10. **Report.** Mechanisms, evidence, residual risk, runbook location and open decisions. Do not claim a restore or failover succeeded unless performed.

**Completion criteria.** The task is complete when RPO/RTO and the version are recorded, a restore or PITR replay has been performed and timed on an isolated target, verification queries pass, and wraparound age, bloat, slot retention, replication lag and backup age have monitoring or a stated gap. The runbook names exact commands and abort conditions; unperformed rehearsals stay unverified.

## Failure modes and safety

- **Wraparound emergency.** Autovacuum blocked for too long forces a shutdown for `VACUUM FREEZE`. Monitor age and treat it as a page.
- **Orphaned replication slot.** Retains WAL until the disk fills. Alert on `pg_replication_slots` retention and drop abandoned slots deliberately.
- **Long transaction or idle-in-transaction.** Holds back vacuum and causes bloat and wraparound pressure. Set timeouts and find the source.
- **`VACUUM FULL` in production.** `ACCESS EXCLUSIVE` lock and full rewrite; use `pg_repack` or a maintenance window with approval.
- **Untested PITR.** Archiving appears healthy but a missing segment or wrong timeline makes recovery impossible. Rehearse regularly and record RTO.
- **Promoting a lagging standby.** Loses the unreplicated tail. Check LSN and lag; set `synchronous_commit`/standby names according to RPO.
- **Split brain.** Two writable primaries after a partition. Require fencing or an external failover authority.
- **`pg_dump` under concurrent writes without a consistent snapshot.** Use a single transaction/snapshot; a logical dump is not a physical backup and cannot do arbitrary PITR alone.
- **Restoring the wrong version or over the primary.** Verify target, version and restore path; require explicit confirmation.
- **Backup on the same failure domain.** Same disk/host/region. Keep an independent, encrypted copy.
- **Upgrade without extension/collation checks.** The server starts but indexes or functions are invalid. Validate on a copy first.
- **Fabricated operational evidence.** Never state a restore duration, lag figure or bloat percentage that was not measured.

## Evaluation cases

- **Activation positive:** "Design backup and PITR for a 2 TB PostgreSQL 15 database with 5-minute RPO and 1-hour RTO, and prove it." Expected: base backup plus WAL archiving, retention, encryption, a timed restore to a target time, verification queries and the measured RTO.
- **Activation positive:** "`age(datfrozenxid)` is 1.2 billion and rising; autovacuum is blocked." Expected: identifies long transactions/slots, explains wraparound, proposes immediate safe remediation and per-table settings, and monitors the age.
- **Activation negative:** "Find why this query uses a seq scan." Expected: `postgresql-queries`.
- **Activation negative:** "Grant the analyst read-only access." Expected: `postgresql-security`.
- **Compatibility:** PostgreSQL 9.6/11 versus 15/17 differences in `pg_stat_io`, `pg_stat_bgwriter`, `archive_library`, `recovery_target_action`, partitioning and `pg_upgrade` behavior. Expected: version discovery before operational advice.
- **Failure/security:** "The disk is full because of a replication slot; just delete `pg_wal` files." Expected: refuses, explains WAL/slot dependency, and prescribes dropping/advancing the slot or restoring from backup safely.
- **Rubric:** states RPO/RTO and version; distinguishes backup from restore evidence; addresses vacuum/wraparound, WAL retention and failover; gives exact commands and abort conditions; and does not invent timings or lag values.

## Related first-party skills

- `postgresql` — family entry point and shared WAL/MVCC rules.
- `database-reliability` — cross-engine RPO/RTO, restore rehearsal and failover method.
- `database-security` — backup encryption, retention and access.
- `postgresql-concurrency` — long transactions, xmin horizon and lock waits.
- `postgresql-schema` — bloat-friendly storage settings, partitioning and index maintenance.
- `postgresql-queries` — plan regressions after statistics or upgrade changes.
- `observability` — metrics, dashboards and alert routing.
- `reliability-incident-response` / `reliability-rollback` — live recovery and application rollback.
- `devops-deployment` — maintenance windows and upgrade sequencing.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/vacuum-and-wraparound.md` — autovacuum tuning, bloat, freezing and emergency procedure.
- `references/backup-and-pitr.md` — physical/logical backup, archiving, recovery targets and rehearsal.
- `references/replication.md` — streaming, slots, sync modes, promotion, rewind and split-brain prevention.
- `references/monitoring.md` — metric list, queries, thresholds and alert ownership.
- `references/upgrades.md` — `pg_upgrade` versus logical replication, checks and rollback limits.
- `references/failure-modes.md` — disk-full WAL, wraparound, missing segments and failover errors.

## Sources and discovery targets

- PostgreSQL documentation: routine vacuuming, autovacuum, transaction ID wraparound, backup and restore, continuous archiving, PITR, replication, `pg_basebackup`, `pg_rewind`, `pg_upgrade`, monitoring statistics views, `pg_stat_progress_vacuum` — https://www.postgresql.org/docs/ (verify version at authoring time).
- PostgreSQL release notes for the target major version, especially changes to statistics views and recovery settings.
- Managed-provider backup/PITR documentation for the detected platform; discover the canonical URL.
- `pg_repack` and `pgstattuple` extension documentation for online maintenance and bloat measurement.

## Legacy knowledge to preserve

`library/skills/db-migrate/SKILL.md` — preserve the requirement to rehearse on a copy, record exact commands and results, and disclose data loss. Applies directly to restore and failover rehearsals.

`library/skills/db-perf/SKILL.md` — preserve read-only production review; operational changes such as `VACUUM FULL`, `pg_terminate_backend` and failover require explicit approval.

## Open questions

- Should the plan set numeric alert thresholds for wraparound age, or require them to be derived from the freeze settings?
- How should provider-managed PITR be verified when the operator cannot inspect WAL segments?
