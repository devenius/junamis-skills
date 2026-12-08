# Sources

All pages were opened on **2026-12-08**. Versions are the current stable releases on
that date, not a promise about what is installed in your project. Discover the actual
broker and client versions before applying any version-dependent advice.

| Source | URL | Version / date | Used for |
|---|---|---|---|
| Apache Kafka, *Downloads* | <https://kafka.apache.org/community/downloads/> | 4.4.0, released 2026-10-22 (4.3.2 and 4.2.2 also supported) | Kafka release line and log/partition model |
| Apache Kafka, *Documentation* | <https://kafka.apache.org/documentation/> | Docs for 4.4 | Topics, partitions, consumer groups, offsets, delivery semantics |
| RabbitMQ, *Release Information* | <https://www.rabbitmq.com/release-information> | 4.4.1, released 2026-11-16; 4.3.8 and 4.2.9 also listed | RabbitMQ release lines and support windows |
| RabbitMQ, *Documentation* | <https://www.rabbitmq.com/docs> | Docs for 4.4 | Queues, acknowledgements, publisher confirms, dead lettering, streams |
| Amazon SQS Developer Guide, *What is Amazon SQS?* | <https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html> | Living service document, no version number; default retention 4 days, configurable 60 s to 14 days (as stated on the page) | Visibility timeout, at-least-once delivery, FIFO, DLQ, retention |
| Enterprise Integration Patterns, *Messaging Patterns* | <https://www.enterpriseintegrationpatterns.com/patterns/messaging/> | Site edition 2003-2023, opened 2026-12-08 | Idempotent receiver, dead letter channel, guaranteed delivery, competing consumers |

## Version caveats

- **Kafka**: 4.x is KRaft-only; ZooKeeper-era instructions do not apply to 4.x. Details
  such as the rebalance protocol (`group.protocol`) and tiered storage are owned by the
  `kafka` family; confirm against the installed broker and client, not this file.
- **RabbitMQ**: 3.x and 4.x differ in queue types, defaults and plugin behavior. Quorum
  queues and streams have different semantics from classic queues; the `rabbitmq`
  family owns those details. Support windows above come from the official page and
  change every release.
- **SQS**: the API is versioned by the service, not by a number you install. Limits,
  defaults and FIFO throughput change over time; read the current developer guide.
- **Client libraries**: this skill names no client version. Ack modes, prefetch,
  commit behavior and retry helpers are library-specific; read the lockfile and the
  library's own documentation.
- **Enterprise Integration Patterns**: conceptual, not normative for any broker. Use it
  for vocabulary, then verify behavior in the broker's documentation.

## What this skill did not verify

- Any benchmark, throughput number or default not quoted above.
- Managed-service configuration keys or provider-specific limits.
- The behavior of a specific Kafka, RabbitMQ, SQS or BullMQ client release.
- Whether a given project's queue is ordered, encrypted or replicated; that is
  project discovery, not a source claim.

## Related source registers

Broker-specific registers live in the `kafka` and `rabbitmq` skills; transaction and
outbox database details in `database-transactions`; telemetry in `observability`.
