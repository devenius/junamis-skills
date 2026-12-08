# Replication and failover

## When to load this reference

Load when choosing synchronous versus asynchronous replication, diagnosing lag, planning promotion or fencing, reconnecting clients, or rejoining a former primary.

## Semantics first

| Mode | Acknowledged write survives | Cost |
|---|---|---|
| Asynchronous | Primary only; a failover can lose the unreplicated tail | Lowest commit latency, possible loss |
| Synchronous, one standby | Primary plus that standby | Higher latency; write availability depends on the standby |
| Quorum / majority | A majority of data-bearing members | Latency and topology sensitivity; no single point of acknowledgment |
| Semi-synchronous | At least one replica received or applied the log | Bounded loss, not zero; depends on timeout behavior |

State what "acknowledged" means to the caller. If the application treats a committed response as durable, the replication mode must match that promise, or the RPO must disclose the gap.

## Replication lag

Lag is a first-class metric, measured in bytes and in time, and alerted with a threshold tied to the RPO.

```sql
-- PostgreSQL: replay position and time lag
SELECT application_name, state, sync_state,
       pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS replay_bytes,
       replay_lag
FROM pg_stat_replication;
```

- A replica that is "up" can be far behind. Check the position, not the process.
- Long queries on a replica can delay replay and grow lag.
- Read-your-writes is not guaranteed on an asynchronous replica; route the read to the primary or track a position token.
- A replica used for analytics must not starve replication or hold back log retention.

## Promotion

1. Confirm the failure is real and the primary cannot be fenced back.
2. Check the candidate's log position relative to the last known primary position. Record the gap.
3. Confirm the RPO still allows the promotion. If not, stop and escalate.
4. Fence the old primary before any write is accepted anywhere. Power, network or storage fencing is stronger than an application flag.
5. Promote through the supported mechanism (managed failover, orchestrator, or the engine's promotion).
6. Repoint clients through the discovery/connection layer, not by editing many hosts.
7. Verify writes, reads and replication to the new topology.
8. Rebuild or rewind the former primary before it rejoins; never let it accept writes.

Split brain is prevented by fencing and quorum, not by good intentions. Test the fencing path.

## Rejoin and rebuild

- PostgreSQL: `pg_rewind` can resynchronize a diverged former primary when prerequisites hold; otherwise rebuild from a base backup.
- MySQL: re-provision from a clone or backup, or re-point with GTID auto-positioning; verify executed GTID sets.
- MongoDB: allow the former primary to rejoin and roll back unacknowledged writes; inspect the rollback files and decide whether to reconcile.
- SQLite has no built-in network replication; use application-level sync, a replicated filesystem, or literal file copies with the consistency rules in `backup-and-restore.md`.

Rebuilding consumes primary I/O. Cap concurrent rebuilds and schedule them outside peak load.

## Failover drill

| Step | Evidence |
|---|---|
| Preconditions | Topology, versions, sync mode, lag before the drill |
| Trigger | What failure is simulated, and who authorizes it |
| Fencing | Old primary cannot accept writes |
| Promotion | New primary role, time taken |
| Client switch | Application reconnects, error rate returns to baseline |
| Data check | Recent writes present; no duplicate or missing rows |
| Rejoin | Former primary rejoins without divergence |
| Cleanup | Monitoring, backups and alerts point at the new topology |
| Record | Date, duration, loss observed, deviations, follow-up actions |

Run it on a copy or a staging topology unless the owner authorizes production. A drill that only tests the command and not client reconnection has not tested failover.

## Failure modes

| Failure | Cause | Response |
|---|---|---|
| Lost tail on promotion | Asynchronous replication with lag | Accept and disclose, or use synchronous/quorum for the RPO |
| Split brain | No fencing, partition heals with two primaries | Fence immediately, choose the authoritative node, rebuild the other, reconcile data |
| Replica never catches up | Network, long query, insufficient resources | Fix the cause; rebuild if the log gap is unrecoverable |
| Disk full from retained logs | Slot, archive or replica retention | Add space, fix the consumer, advance or drop deliberately |
| Cascading failure on rebuild | Several replicas rebuilt at once | Serialize rebuilds and cap I/O |
| Stale reads | Read routing to a lagging replica | Track position, route critical reads to primary |
| Failover breaks clients | Hard-coded hosts, stale DNS, no retry | Use discovery, bounded retries with idempotency, test reconnection |

## Sources

- PostgreSQL 19, *High Availability, Load Balancing, and Replication*: https://www.postgresql.org/docs/19/high-availability.html (accessed 2026-12-08).
- PostgreSQL 19, *Failover* and `pg_rewind`: https://www.postgresql.org/docs/19/warm-standby-failover.html (accessed 2026-12-08).
- MySQL 8.4 Reference Manual, *Replication*: https://dev.mysql.com/doc/refman/8.4/en/replication.html (accessed 2026-12-08).
- MongoDB documentation, *Replica Set Elections* and *Rollbacks*: https://www.mongodb.com/docs/manual/core/replica-set-elections/ (accessed 2026-12-08).
- MongoDB documentation, *Write Concern*: https://www.mongodb.com/docs/manual/reference/write-concern/ (accessed 2026-12-08).
- Google SRE Workbook, *Managing Incidents* and *Postmortem Culture*: https://sre.google/workbook/table-of-contents/ (accessed 2026-12-08).
