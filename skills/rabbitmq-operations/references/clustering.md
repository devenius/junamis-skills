# Clustering and quorum

Load this when adding or removing nodes, sizing quorum queues or diagnosing a partition.

## Cluster basics

- Nodes are identified as `rabbit@hostname` and authenticate with the Erlang cookie, which must match and stay secret.
- A cluster shares vhosts, users, exchanges, queues and bindings metadata; queue data is replicated per queue type.
- Metadata is stored in Khepri (Raft) from 4.3; Mnesia was removed.
- Inter-node and CLI traffic uses port 25672 by default; clustering needs a stable hostname and open ports.
- `rabbitmqctl cluster_status` shows nodes and reachable peers.

## Quorum queues

- Each quorum queue has a group of members (default 3), each on a different node.
- A majority (N/2 + 1) must be online to serve writes.
- A 3-member queue tolerates one node down; a 5-member queue tolerates two.
- Use an odd group size. Declaring a 3-member queue needs at least 2 nodes online.
- Membership is managed explicitly: `rabbitmq-queues add_member`, `delete_member`, `grow`, `shrink`.
- Continuous membership reconciliation can grow membership to a target size automatically.
- Replace a node by adding the new node, growing queues onto it, then decommissioning the old one.
- Leaders should be balanced: `rabbitmq-queues rebalance quorum` or `all`.

## Before stopping a node

```
rabbitmq-diagnostics check_if_node_is_quorum_critical
rabbitmq-upgrade await_online_quorum_plus_one
```

The first exits non-zero if stopping the node would leave a queue or stream without quorum. The second blocks until enough nodes are online.

## Partitions (4.3+)

- Raft detects peer unavailability with an adaptive failure detector.
- Leader loss triggers an election on the majority side; writes pause for seconds.
- Consumers may see redeliveries because unacked messages are requeued.
- Publisher confirms may be delayed or nacked; publishers can republish.
- A reconnecting replica catches up from the leader and is temporarily unavailable.
- `cluster_partition_handling` keys from earlier versions are accepted but have no effect.
- Stream consumers can keep reading replicated data from reachable replicas.

## Rules

- Never `forget_cluster_node` a node that still holds data you need.
- Never force a node to rejoin with stale data over a newer cluster.
- Do not run quorum membership changes while quorum is lost.
- Prefer an odd number of nodes and spread members across availability zones when possible.
