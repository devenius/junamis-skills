# Replication and sharding

Load this reference when planning a ClickHouse cluster, configuring Keeper, writing through a Distributed table, or recovering a replica.

## Two independent mechanisms

- **Replication** copies a table's data parts within a shard. It is per table, using `ReplicatedMergeTree` and ClickHouse Keeper (or ZooKeeper).
- **Sharding** splits rows across shards. It is a deployment and query-routing concern, usually exposed through a `Distributed` table.

Do not conflate them. A shard can have one or many replicas; a replica belongs to exactly one shard. `system.clusters` shows the configured topology.

## Replication

Facts from the ClickHouse replication documentation:

- Only MergeTree-family engines have replicated variants.
- Replication is asynchronous and multi-master: inserts and alters may go to any available replica and are copied to the others.
- Data is written to the local table first; other replicas fetch compressed parts.
- `CREATE`, `DROP`, `ATTACH`, `DETACH` and `RENAME` run on one server and are not automatically replicated.
- Keeper stores replica metadata. If Keeper is unavailable, replicated tables become read-only.
- Each insert block is atomic. By default an insert waits for confirmation from only one replica; `insert_quorum` can require more, at a latency cost.
- Inserted blocks are deduplicated under configured conditions, which makes retries safer, but not a guarantee of exactly-once application semantics.
- Replication does not make reads strongly consistent. A read from another replica may miss a recent insert; use same-node routing, `SYSTEM SYNC REPLICA`, `insert_quorum` or sequential consistency only with measured cost.

```sql
CREATE TABLE events ON CLUSTER cluster
(
  time DateTime,
  tenant UInt32,
  value Float64
)
ENGINE = ReplicatedMergeTree('/clickhouse/tables/{shard}/events', '{replica}')
PARTITION BY toYYYYMM(time)
ORDER BY (tenant, time);
```

Use macros for `{shard}` and `{replica}` so the path is unique per shard and replica. Never reuse a Keeper path for a different table.

## Keeper

- Run an odd-sized Keeper ensemble (three or five) on separate failure domains.
- Restrict network access and configure authentication.
- Monitor latency, session timeouts, snapshot/log disk and the replica queue.
- Losing Keeper metadata is a control-plane incident. Back up Keeper data.

## Sharding

A `Distributed(cluster, database, table[, sharding_key])` table stores no data; it fans reads out and routes inserts.

- Choose a sharding key that spreads load and keeps rows used together on the same shard (for example tenant or user).
- `internal_replication = true` with replicated underlying tables avoids double writes and drift.
- Reads fan out to all shards and are partial-aggregated remotely, then merged.
- Adding a shard does not rebalance old data. New writes go to the new shard; old data stays unless moved.
- Global `IN`/`JOIN` broadcast data across shards; local joins are much cheaper when data is co-located.

## Recovery

- **Replica out of sync:** let it fetch parts from peers; check `system.replicas` for read-only, queue and delay. Do not delete Keeper nodes casually.
- **Keeper unavailable:** replicated tables go read-only. Restore Keeper first; do not force writes.
- **Metadata lost:** restore Keeper from backup or re-create the table and attach data parts following the documented procedure. ClickHouse does not automatically delete large amounts of data during mismatch recovery; it moves suspicious parts to `detached`.
- **Complete node loss:** reinstall, configure macros, create the table, and let it replicate from peers. Network saturation during re-seeding is expected.
- **Bad `ALTER`/`DROP`:** replication propagates it. An independent backup is the only recovery. A replica is not a backup.

## Cluster checklist

- `system.clusters` matches the intended topology.
- Every replicated table has a unique Keeper path.
- `internal_replication` is correct for the write path.
- Keeper is authenticated, monitored and backed up.
- Inserts use a batch size and quorum policy that match the durability requirement.
- Reads tolerate replication lag or route consistently.
- Disk headroom covers merge and replication catch-up.
- Backups are independent and restores have been tested.
