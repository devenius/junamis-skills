# Producers and consumers: guarantees, commits and groups

## When to load this reference

Load when setting producer durability, idempotence or transactions, or when choosing consumer commit mode, group protocol, concurrency or rebalance behavior. For topic layout, load [topic design](topic-design.md).

## Producer durability

A produce is durable only when the chain holds:

1. `acks=all` (the leader waits for the ISR);
2. `min.insync.replicas` is at least 2 on the topic (writes are rejected when the ISR is too small);
3. replication factor is at least 3 for broker-failure tolerance;
4. the producer handles `NotEnoughReplicas*` as a retryable failure, not a success.

`acks=1` can lose acknowledged records when the leader fails before followers fetch. `acks=0` gives no acknowledgment at all and is only for telemetry that can be lost.

`delivery.timeout.ms` bounds the total retry window; it should be greater than `request.timeout.ms` plus `linger.ms`. A send that exceeds it fails even if retries remain.

## Idempotence and ordering

`enable.idempotence=true` assigns a producer ID and per-partition sequence numbers, so broker-side deduplication removes duplicates caused by internal retries. It preserves order per partition under retries. It does not:

- deduplicate across producer restarts (a new producer ID),
- deduplicate between two applications,
- make an external side effect exactly-once.

If idempotence is disabled and retries are enabled with more than one in-flight request, a retried batch can be reordered after a later successful one. Prefer idempotence over hand-tuning `max.in.flight.requests.per.connection`.

## Transactions

Use a transactional producer when you need atomic writes across partitions or consume-process-produce with offsets:

```java
producer.initTransactions();
producer.beginTransaction();
producer.send(record);
producer.sendOffsetsToTransaction(offsets, groupMetadata);
producer.commitTransaction();
```

- `transactional.id` is stable per application instance and fences older instances.
- Consumers must set `isolation.level=read_committed` to exclude aborted records; `read_uncommitted` sees them.
- Transactions add latency and coordinator load. Use them for a real atomicity requirement, not as a default.
- External effects (payment, email, HTTP) are outside the transaction. Use an idempotency key or an outbox.

## Consumer commit strategy

| Mode | Behavior | Risk |
|---|---|---|
| `enable.auto.commit=true` | Commits the position returned by `poll` on an interval | Records may be committed before processing; loss on crash |
| Manual commit after processing | At-least-once | Duplicates on crash or rebalance |
| Manual commit before processing | At-most-once | Loss on crash |
| Transactional offsets | Exactly-once inside Kafka | External effects still need idempotence |

Commit the offset only after the side effect is durable, or make the side effect idempotent. Keep commit batches aligned with processing batches; a huge batch means a huge duplicate window.

`auto.offset.reset` decides the start when no offset exists or it is out of range: `earliest`, `latest` or `none`. For business consumers, `earliest` is usually safer for a new group and dangerous for a mistyped group ID; `none` fails loudly. Always confirm which value is effective.

## Consumer groups

- One `group.id` per application. Two applications sharing a group split partitions and silently steal records from each other.
- Group size beyond partition count leaves consumers idle.
- Static membership (`group.instance.id`) reduces rebalances during rolling restarts, but behavior differs by protocol.
- The `consumer` protocol (KIP-848, GA in 4.0, default `classic` in 4.4) moves assignment to the broker and makes rebalances incremental. It requires client support and a broker `group.version` that enables it. With it, client `heartbeat.interval.ms`, `session.timeout.ms` and `partition.assignment.strategy` are not supported.
- A slow handler that exceeds `max.poll.interval.ms` is removed from the group and triggers a rebalance. Bound batch size or processing time, or move work to another thread with a bounded queue and careful commit semantics.

## Rebalance listener

Use `ConsumerRebalanceListener` to:

- commit offsets for partitions being revoked, after finishing their in-flight work;
- clear per-partition state on assignment loss;
- pause or flush before revocation.

Do not block indefinitely in the listener; it delays the group and can cause another rebalance.

## Concurrency

A `KafkaConsumer` is not thread-safe. One thread per consumer instance, or a careful single-threaded poll loop with a bounded worker pool. If workers commit offsets, the commit must reflect completed work, not assigned work.

## Minimal acceptance checks

- Stop one broker during a produce/consume test: no acknowledged record is lost with `acks=all` and min ISR 2.
- Kill a consumer mid-batch: duplicates are either absent (transactional) or handled idempotently.
- Rebalance a group: no committed offset moves backwards, and no partition is processed by two members at once.
- Restart a producer: the dedupe story is stated (transactional ID, application key, or accepted duplicates).
