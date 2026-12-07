# Failure modes and recovery

## When to load this reference

Load during a PostgreSQL operational incident: disk exhaustion, wraparound pressure, archiving failure, replication or slot trouble, a failed promotion or upgrade, or a restore that stopped early. Stabilize first, then fix the cause. Preserve evidence before destructive cleanup.

## Triage rules

- Stop writes or the failing component before changing files or configuration. A rushed deletion turns a recoverable incident into data loss.
- Identify the exact instance, role (`primary` or `standby`), version and platform. A command copied from a different topology can be destructive.
- Prefer adding capacity or fencing a node over deleting WAL, dropping a slot, or forcing a timeline.
- Record the time, command, output and decision. If a step is not verified, report it as `unverified`.

## Common failures

| Symptom | Immediate safe action | Do not do | Root fix |
|---|---|---|---|
| Disk full; `pg_wal` large | Add disk first. Check archive status, slots and replicas; confirm the consumer, then drop or advance the slot with approval. | `rm` files from `pg_wal`; delete the archive; disable archiving to "see if it helps". | Bound slots with `max_slot_wal_keep_size`, monitor retention, fix archive or replica, size disk for WAL spikes. |
| `age(datfrozenxid)` near 2 billion | Stop long transactions and idle-in-transaction sessions; check slots and prepared transactions; run `VACUUM (FREEZE)` oldest first. | Raise `autovacuum_freeze_max_age` to buy time; restart and hope autovacuum catches up. | Per-table autovacuum, timeouts, slot hygiene, worker and cost tuning. |
| `pg_stat_archiver.failed_count` rising | Read `last_failed_wal` and the server log; test the archive command manually as the `postgres` user; check destination space and credentials. | Delete `.ready` files to stop retries; switch to `archive_mode=off`. | Fix command, permissions, network or destination; alert on archive age. |
| Recovery stops at a missing segment | Note the requested segment and the last applied LSN; restore from an older or newer base backup. | Create a fake segment; skip the gap; change timeline blindly. | Verify archive completeness and retention; rehearse PITR. |
| Replica cannot catch up; `wal_status = lost` | Confirm the slot is lost, stop the replica, recreate the slot and take a fresh base backup. | Reuse the old slot or assume the replica can continue. | Monitor retained bytes; size `max_slot_wal_keep_size`; alert before loss. |
| Replication lag grows | Check network, standby I/O, long queries on the standby, `pg_stat_wal_receiver`, and whether `hot_standby_feedback` is holding the primary back. | Drop the slot to "reset" replication while the replica is still needed. | Add bandwidth or I/O, tune queries, size WAL and workers, use a slot deliberately. |
| Two nodes accept writes | Fence one node immediately: stop it, isolate its network, or use the platform authority. Preserve its data for analysis. | Let both run while comparing; fail back casually. | External failover authority, quorum, STONITH, tested fencing. |
| Promotion does not accept writes | Check `pg_is_in_recovery()`, the promotion log and `recovery_target_action`; with `pause`, call `pg_wal_replay_resume()`. Confirm `standby.signal` is gone. | Delete `pg_wal` or force a timeline change. | Practice promotion; use `promote` for automated runbooks, `pause` only with an operator present. |
| PITR stops earlier than the target | Read the stop reason and requested timeline; verify the target time and `recovery_target_inclusive`; check for a missing segment. | Move the target repeatedly without recording what changed. | Correct the target or restore the right base/WAL; keep timelines straight. |
| `pg_upgrade` fails | Save the full output; run `--check`; install matching extensions; restore the old cluster if it was not `--link`. | Hand-edit catalog files or copy binaries between majors. | Rehearse on a copy, verify extensions and collations, choose `--copy` when rollback matters. |
| Vacuum never finishes | Inspect `pg_stat_progress_vacuum`, long transactions, `maintenance_work_mem` and cost settings; run on the specific table with a higher cost limit. | Run `VACUUM FULL` on a busy primary without approval. | Per-table settings, more workers, remove horizon blockers, online repack. |
| Backup exists only on the primary host | Copy to independent storage and verify the copy; treat the current backup as at risk. | Assume a snapshot on the same volume survives host loss. | Off-site, encrypted, immutable copy; restore drill. |

## Disk-full detail

```bash
df -h "$PGDATA"
du -sh "$PGDATA/pg_wal"
```

```sql
SELECT slot_name, active, wal_status,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS retained
FROM pg_replication_slots
ORDER BY pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn) DESC NULLS LAST;

SELECT archived_count, failed_count, last_failed_wal, last_failed_time
FROM pg_stat_archiver;

SELECT pid, usename, state, now() - xact_start AS xact_age
FROM pg_stat_activity
WHERE xact_start IS NOT NULL
ORDER BY xact_start;
```

Order of operations:

1. Add disk or expand the volume if the platform allows it. This is the only action that cannot make recovery worse.
2. If a slot is responsible and its consumer is gone, confirm with the consumer owner and drop it: `SELECT pg_drop_replication_slot('slot_name');`. If the consumer must continue, rebuild it from a base backup instead of retaining unlimited WAL.
3. If archiving is failing, fix the destination or command. Do not remove `.ready` files; the archiver must retry them.
4. Let PostgreSQL recycle WAL after the slot and archive backlog are resolved. Only after confirming that no base backup, replica or archive needs a segment should old archived WAL be pruned with `pg_archivecleanup` on the archive, never in `pg_wal` by hand.

## Wraparound detail

```sql
SELECT datname, age(datfrozenxid) AS xid_age FROM pg_database ORDER BY 2 DESC;
SELECT relname, age(relfrozenxid) AS xid_age FROM pg_class
WHERE relkind IN ('r', 'm', 't') ORDER BY 2 DESC LIMIT 20;
SELECT gid, prepared, owner, database FROM pg_prepared_xacts;
```

Terminate only with approval:

```sql
SELECT pg_cancel_backend(pid);      -- gentler
SELECT pg_terminate_backend(pid);   -- ends the session; transaction rolls back
```

Run `VACUUM (FREEZE, VERBOSE) table_name;` on the oldest relations during the lowest traffic available. If the server has already reached the shutdown point, follow the documented single-user procedure from [vacuum-and-wraparound](vacuum-and-wraparound.md); do not experiment on the only copy.

## Split-brain detail

1. Identify all writable nodes: `SELECT pg_is_in_recovery();` on each.
2. Choose the node with the most recent confirmed data and the authority to be primary.
3. Fence the other node at the infrastructure layer before any further writes.
4. Preserve the diverged node's data directory and logs.
5. Rebuild the loser with `pg_basebackup`, or rejoin with `pg_rewind` only if it never accepted divergent writes.

A database cannot resolve split brain by itself. If no external authority exists, the safest action is to stop writes until one is established.

## Reporting

For each incident record: instance and role, version, start time, symptom, commands run, observed output, data-loss window, current state, and the next check. State clearly what was not verified. Do not claim a restore, promotion or replication catch-up succeeded without the command output that proves it.

## Sources

- PostgreSQL 19, *Recovery Configuration* and *Continuous Archiving*: https://www.postgresql.org/docs/19/continuous-archiving.html (referenced 2026-12-07).
- PostgreSQL 19, *Transaction ID Wraparound*: https://www.postgresql.org/docs/19/routine-vacuuming.html (referenced 2026-12-07).
- PostgreSQL 19, *Replication slots*: https://www.postgresql.org/docs/19/view-pg-replication-slots.html (referenced 2026-12-07).
- PostgreSQL 19, `pg_rewind` and *Failover*: https://www.postgresql.org/docs/19/warm-standby-failover.html (referenced 2026-12-07).
- PostgreSQL 19, `pg_upgrade`: https://www.postgresql.org/docs/19/pgupgrade.html (referenced 2026-12-07).
- OWASP, *Database Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html (referenced 2026-12-07).
