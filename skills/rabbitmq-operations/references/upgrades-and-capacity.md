# Upgrades and capacity

Load this when planning an upgrade, sizing a deployment or replacing nodes.

## Upgrade strategies

| Strategy | Safety | Cost |
|---|---|---|
| Rolling (in-place) | Recommended default | Minimal extra footprint; brief per-node disruption |
| Blue-green | Safest; rollback possible | Temporary double footprint and metadata sync |
| Grow-then-shrink | Risky for whole clusters | Extra replicas and data transfer |

Grow-then-shrink is reasonable for replacing one node, not for upgrading every node.

## Pre-flight

1. Record current and target versions and Erlang requirements.
2. Confirm the upgrade path. 3.13, 4.0 and 4.1 must reach 4.2 before 4.3/4.4.
3. Enable all stable feature flags.
4. Confirm no alarms and no replica sync in progress.
5. Back up the data directory and export definitions.
6. Check `rabbitmq-diagnostics check_if_node_is_quorum_critical`.
7. Schedule a low-traffic window; running with one node down needs headroom.

## Rolling upgrade

For each node:
1. `rabbitmq-upgrade drain` (optional maintenance mode).
2. Stop the node.
3. Upgrade RabbitMQ and Erlang if required.
4. Start the node.
5. Wait for health and replica sync before the next node.

Afterward, `rabbitmq-queues rebalance all` and clear the management UI browser cache.

## Maintenance mode

- `rabbitmq-upgrade drain` closes client connections, suspends listeners and transfers quorum leaders.
- Applications reconnect to other nodes.
- `rabbitmq-upgrade revive` rolls back; a restart exits the mode automatically.
- Intended for a short window (minutes), not permanent operation.

## Downgrades

Not officially supported and not reliably tested, even between patch releases. Use blue-green if rollback matters.

## Capacity planning

- A queue replica uses roughly one CPU core on its hot path; scale with more queues or streams.
- Quorum queues replicate every message to disk; account for write amplification.
- Streams lean on the page cache; ensure the host has memory and fast disks.
- Size memory and disk with headroom below watermarks.
- Model peak publish rate, peak consumer rate and backlog growth if consumers fail.
- Tolerate at least one node loss for a 3-member quorum.
- Measure, do not guess: record publish/deliver rates, message size, backlog, and resource use, then state assumptions.

## Node replacement

1. Add the new node to the cluster.
2. Grow quorum and stream members onto it.
3. Wait for sync.
4. Decommission the old node (`rabbitmqctl forget_cluster_node` after members are removed).
5. Rebalance.
