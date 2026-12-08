# Operations overview

Load this when working on clusters, alarms, monitoring, upgrades or capacity. Deeper procedures live in `rabbitmq-operations`.

## Cluster health

- `rabbitmq-diagnostics -q ping` and `status` for liveness.
- `rabbitmq-diagnostics -q alarms` for active resource alarms.
- `rabbitmq-diagnostics check_running` and `check_local_alarms` for a readiness-style check.
- `rabbitmq-diagnostics cluster_status` for reachable peers.
- `rabbitmq-diagnostics check_if_node_is_quorum_critical` before taking a node down.
- `rabbitmq-queues quorum_status <queue>` and `rabbitmq-streams stream_status <stream>` for replica state.

## Resource alarms

- A memory or disk watermark being crossed blocks publishing connections on all nodes.
- Consumers are not blocked.
- Publishing connections are suspended (TCP backpressure), so publishes time out or fail.
- Applications must use confirms and handle failures.
- Configure watermarks from real host memory and disk, not from a copied default.
- Do not disable alarms to clear a stall; reduce memory, move data, or add capacity.

## Monitoring

- Prometheus plugin (`rabbitmq_prometheus`), endpoint `:15692/metrics`. Recommended for production.
- Management plugin, `:15672`, HTTP API with basic auth. Convenient for development, higher overhead, short retention.
- Scrape every 30 seconds in production (15–30 seconds is the designed range); 5 seconds minimum in development.
- Watch node metrics (`mem_used`, `mem_alarm`, `disk_free_alarm`, `fd_used`), queue metrics (`messages_ready`, `messages_unacknowledged`, rates) and cluster-wide totals.
- Also watch host metrics: CPU, memory, page cache, disk I/O and free space, file descriptors, TCP states, network latency.
- Application metrics: connection/channel churn, publish and delivery rate, ack/nack rate, processing latency.

## Upgrades

- Rolling upgrade is recommended; blue-green is safest when extra footprint is acceptable.
- Enable all stable feature flags before a rolling upgrade.
- Check Erlang compatibility and release notes for the target version.
- 3.13, 4.0 and 4.1 must reach 4.2 before rolling to 4.3 or 4.4.
- Ensure no alarms and no replica sync in progress; back up the data directory.
- Downgrades are not officially supported.
- Rebalance leaders after the upgrade (`rabbitmq-queues rebalance all`).
- Maintenance mode (`rabbitmq-upgrade drain` / `revive`) evacuates a node before shutdown.

## Capacity

- A queue replica is single-core bound; scale out with more queues or streams.
- Size for peak publish and deliver rates and for backlog growth if consumers fail.
- Quorum queues replicate every message; streams keep data on disk and lean on page cache.
- Leave headroom below memory and disk watermarks.
- Plan quorum tolerance: a 3-replica queue tolerates one node down.
