# Broker models

Version anchor: Apache Kafka 4.4.0 and RabbitMQ 4.4.1 as of 2026-12-08; the SQS
Developer Guide is a living service document with no version number. Re-check the
installed broker before relying on a default.

## Three shapes, not three products

Products market themselves as "message brokers", but the shape they give a message
determines what guarantees and operations are possible.

### Queue (point-to-point)

A message is stored once, handed to one consumer, and removed after acknowledgment.
Competing consumers share the work. If a consumer fails before acking, the broker makes
the message visible again after a timeout or on connection loss.

- Strength: natural work distribution, per-message retry, simple dead-lettering.
- Cost: no replay after ack, order is not guaranteed across competing consumers, and
  redelivery after a timeout is the normal duplicate source.
- Typical: Amazon SQS, RabbitMQ queues, Redis lists with blocking pop, BullMQ.

### Log (partitioned, append-only)

Messages are appended to an ordered partition and kept for a retention period. Readers
track their own position (offset) and do not remove messages. Multiple independent
consumer groups can read the same data.

- Strength: replay, high throughput, order within a partition, several readers.
- Cost: parallelism is capped by partition count, retention is time or size based, and
  "lag" rather than "depth" is the health signal.
- Typical: Apache Kafka, Amazon Kinesis, Redpanda, Redis Streams (with limits).

### Stream (log plus processing)

A log plus operators for windows, joins, state and exactly-once processing inside the
stream processor. The stream library owns state and checkpointing.

- Strength: stateful transformations with replay.
- Cost: state stores, checkpoint tuning, and a much harder failure analysis when a
  processing assumption is wrong.
- Typical: Kafka Streams, Flink, Spark Structured Streaming.

A product can offer more than one shape. RabbitMQ has queues and streams; Redis has
lists and streams; Kafka is a log. Always name the *shape* you are using, not just the
product.

## Core vocabulary

| Term | Meaning | Why it matters |
|---|---|---|
| Producer | Publishes a message. | Its retry and confirm settings decide whether a publish can be lost or doubled. |
| Consumer | Receives and processes. | Its ack timing decides the loss/duplicate window. |
| Consumer group | Consumers sharing a subscription. | Group semantics decide whether each message goes to one member or all. |
| Partition / shard | Ordered sub-stream. | Caps parallelism and defines the ordering unit. |
| Offset | Position in a partition. | Committing it early loses messages; late duplicates them. |
| Ack / nack | Consumer's decision on a delivery. | The only signal the broker has about completion. |
| Visibility timeout | Lock duration before redelivery. | A handler slower than the timeout is processed twice concurrently. |
| Prefetch / QoS | Unacked deliveries allowed per consumer. | Too high floods memory and downstream; too low starves the consumer. |
| Dead letter | Destination for failed messages. | Without an owner and a replay procedure it becomes a data swamp. |
| Retention | How long messages are kept. | Expiry silently deletes unprocessed backlog. |

## Delivery semantics

- **At-most-once**: the broker or consumer may drop a message rather than redeliver.
  Acceptable for metrics or best-effort notifications, not for money.
- **At-least-once**: the broker keeps redelivering until acked. Duplicates are possible
  and expected. This is the default of most queue configurations.
- **Effectively-once**: at-least-once transport plus an idempotent consumer, so the
  *effect* happens once even though the *delivery* happens many times. This is the only
  end-to-end guarantee you can normally prove.
- **Exactly-once processing**: a narrower claim about a broker transaction or a FIFO
  queue's internal deduplication. It does not automatically extend to an external API,
  an email provider or a database outside the transaction.

Write the guarantee as a sentence with a scope and a failure window, for example: "At
least once, ordered per customer id, with an idempotent charge keyed by message id;
duplicates are possible after a consumer crash but produce one charge."

## Ordering

Order is a property of a path, not of a broker.

- Global order requires a single consumer or a single partition and usually destroys throughput. Almost no business rule needs it.
- Per-key order requires routing all messages for that key to the same partition or queue, and processing them serially. A retry that jumps the queue, or a rebalance, can still break it.
- FIFO queues and message groups offer order inside a group, at a throughput cost.
- Consumers with concurrency greater than one break order unless they serialize per key.
- If order matters, state the entity, the key, and what happens when two events for one entity arrive out of order. A handler that tolerates disorder is more robust than a pipeline that only hopes.

## Comparing families

| Question | Kafka family | RabbitMQ family | SQS / managed queue | Redis-backed jobs |
|---|---|---|---|---|
| Need replay of the same data by several readers | Yes, native | Streams, or per-queue copies | No after delete | Streams can, lists cannot |
| Need per-message retry and DLQ | Consumer-side plus retry topics | Native redelivery and DLX | Native visibility timeout and DLQ | Library features |
| Need high fan-out routing | Limited; use topics plus consumers | Exchanges excel | Fan-out via SNS or multiple queues | Limited |
| Need unlimited throughput with simple ops | Yes with partitions | Moderate | Yes, managed | Bounded by Redis |
| Need strict global order | No, per partition only | Per queue with one consumer | FIFO queues, limited throughput | Per queue with one worker |
| Need delayed retries | Retry topics with delays | Delayed exchange plugins or TTL plus DLX | Delay queues | Native delayed jobs |

Load `kafka`, `rabbitmq` or `bullmq` for the product-specific depth; this family only
provides the model and the selection criteria.

## Selecting a broker

1. Start from the consumer contract: one worker per message, several independent readers, ordered per key, or stateful processing.
2. List the non-negotiable operational facts: replay window, retention, throughput, ordering, delay, DLQ, managed or self-hosted.
3. Match the shape, then the product your team can operate. A simpler broker operated well beats a powerful one operated badly.
4. Check the client library in the actual language and version, not only the broker.
5. Record the decision with its rejected alternatives and the migration cost.

## Common mistakes

- Calling a log a queue and expecting messages to disappear after processing.
- Expecting a queue to replay history it has already deleted.
- Assuming "FIFO" means global order across all producers.
- Assuming one broker's exactly-once feature covers an external side effect.
- Choosing a product from a benchmark instead of from the required ordering, replay and delivery semantics.
