# Quorum semantics and partitions

Load this when reasoning about replication, quorum loss or a network split.

## Quorum queue guarantees

- Raft replicates every write to a majority of members.
- Publisher confirms are issued only after a quorum accepted the message.
- A 3-member queue tolerates one member down; 5 tolerates two.
- Writes need a majority online; below it the queue is unavailable for writes.
- Unacknowledged deliveries are requeued when a leader fails, so consumers may see duplicates.
- Always durable; messages go to disk regardless of delivery mode.

## Leader election

- All state changes go through the leader, which replicates to followers.
- On leader loss, a majority side elects a new leader, usually within seconds.
- During the election, writes are rejected or held; pending confirms may be nacked.
- Reads for streams can continue from reachable replicas; quorum queue deliveries pause.

## Network partitions (4.3+)

- Adaptive failure detection replaces the old partition strategies.
- The minority side cannot make progress on Raft features (metadata, quorum queues, stream coordinators).
- The majority side continues after electing a leader.
- Reconnecting replicas catch up from the leader; the delta is transferred, and during catch-up they are temporarily unavailable.
- Unacked consumer operations are buffered and replayed against the new leader.
- Stream consumers can read already-replicated data from reachable replicas.

In 4.2 and earlier, `cluster_partition_handling` strategies existed; they are deprecated and ineffective in 4.3+.

## Suspend/resume

Suspending a VM can create a partition without a node failing. Short suspensions are handled by the adaptive failure detector. Longer ones follow normal partition recovery.

## Data safety limits

- Losing a majority of replicas can make a queue permanently unavailable without operator intervention.
- Never `forget_cluster_node` a node that may still hold the only copy of data.
- Restore failed nodes before attempting destructive recovery.
- A confirmed message is safe across a minority loss, not across a majority loss.

## Diagnosing

```
rabbitmq-diagnostics cluster_status
rabbitmq-queues quorum_status <queue>
rabbitmq-streams stream_status <stream>
rabbitmq-diagnostics check_if_node_is_quorum_critical
```

Look for unreachable peers, leader changes, follower lag and logged partition events.
