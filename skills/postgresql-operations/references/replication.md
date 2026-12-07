# Streaming replication, slots and failover

## When to load this reference

Load when designing a standby, choosing synchronous commit, creating or cleaning up replication slots, measuring lag, planning a switchover or promotion, rejoining an old primary with `pg_rewind`, or preventing split brain. Logical replication for upgrades is covered in [upgrades](upgrades.md).

## Topology and RPO

| Topology | RPO | Use when | Main cost |
|---|---|---|---|
| Async streaming standby | Last unreplicated tail may be lost | Read scaling, warm standby, RTO minutes | Promotion can lose recent commits. |
| Sync streaming, `remote_write` | Survives primary crash after standby OS write | Low latency, modest durability gain | Commit waits; standby failure can block writes. |
| Sync streaming, `on` (flush) | Survives primary crash after standby durable write | RPO near zero | Higher commit latency; availability depends on standby. |
| Sync streaming, `remote_apply` | Queries on standby see the commit | Read-your-writes on standby | Highest latency. |
| Sync quorum, `ANY n (...)` | Survives loss of some standbys | Multi-standby durability without one hard dependency | Quorum sizing and failure behavior are harder to reason about. |
| Delayed standby | Deliberate lag for human error | Accidental delete recovery | Not a failover target; consumes WAL. |

More replicas do not improve RPO unless synchronous; archive PITR and streaming differ.

PostgreSQL 19 adds `WAIT FOR LSN`, which lets a session block until a standby has replayed a target LSN. Use it for read-your-writes on an asynchronous standby instead of making every commit synchronous; gate it on the server major and verify the exact syntax in the 19 documentation.

## Primary configuration

```conf
wal_level = replica                 # logical if logical replication is used
max_wal_senders = 10
max_replication_slots = 10
wal_keep_size = '1GB'               # PostgreSQL 13+; not a substitute for slots
max_slot_wal_keep_size = '20GB'     # PostgreSQL 13+; bounds slot retention
```

`wal_keep_size` protects only a connected replica that falls behind; a disconnected replica needs a slot or a fresh base backup. `max_slot_wal_keep_size = -1` (the default) means unlimited slot retention and is a disk-full risk.

```sql
CREATE ROLE replicator WITH REPLICATION LOGIN PASSWORD '<secret>';
-- Prefer certificate or IAM auth where the platform supports it.
```

```conf
# pg_hba.conf, most specific first
hostssl replication replicator 10.0.0.0/8 scram-sha-256
```

## Standby configuration

```bash
pg_basebackup -h primary.internal -U replicator -D /var/lib/pgsql/standby \
  -Fp -X stream -R -S replica1 -P
```

`-R` writes `standby.signal` and a `primary_conninfo`. On PostgreSQL 12+ the standby configuration lives in `postgresql.conf`; older majors use `recovery.conf`.

```conf
primary_conninfo = 'host=primary.internal port=5432 user=replicator sslmode=verify-full sslrootcert=/etc/pg/ca.crt application_name=replica1'
primary_slot_name = 'replica1'
hot_standby = on
recovery_target_timeline = 'latest'
```

A physical standby must run the same major. A cascading standby points `primary_conninfo` at another standby; the upstream needs a slot. `hot_standby_feedback = on` reduces standby query conflicts but holds back primary vacuum; monitor bloat.

## Slots

```sql
SELECT pg_create_physical_replication_slot('replica1');

SELECT slot_name, slot_type, active, active_pid, restart_lsn,
       confirmed_flush_lsn, wal_status, safe_wal_size,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS retained
FROM pg_replication_slots
ORDER BY pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn) DESC NULLS LAST;
```

- A slot guarantees WAL retention for its consumer. That is the point, and the risk.
- `wal_status` values are `reserved`, `extended`, `unreserved` and `lost` (PostgreSQL 13+). `lost` means the slot can no longer serve its consumer; the replica needs a new base backup.
- Drop an abandoned slot deliberately: `SELECT pg_drop_replication_slot('replica1');`. Confirm the consumer is gone or being rebuilt; dropping a slot for a live replica breaks it.
- `pg_replication_slot_advance('slot', lsn)` moves a slot forward. It discards WAL the consumer has not confirmed; use it only when the data-loss decision is explicit.
- Never delete files from `pg_wal` or the old `pg_xlog` directory to reclaim space. That destroys crash recovery, PITR and any replica that still needs the segments.

## Synchronous commit

```conf
synchronous_standby_names = 'FIRST 1 (replica1, replica2)'
# or: 'ANY 2 (replica1, replica2, replica3)'
synchronous_commit = on
```

`application_name` in `primary_conninfo` must match a name in `synchronous_standby_names`. If no listed standby is connected, commits wait indefinitely; this is the availability trade-off of synchronous replication, not a bug to work around by silently switching to async. `ANY` quorum tolerates more failures but changes the durability arithmetic; document which failures still preserve RPO.

## Measuring lag

On the primary:

```sql
SELECT application_name, state, sync_state,
       sent_lsn, write_lsn, flush_lsn, replay_lsn,
       pg_wal_lsn_diff(sent_lsn, replay_lsn) AS replay_behind_bytes,
       write_lag, flush_lag, replay_lag
FROM pg_stat_replication;
```

On the standby:

```sql
SELECT pg_is_in_recovery(),
       pg_last_wal_receive_lsn(),
       pg_last_wal_replay_lsn(),
       pg_last_xact_replay_timestamp(),
       now() - pg_last_xact_replay_timestamp() AS replay_delay;
```

Byte lag is the reliable capacity signal. Time lag is useful for user impact but can look large on an idle cluster because no new transaction has arrived. Alert on bytes and on `replay_lag` together, and state which one pages.

## Planned switchover

1. Stop application writes or put the service in read-only mode; confirm the old primary is no longer accepting writes.
2. Wait until the chosen standby's `replay_lsn` reaches the primary's current flushed WAL position (`pg_current_wal_flush_lsn()` on the primary); record the gap. On PostgreSQL 19+, `WAIT FOR LSN` can block until the standby has replayed a target LSN. A planned switchover should not lose data.
3. Promote the standby: `pg_ctl promote -D /var/lib/pgsql/standby` or `SELECT pg_promote(true, 60);` (PostgreSQL 12+).
4. Fence the old primary before any possibility of it accepting writes: stop the instance, remove its network path, or use the platform's fencing mechanism.
5. Repoint clients through the VIP, DNS name, pooler or connection string. For libpq, `target_session_attrs=read-write` can avoid sending writes to a standby.
6. Rebuild or rejoin the old primary. Use `pg_rewind` only when the prerequisites hold; otherwise take a fresh base backup.
7. Confirm the new primary's timeline, replication slots and archiving, and record the measured switchover time.

## Rejoin with pg_rewind

```bash
pg_ctl stop -D /var/lib/pgsql/old-primary
pg_rewind -D /var/lib/pgsql/old-primary \
  --source-server='host=new-primary.internal port=5432 user=rewind'
touch /var/lib/pgsql/old-primary/standby.signal
# set primary_conninfo/primary_slot_name for the new primary
pg_ctl start -D /var/lib/pgsql/old-primary
```

`pg_rewind` requires either `wal_log_hints = on` or data checksums, and a cleanly shut-down target unless you deliberately use the unsafe override. It copies changed blocks; it cannot repair logical corruption or divergent application writes. If the old primary accepted writes after the split, treat the data as divergent and rebuild it.

## Split brain and fencing

Two writable primaries are worse than a short outage. Prevent them with an external authority: a failover manager with a distributed consensus store, cloud instance fencing, network isolation or STONITH.

If split brain is suspected:

1. Identify every node where `SELECT pg_is_in_recovery();` returns false and that is reachable by clients.
2. Stop writes on all but the chosen primary immediately.
3. Preserve the diverged node's data before rebuilding it.
4. Rebuild the loser from the chosen primary and verify timeline and LSN.

Managed failover (RDS Multi-AZ, Aurora, Cloud SQL HA, Azure zone-redundant) may hide promotion details. Document the endpoint behavior, expected failover time, replica lag at failover and the primary-verification check.

## Sources

- PostgreSQL 19, *High Availability, Load Balancing, and Replication*: https://www.postgresql.org/docs/19/high-availability.html (referenced 2026-12-07).
- PostgreSQL 19, *Log-Shipping Standby Servers*: https://www.postgresql.org/docs/19/warm-standby.html (referenced 2026-12-07).
- PostgreSQL 19, *Failover* and *Switchover*: https://www.postgresql.org/docs/19/warm-standby-failover.html (referenced 2026-12-07).
- PostgreSQL 19, `pg_rewind`: https://www.postgresql.org/docs/19/app-pgrewind.html (referenced 2026-12-07).
- PostgreSQL 19, *Replication slots* and `pg_replication_slots`: https://www.postgresql.org/docs/19/view-pg-replication-slots.html (referenced 2026-12-07).
- Amazon RDS for PostgreSQL high availability: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html (referenced 2026-12-07; platform-conditional).
- Google Cloud SQL for PostgreSQL high availability: https://cloud.google.com/sql/docs/postgres/high-availability (referenced 2026-12-07; platform-conditional).
- OWASP, *Database Security Cheat Sheet* (replication roles and transport): https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html (referenced 2026-12-07).
