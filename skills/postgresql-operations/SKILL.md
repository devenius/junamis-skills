---
name: postgresql-operations
description: "Operate a PostgreSQL instance over time: autovacuum, bloat and transaction-ID wraparound, backup and point-in-time recovery, streaming replication and failover, monitoring and alerting, capacity, and major-version upgrades. Use when vacuum is falling behind, a restore or PITR must be designed and rehearsed, replication lag or failover behavior is in question, production metrics and alerts must be chosen, or a major upgrade needs a tested plan. Version- and provider-specific; discover both before advising."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: postgresql
  category: data-persistence
  kind: capability
---

# PostgreSQL operations

## Purpose and activation

Outcome: an instance whose vacuum keeps up, whose backup has been restored and timed, whose replication lag and failover behavior are known, and whose limits are alerted on. Operational claims are evidence, not configuration.

Activate when:

- `age(datfrozenxid)` is climbing, autovacuum is being blocked, or a table is visibly bloated.
- A backup and PITR design is needed, or an existing restore has never been timed.
- A streaming standby, synchronous commit or a promotion procedure must be designed or reviewed.
- Production metrics, dashboards and paging thresholds must be chosen.
- A major-version upgrade needs a tested path and a rollback limit.
- WAL, slots, disk growth or replication lag is threatening availability.
- A recovery drill, failover drill or runbook must be executed and recorded.

## When not to use

- **A specific query is slow, or a plan regressed.** Use `postgresql-queries`; statistics changes caused by vacuum are in scope here, plan reading is not.
- **An index, partition, constraint or table rewrite must be designed.** Use `postgresql-schema` with `database-migrations`.
- **Roles, grants, RLS, `pg_hba`, TLS or audit logging must be designed.** Use `postgresql-security`.
- **Isolation levels, deadlocks, lock waits or `SKIP LOCKED` queues are the question.** Use `postgresql-concurrency`; this skill owns the operational impact of long transactions on vacuum and slots.
- **Generic RPO/RTO, SLO, failover policy or disaster-recovery method is still undecided.** Use `reliability`; `database-reliability` covers cross-engine method.
- **The task is deploy sequencing or a maintenance window in a pipeline.** Use `database-migrations` and `devops-deployment`.
- **Production is failing now.** Use `reliability-incident-response` first; return here for the database-specific recovery.
- **The provider control plane is the subject.** Use the detected provider's documentation; this skill verifies behavior, it does not invent provider features.
- **Someone must approve data loss or a restore over the primary.** That is an owner decision; this skill prepares evidence and the safe procedure.

## Project discovery

Establish these before recommending a change. Record `unset` or `unknown` instead of assuming.

| Area | Evidence to collect |
|---|---|
| Version and platform | `SHOW server_version;`, `SHOW server_version_num;`, build, provider (self-hosted, Amazon RDS/Aurora, Cloud SQL, Azure, Supabase, Neon) and which controls the provider owns. As of 2026-12-07 majors 15–19 are supported and 14 is end-of-life; verify the project's policy. |
| Size and churn | Database and table sizes, top tables by dead tuples and write rate, partition count, index size, growth per month. |
| Vacuum and xmin | Autovacuum settings, worker count, longest transaction, oldest `xmin` holder, replication slots, prepared transactions. |
| WAL and archiving | `wal_level`, `archive_mode`, `archive_command` or `archive_library`, `pg_stat_archiver`, WAL generation, checkpoint settings, `pg_wal` size. |
| Backup and restore | Method, cadence, retention, encryption, off-site copy, provider PITR window, last successful restore and measured RTO. |
| Replication | Topology, sync mode, slots, lag, `max_wal_senders`, `max_slot_wal_keep_size`, delayed replica, failover authority. |
| Monitoring | Existing metrics, alert routes, runbooks, on-call owner, known blind spots. |
| Change constraints | Maintenance window, disk and IOPS headroom, extension and collation inventory, approval for destructive or locking operations. |
| Acceptance | RPO, RTO, maximum lag, maximum downtime, restore target semantics and who accepts residual risk. |

```sql
SELECT version();
SELECT datname, age(datfrozenxid) AS xid_age FROM pg_database ORDER BY xid_age DESC;
SELECT slot_name, active, wal_status,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS retained
FROM pg_replication_slots
ORDER BY pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn) DESC NULLS LAST;
```

## Workflow

1. **Fix the requirements.** Write RPO, RTO, retention, availability target, maintenance window and platform. An unset target blocks a compliance claim, not the inventory.
2. **Inventory the instance.** Complete the discovery table. Separate observed output from provider documentation and from assumption.
3. **Find the binding constraint.** Wraparound age, bloat, WAL volume, slot retention, replication lag, backup duration or restore time. Measure before tuning.
4. **Treat vacuum as the first availability risk when it is behind.** Remove long transactions and abandoned slots, tune the specific high-churn tables, and schedule online bloat repair rather than a blocking rewrite.
5. **Design backup and PITR.** Base backup cadence plus continuous WAL archiving; choose retention, encryption and off-site storage; define exactly what the recovery target means.
6. **Rehearse on an isolated target.** Restore, replay to a timestamp, run verification queries and application smoke tests, and measure elapsed time against RTO. Never overwrite the primary.
7. **Design replication and failover.** Choose sync mode against RPO, create slots with monitoring, and document promotion, fencing, client reconnection and rejoin.
8. **Instrument.** Alert on wraparound age, archive failure, backup age, restore age, slot retention, replication lag, connection saturation, disk and long transactions.
9. **Plan the upgrade.** Run `pg_upgrade --check`, then rehearse the upgrade or logical cutover on a copy; validate extensions, collations, plans and rollback limits.
10. **Report.** Record mechanisms, exact commands, measured evidence, residual risk and open decisions. Never state a restore, failover or lag value that was not observed.

### Choosing a recovery design

| Requirement | Default mechanism | Trade-off |
|---|---|---|
| RPO near zero, low latency | Synchronous streaming with `synchronous_standby_names` | Commit latency and reduced write availability if the standby fails. |
| RPO seconds to minutes | Asynchronous streaming plus continuous WAL archiving | The unreplicated tail is lost on promotion; archive lag bounds PITR. |
| RTO minutes | Warm standby with tested promotion and fencing | Failover authority and client reconnection must exist. |
| RTO hours | Base backup plus WAL restore into a new instance | Restore time must be measured, not estimated. |
| Logical portability or major upgrade | `pg_dump`/`pg_restore` or logical replication | No physical PITR from a logical dump; DDL always and sequences on pre-19 (or when not published) need separate handling. |
| Provider-managed backup | Provider automated backup and PITR | Verify retention, restore target and permissions; the WAL chain may be opaque. |

## Correctness, security, performance and operability

**Correctness.** A backup is a hypothesis until a restore produces usable data. Verify the full WAL chain, the timeline and the recovery target; a missing segment or wrong timeline makes PITR impossible even when archiving looked healthy. Logical dumps are consistent only within their snapshot and are not a substitute for physical PITR. Freezing protects the 32-bit transaction-ID space; wraparound is an availability limit, not a tuning preference. Re-run `ANALYZE` after bulk change or upgrade because stale statistics cause plan regressions.

**Security.** Backups, WAL archives and dumps contain the same data as the primary: encrypt them, restrict access and store an independent copy. Replication connections need their own role and TLS or certificate authentication; do not reuse an application or superuser credential. Restore into an isolated network and account. Destructive operations (`VACUUM FULL`, `pg_terminate_backend`, slot drop, promotion, restore) require explicit approval and a recorded blast radius.

**Performance.** Vacuum competes with production I/O; tune cost limits per table rather than disabling throttling globally. `VACUUM FULL` rewrites the table under `ACCESS EXCLUSIVE`; PostgreSQL 19 adds `REPACK`/`REPACK CONCURRENTLY`, and `pg_repack` remains an extension option. Online repair still needs free disk, a final swap lock and a maintenance window. Checkpoints, WAL generation and replication amplify write load. Capacity must cover failover, restore workspace and the remaining nodes after one failure, not only steady state.

**Operability.** Every alert needs an owner, a runbook and a threshold derived from the instance's settings and measured baseline. Record the last restore and failover dates, the measured RTO and the provider's opaque areas. Use `pg_stat_progress_vacuum`, `pg_stat_progress_basebackup` and `pg_stat_progress_cluster` to observe long operations instead of guessing. Version-dependent: `pg_stat_io` is PostgreSQL 16+, and checkpoint counters moved from `pg_stat_bgwriter` to `pg_stat_checkpointer` in 17; `archive_library` is 15+ and `max_slot_wal_keep_size` is 13+.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wraparound emergency | `age(datfrozenxid)` near two billion; autovacuum cannot freeze | Stop long transactions and drop abandoned slots, run emergency `VACUUM (FREEZE)` on the oldest relations, and accept downtime; follow the version's documented shutdown procedure. |
| Disk full from a slot | `pg_wal` grows without bound; `wal_status` is `extended` or `unreserved` | Do not delete `pg_wal`. Identify the consumer, restore or rebuild it, then drop or advance the slot deliberately; add space first if needed. |
| Archive failing | `pg_stat_archiver.failed_count` rises; old WAL accumulates | Fix the archive command or credentials and retry; confirm the missing segment is recoverable before relying on PITR. |
| Missing WAL segment | Recovery stops at a gap | Restore from a newer base backup or accept the data-loss window; never fabricate a segment. |
| Promoting a lagging standby | Unreplicated tail is lost | Check LSN and lag first; if RPO forbids it, do not promote. Use sync replication when the requirement demands it. |
| Split brain | Two nodes accept writes after a partition | Fence one node before any write; require an external failover authority and test it. |
| `VACUUM FULL` in production | Table unavailable under `ACCESS EXCLUSIVE` | Use `REPACK CONCURRENTLY` (19+) or `pg_repack` where prerequisites hold, or a maintenance window with approval and free disk. |
| `pg_upgrade --link` failure | Old cluster cannot be reused after the new cluster starts | Before startup, follow the `.old` recovery; after startup, restore from backup. Use `--copy` when rollback matters. |
| Restore over the primary | Destructive overwrite | Stop; verify target directory, port and instance identity; restore only to a new target. |
| Fabricated evidence | A timing or lag value has no measurement | Mark it `unverified` and record the command that would produce it. |

## Verification and completion criteria

```sql
SELECT datname, age(datfrozenxid) AS xid_age FROM pg_database ORDER BY 2 DESC;
SELECT relname, n_dead_tup, last_autovacuum FROM pg_stat_user_tables ORDER BY n_dead_tup DESC LIMIT 10;
SELECT archived_count, failed_count, last_archived_time, last_failed_time FROM pg_stat_archiver;
SELECT application_name, state, sync_state,
       pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS replay_bytes, replay_lag
FROM pg_stat_replication;
```

Complete when:

1. Version, platform, RPO, RTO, retention and maintenance window are recorded.
2. A restore or PITR replay has run on an isolated target, with the target time, commands, verification queries and measured duration.
3. Wraparound age, bloat, slot retention, replication lag, backup age and restore age have an alert or a stated gap with an owner.
4. The failover procedure names promotion, fencing, client reconnection, rejoin and the accepted loss window.
5. The upgrade path has a rehearsal result and a rollback limit, including the `--link` caveat.
6. Every unperformed drill is marked `unverified`, not described as working.

## Related first-party skills

- `postgresql` — family entry point and shared MVCC, WAL and connection rules.
- `postgresql-concurrency` — long transactions, `xmin` horizon, locks and wait events behind vacuum pressure.
- `postgresql-schema` — storage parameters, partitioning and index maintenance that change bloat and rewrite cost.
- `postgresql-queries` — plan regressions after statistics, configuration or upgrade changes.
- `dbgate` and the PostgreSQL-native pgAdmin client — administration interfaces only; see [Administration clients](references/sources.md) for the client-versus-capability boundary.
- `database` — technology-neutral persistence rules.
- `reliability` and `reliability-incident-response` — targets, failure policy and live recovery; `database-reliability` covers cross-engine method.
- `database-security` — backup encryption, retention and access classification.
- `database-migrations` and `devops-deployment` — maintenance windows, deploy ordering and change approval.
- `security` — access, compromise and evidence handling when a backup or replica is exposed.
- `observability` — dashboards, metrics pipelines and alert routing.

## External recommendations

None. PostgreSQL operations depend on the deployed major, the provider's control plane and measured workload, so no external skill is authoritative here. The catalog's optional `supabase-postgres` entry belongs to the family and applies only when Supabase is the selected platform; it is not an operations recommendation and is never bundled.

## Sources

- PostgreSQL 19 documentation, *Routine Vacuuming*, *Autovacuum* and *Transaction ID Wraparound*: https://www.postgresql.org/docs/19/routine-vacuuming.html (referenced 2026-12-07).
- PostgreSQL 19 documentation, *Backup and Restore*, *Continuous Archiving and Point-in-Time Recovery* and `pg_basebackup`: https://www.postgresql.org/docs/19/continuous-archiving.html (referenced 2026-12-07).
- PostgreSQL 19 documentation, *High Availability, Load Balancing, and Replication*, *Failover* and `pg_rewind`: https://www.postgresql.org/docs/19/warm-standby-failover.html (referenced 2026-12-07).
- PostgreSQL 19 documentation, *Monitoring Database Activity* and *The Statistics Collector*: https://www.postgresql.org/docs/19/monitoring-stats.html (referenced 2026-12-07).
- PostgreSQL 19 documentation, `pg_upgrade`: https://www.postgresql.org/docs/19/pgupgrade.html (referenced 2026-12-07).
- Amazon RDS for PostgreSQL point-in-time recovery: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_PIT.html (referenced 2026-12-07; only when RDS is detected).
- Google Cloud SQL for PostgreSQL backup and recovery: https://cloud.google.com/sql/docs/postgres/backup-recovery/backing-up (referenced 2026-12-07; only when Cloud SQL is detected).
- OWASP, *Database Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html (referenced 2026-12-07).
- CIS, *PostgreSQL Benchmark*: https://www.cisecurity.org/benchmark/postgresql (referenced 2026-12-07; confirm the benchmark version for the deployed major).

Provider features, statistic column names and recovery settings change between majors. Confirm the installed version's documentation before quoting a default or a limit.

## Reference map

| File | Load when |
|---|---|
| [Vacuum and wraparound](references/vacuum-and-wraparound.md) | Autovacuum is behind, bloat must be measured or repaired, or `age(datfrozenxid)` is a risk. |
| [Backup and PITR](references/backup-and-pitr.md) | Designing, running or rehearsing physical/logical backup and point-in-time recovery. |
| [Replication](references/replication.md) | Setting up streaming, slots or sync commit; planning promotion, rewind or split-brain prevention. |
| [Monitoring](references/monitoring.md) | Selecting metrics, writing alert queries or assigning alert ownership. |
| [Upgrades](references/upgrades.md) | Planning `pg_upgrade`, logical replication or a dump/restore major-version move. |
| [Failure modes](references/failure-modes.md) | Responding to a full disk, wraparound, missing WAL, slot loss, split brain or a failed upgrade. |
| [Sources and version notes](references/sources.md) | Confirming which PostgreSQL or provider source supports a claim, or checking version-specific names. |
