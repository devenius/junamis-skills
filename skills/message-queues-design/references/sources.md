# Sources

Opened **2026-12-08**. Current stable versions on that date, not your installed versions. Confirm the broker and client before relying on a version-dependent feature.

| Source | URL | Version / date | Used for |
|---|---|---|---|
| Apache Kafka, *Documentation* | <https://kafka.apache.org/documentation/> | Docs for 4.4; latest release 4.4.0 (2026-10-22) | Partitions, keys, consumer groups, transactions, exactly-once scope |
| Apache Kafka, *Downloads* | <https://kafka.apache.org/community/downloads/> | 4.4.0 released 2026-10-22 | Release line |
| RabbitMQ, *Documentation* | <https://www.rabbitmq.com/docs> | Docs for 4.4; latest 4.4.1 (2026-11-16) | Routing, publisher confirms, dead lettering, streams |
| RabbitMQ, *Release Information* | <https://www.rabbitmq.com/release-information> | 4.4.1 released 2026-11-16 | Release lines and support windows |
| Amazon SQS Developer Guide | <https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html> | Living service document | FIFO message groups, visibility timeout, DLQ, at-least-once |
| Enterprise Integration Patterns, *Messaging Patterns* | <https://www.enterpriseintegrationpatterns.com/patterns/messaging/> | Site edition 2003-2023 | Event message, command message, idempotent receiver, process manager, dead letter channel |

## Version caveats

- **Kafka**: 4.x is KRaft-only. Transactions and exactly-once semantics are scoped to the Kafka cluster and the configured producers/consumers; confirm the client's support. `kafka-design` owns partition and transaction detail.
- **RabbitMQ**: 3.x and 4.x differ; streams and quorum queues differ from classic queues. `rabbitmq-design` owns the detail.
- **SQS**: no installable version. FIFO deduplication has a bounded window and is queue-scoped; read the current guide.
- **Schema registries and serializers**: not named or versioned here. Read the project's registry configuration and serializer documentation.
- **Enterprise Integration Patterns**: conceptual vocabulary, not a broker contract.

## Not verified

- Any throughput, latency or default not quoted above.
- Registry compatibility defaults or client retry behavior.
- Managed-service configuration keys.
- The compatibility policy of a specific project.
