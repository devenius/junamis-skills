# Replication and topology

## When to load this reference

Load when designing high availability, choosing Sentinel or Cluster, diagnosing replica lag, planning a failover, resharding slots, upgrading a node, or explaining why an acknowledged write disappeared after promotion.

## Replication basics

Redis replication is asynchronous. The primary streams commands to replicas, which acknowledge their offset. A write is acknowledged to the client before replicas confirm it.

- A replication ID plus offset identifies a dataset version. `PSYNC` uses them to partially resync if the backlog covers the gap.
- Otherwise the primary forks an RDB, buffers writes, sends the RDB, then streams the buffer. The replica blocks while loading.
- `repl-backlog-size` bounds partial resync; too small turns a brief disconnect into a full resync and load spike.
- `repl-diskless-sync` sends the RDB over the socket; tune `repl-diskless-sync-delay` to batch replicas.
- `replica-read-only yes` is the default. Writable replicas diverge and are not a supported consistency model.

```text
REPLICAOF 10.0.0.11 6379
REPLICAOF NO ONE
INFO replication
ROLE
```

`INFO replication` exposes `role`, `connected_slaves`, `master_link_status`, `master_last_io_seconds_ago`, `master_sync_in_progress`, `slave_repl_offset`, `master_repl_offset`, `repl_backlog_*` and per-replica lag.

## Loss window and synchronous options

| Mechanism | What it guarantees | What it does not |
|---|---|---|
| Async replication | Replicas catch up eventually | No bound on lost writes at promotion. |
| `WAIT numreplicas timeout` | Prior writes on this connection were acknowledged by N replicas | No fsync or consensus; a different replica can still be promoted. |
| `WAITAOF numlocal numreplicas timeout` (7.2+) | Prior writes were fsynced to local AOF and/or replica AOF | Still not strong consistency; failover can lose an acknowledged write. |
| `min-replicas-to-write N` + `min-replicas-max-lag S` | Primary refuses writes when fewer than N replicas are connected and lagging less than S | Reduces the split-brain window; can cause an outage when replicas are down. |

Use `WAIT`/`WAITAOF` only when the latency cost is measured and the residual window is stated. Neither turns Redis into a CP store.

## Sentinel

Sentinel is for non-cluster high availability. It monitors a named master, detects failure, elects a leader and reconfigures replicas and clients.

```text
sentinel monitor mymaster 10.0.0.11 6379 2
sentinel down-after-milliseconds mymaster 30000
sentinel failover-timeout mymaster 180000
sentinel parallel-syncs mymaster 1
sentinel auth-user mymaster app:sentinel
sentinel auth-pass mymaster <password>
```

- Deploy at least three Sentinels on independently failing hosts; two cannot form a majority after one host fails.
- Quorum detects failure; a majority authorizes the failover. `parallel-syncs 1` limits resync load. `replica-priority 0` means never promote.
- Clients must be Sentinel-aware and resolve `mymaster`, not a hard-coded IP. `SENTINEL CKQUORUM` is a useful probe.
- Sentinel has its own ACL requirements; see `redis-security`.

**Split brain.** If a partition isolates the old primary with clients, those clients can keep writing until the primary is reconfigured. `min-replicas-to-write 1` plus `min-replicas-max-lag 10` makes the isolated primary stop accepting writes after the lag bound. When the partition heals, the old primary becomes a replica and its divergent writes are discarded. There is no merge.

## Cluster

Cluster shards data across 16,384 slots and provides automatic failover when a majority of masters can agree.

```text
cluster-enabled yes
cluster-config-file nodes.conf
cluster-node-timeout 15000
cluster-require-full-coverage yes
cluster-allow-reads-when-down no
```

- Minimum three masters; six nodes (three masters, three replicas) is the common production shape.
- The cluster bus uses `port + 10000` by default; open it between nodes. NAT/port remapping needs announced addresses; Docker host networking is the documented path.
- `cluster-node-timeout` bounds failure detection and how long an isolated master accepts writes.
- `cluster-require-full-coverage yes` stops the cluster when slots are uncovered; `no` serves covered slots but risks partial views.
- `cluster-allow-reads-when-down no` prevents reads from a node that cannot reach a quorum. Replica migration keeps an orphaned master covered.

```text
CLUSTER INFO
CLUSTER NODES
CLUSTER SHARDS
CLUSTER FAILOVER
CLUSTER FAILOVER TAKEOVER
redis-cli --cluster check 10.0.0.11:6379
```

Manual `CLUSTER FAILOVER` on a replica waits for it to catch up before promotion and is safer than a crash failover. `TAKEOVER` bypasses consensus and is a last-resort, manual, potentially data-losing action. `--cluster check` reports slot coverage, open slots and replica health.

## Resharding

```bash
redis-cli --cluster reshard 10.0.0.11:6379
redis-cli --cluster rebalance 10.0.0.11:6379
redis-cli --cluster check 10.0.0.11:6379
```

- Move slots in bounded batches; watch latency and `MOVED`/`ASK` rates, and pause between batches.
- Clients must refresh the slot map on `MOVED` and send `ASKING` on `ASK`.
- Multi-key commands, transactions and scripts need one slot; resharding can transiently fail them even with correct hash tags.
- Big keys slow migration; split them first. Never reshard during an unrelated incident or without a redirect-capable client.

## Managed services

Managed Redis may expose a primary endpoint, a reader endpoint, cluster mode or a proxy, and may use a provider control plane instead of Sentinel. Verify the failover trigger, expected downtime, whether the endpoint follows the new primary, stale-read bounds, backup/restore, persistence, TLS and rollback limits. Do not apply self-hosted Sentinel commands unless the provider documents them.

## Upgrades

Read release notes and confirm command, module and client compatibility. Upgrade replicas one at a time. For Cluster, `CLUSTER FAILOVER` a master's slots to an upgraded replica, upgrade the old master as a replica, then fail back if desired. For Sentinel, upgrade replicas, promote one, upgrade the old primary and let Sentinel reconfigure. Verify `INFO server`, `COMMAND INFO`, `MODULE LIST`, `FUNCTION LIST`, persistence and client errors. Record the rollback limit: an older binary may not read a newer RDB/AOF. Canary one node or shard; never upgrade all masters at once.

## Failure patterns

| Failure | Symptom | Recovery |
|---|---|---|
| Replica lag | `master_last_io_seconds_ago` grows; reads stale | Check network, disk and slow commands; route read-your-writes to the primary. |
| Full resync loop | `master_sync_in_progress` repeats; primary CPU/disk spike | Increase backlog, fix timeouts, check disk and network. |
| Backlog too small | Brief disconnect causes full resync | Raise `repl-backlog-size`; measure write rate and disconnect duration. |
| Failover loses writes | Acknowledged key missing after promotion | State the async window; use `WAIT`/`WAITAOF` where justified; reconcile. |
| Split brain | Old and new primary both accepted writes | Bound writes with `min-replicas-to-write`; reconfigure the old primary; reconcile. |
| Sentinel cannot fail over | Quorum not reached or majority unavailable | Restore connectivity; check `CKQUORUM`; keep three independent hosts. |
| Cluster stops writes | Slots uncovered or quorum lost | Restore nodes; check `CLUSTER INFO`; decide on full coverage. |
| Resharding or upgrade errors | `MOVED`/`ASK`/`CROSSSLOT` or unknown commands | Use a cluster-aware client, bound retries, pause and roll back within limits. |

## Test checklist

| Test | Expected evidence |
|---|---|
| Kill the primary | Promotion completes; clients reconnect; lost writes measured. |
| Pause a replica / fill the backlog | Lag alert fires; full vs partial resync observed. |
| Sentinel quorum loss | No failover in the minority; `CKQUORUM` reports failure. |
| Cluster master loss / manual failover | Majority promotion, slot coverage and client `MOVED` handling verified. |
| Reshard or upgrade under load | Bounded retries, intact data and a documented rollback limit. |

## Sources

- Redis, *Redis replication* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/replication/
- Redis, *High availability with Redis Sentinel* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/
- Redis, *Scale with Redis Cluster* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/scaling/
- Redis, *Redis Cluster specification* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec
- Redis, *WAIT*, *WAITAOF*, *INFO*, *ROLE*, *CLUSTER FAILOVER* and *REPLICAOF* command reference (checked 2026-12-07): https://redis.io/docs/latest/commands/
- Redis releases, 8.12.1 latest stable on 2026-12-04 (checked 2026-12-07): https://github.com/redis/redis/releases

Version note: `WAITAOF` is 7.2+. Cluster/Sentinel behavior depends on the version and, for managed services, the provider control plane. Verify before promising a failover time or loss bound.
