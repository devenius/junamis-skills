# Replication

## When to load this reference

Load when setting up or auditing binary-log replication, reading replica lag, planning promotion or failover, resolving GTID gaps or errant transactions, or choosing between asynchronous and semi-synchronous replication.

## Inventory

```sql
SELECT @@log_bin, @@binlog_format, @@binlog_row_image, @@server_id;
SELECT @@gtid_mode, @@enforce_gtid_consistency;
SHOW BINARY LOGS;
SHOW REPLICA STATUS\G        -- SHOW SLAVE STATUS on older servers
SELECT * FROM performance_schema.replication_connection_status;
SELECT * FROM performance_schema.replication_applier_status_by_worker;
```

Read `Replica_IO_Running`, `Replica_SQL_Running`, `Seconds_Behind_Source` (older name `Seconds_Behind_Master`), `Relay_Source_Log_File`, `Exec_Source_Log_Pos`, `Retrieved_Gtid_Set`, `Executed_Gtid_Set`, `Last_SQL_Error` and `Auto_Position`. A single "lag = 0" is not proof of consistency.

## Binary log settings

- `log_bin=ON` is required for replication and PITR.
- `binlog_format=ROW` records actual row changes, avoiding nondeterministic statement replay. `STATEMENT` is smaller but unsafe for many functions; `MIXED` switches per statement. Verify the value.
- `binlog_row_image` (`FULL`, `MINIMAL`, `NOBLOB`) affects row event size and what a replica can apply. `FULL` is the safe default.
- `sync_binlog=1` flushes the binlog to disk per commit; with `innodb_flush_log_at_trx_commit=1` this bounds crash loss. Both trade throughput for durability.
- Binlog retention: `binlog_expire_logs_seconds` (8.0.30+) or the older `expire_logs_days`. Set retention against the PITR window and watch disk growth.

## GTID

```sql
SET GLOBAL enforce_gtid_consistency = ON;
SET GLOBAL gtid_mode = OFF_PERMISSIVE;  -- staged transitions
SET GLOBAL gtid_mode = ON_PERMISSIVE;
SET GLOBAL gtid_mode = ON;
```

- GTIDs identify every transaction, so a replica can be repositioned without file/offset arithmetic.
- `gtid_executed` is the set applied on a node. Compare `gtid_executed` across nodes to find missing transactions.
- Errant transactions: a write that happened on a node outside the replication stream. They cause a replica to be ahead or divergent and break clean failover. Detect by comparing executed sets and binlog contents; resolve deliberately (inject, skip, or rebuild), never by blind `RESET`.
- `gtid_purged` must be consistent across a restore and its replicas.

## Command names by version

| Task | Newer | Older |
|---|---|---|
| Point a replica at a source | `CHANGE REPLICATION SOURCE TO` (8.0.23+) | `CHANGE MASTER TO` |
| Start/stop | `START REPLICA` / `STOP REPLICA` (8.0.22+) | `START SLAVE` / `STOP SLAVE` |
| Show status | `SHOW REPLICA STATUS` | `SHOW SLAVE STATUS` |
| Reset | `RESET REPLICA ALL` | `RESET SLAVE ALL` |

MariaDB has its own command set and GTID implementation. Read the target's syntax instead of pasting MySQL commands.

## Asynchronous versus semi-synchronous

- Async: the source commits without waiting; a crash can lose the unreplicated tail.
- Semi-sync: the source waits for at least one replica to acknowledge receipt (not apply). It narrows the loss window but can stall writes when replicas are slow; the timeout behavior decides whether it degrades to async. Confirm `rpl_semi_sync_source_enabled` (8.0.26+ naming; older `rpl_semi_sync_master_enabled`) and the timeout on the target.
- Group replication is a different, quorum-based mechanism; do not conflate it with semi-sync.

## Read/write splitting

- Replicas can serve stale data. The application must decide which reads tolerate lag.
- Read-your-writes: route a user's reads to the primary for a window after their write, or use a sticky token.
- Measure lag; do not assume it is small.
- A replica used for analytics competes with replication apply and can lag under a heavy query.

## Promotion and failover

Runbook shape:

1. Confirm the primary is unreachable (not merely slow), with quorum or fencing to avoid split brain.
2. Choose the most advanced replica: compare `Executed_Gtid_Set` and relay-log state.
3. Stop writes on the old primary or fence it.
4. Promote: `STOP REPLICA; RESET REPLICA ALL;` and set `read_only=OFF` / `super_read_only=OFF` deliberately.
5. Repoint the writable endpoint; reconnect applications; drain old pools.
6. Handle the old primary: rebuild from a backup, or rejoin as a replica after reconciling errant transactions.
7. Record how many transactions were lost (the RPO delta) rather than saying "no data loss".

`super_read_only` prevents even privileged writes; use `read_only` plus `super_read_only` on replicas.

## Split brain

Two writable primaries produce divergent data that cannot be merged automatically. Prevent it with a single writable endpoint, fencing (STONITH or provider failover), and an orchestrator with quorum. If it happens, stop both, choose a source of truth, and rebuild the other.

## Monitoring

Alert on: replica IO/SQL thread stopped, lag above the RPO, GTID gaps, relay-log disk growth, `Slave_open_temp_tables` (older name) nonzero at shutdown, binlog disk usage, and connection errors. Include the error text in the alert.

## Diagnosis order for lag

1. Is the SQL thread applying? Check `Last_SQL_Error`.
2. Is a long query or DDL blocking apply?
3. Is the replica I/O bound or CPU bound?
4. Is a large transaction being applied?
5. Is the source producing writes faster than the replica can apply (single-threaded apply limits)?
6. Is a filter or trigger skipping work?

Fix the cause; do not simply increase timeouts.
