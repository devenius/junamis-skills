# Kafka architecture: the model behind the symptoms

## When to load this reference

Load when you must explain which Kafka component owns a behavior, decide whether a problem is storage, replication, coordination or client-side, or brief someone before a design review. Do not load it for a task that is purely a broker configuration lookup.

## The log is the primitive

A Kafka **topic** is a named, append-only stream, split into **partitions**. Each partition is an ordered log with a monotonically increasing **offset** per record. Ordering is guaranteed within a partition only; there is no global order across a topic.

- A **record** has a key, a value, headers and a timestamp. The producer's partitioner chooses a partition: with a key, a hash of the key; without one, a sticky partition that changes as batches fill.
- Offsets are per partition and never reused. Deleting records advances the **log start offset**; consumers below it get `OffsetOutOfRange`.
- A **segment** is the unit of retention and compaction. Retention deletes whole segments, which is why `retention.ms` is approximate rather than an exact per-record expiry.

Consequences to state explicitly:

- Keying determines ordering and load distribution. A hot key means a hot partition, no matter how many consumers run.
- Adding partitions remaps keys under the default partitioner. Ordering guarantees survive per key only if the mapping is stable, so plan partition count up front.
- A compacted topic retains the latest value per key, not every event. It is a state snapshot, not an audit log, and tombstones need time to propagate.

## Replicas, leaders and ISR

Each partition has a **replication factor**: one **leader** serves reads and writes, followers fetch. The **in-sync replica set (ISR)** is the set of replicas caught up enough to be eligible for leadership.

- A produce with `acks=all` waits for the ISR. `min.insync.replicas` decides when the broker rejects the write because the ISR is too small.
- If a leader fails, a controller elects a new leader from the ISR. Electing outside the ISR is an **unclean leader election** and can lose data.
- **Under-replicated partitions** mean `|ISR| < replication factor`; **under-min-ISR** means the topic is close to rejecting writes.
- KRaft keeps a quorum of controllers for metadata. Brokers do not vote on metadata; the controller quorum does. A cluster can survive broker loss and a controller quorum cannot survive losing its majority.

Rack awareness affects where replicas land. Three replicas in one rack survive a disk failure, not a rack or power failure.

## Producers

A producer batches records per partition and sends them to the partition leader. Its guarantees combine:

- `acks` (0, 1, all) and `min.insync.replicas`;
- `enable.idempotence` and the producer ID/sequence, which prevents duplicates from internal retries within a session;
- `retries`, `delivery.timeout.ms` and `request.timeout.ms`, which bound retry duration;
- transactions with a `transactional.id`, which extend idempotence across multiple partitions and allow atomic offsets.

Idempotence does not deduplicate across application restarts; a transactional ID fences old instances, a plain producer ID does not.

## Consumers and groups

Consumers subscribe to topics and join a **consumer group** identified by `group.id`. The group coordinator assigns each partition to at most one consumer in the group.

- A **rebalance** redistributes partitions when members join, leave, or time out. Classic groups have an eager or cooperative protocol; the newer `consumer` protocol is incremental and server-driven (KIP-848, GA since 4.0).
- Each group commits offsets to the `__consumer_offsets` internal topic. `enable.auto.commit` commits on a timer, independent of processing; manual commits let the application choose the boundary.
- `auto.offset.reset` decides behavior when there is no committed offset or the offset is out of range: `earliest` or `latest` (plus `none`, which errors).

A consumer is at-least-once by default: process then commit risks duplicates on crash; commit then process risks loss.

## Coordination components

- **Controller quorum (KRaft):** elects leaders, stores cluster metadata in the metadata log, handles topic and config changes. Dynamic quorums (KIP-853) allow adding and removing controllers.
- **Group coordinator:** owns group membership, assignments and committed offsets. Since 4.0 it also computes assignments for `consumer`-protocol groups.
- **Transaction coordinator:** owns transactional IDs, the transaction log and markers. Consumers with `isolation.level=read_committed` filter aborted records.

## Connect and Streams

Kafka Connect moves data with source and sink connectors, backed by internal topics for configs, offsets and status. Kafka Streams is a library for stateful processing with its own group protocol and state stores. Both sit on the same log and group primitives; diagnose them with the same offset, ISR and rebalance vocabulary before blaming the framework.

## A tracing checklist

For one record, write down: producer client and version, `acks`, idempotence, key and partition, topic configs, ISR at produce time, consumer group and protocol, commit mode, handler side effects, and the offset at each step. Most "Kafka lost my message" reports resolve to one of: an unacknowledged produce, a commit before processing, retention deletion, or a consumer that filtered the record.
