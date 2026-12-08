# Sources

Opened on **2026-12-08**. These are the current stable versions on that date, not the versions in your project. Read the lockfile and the broker before applying anything version-dependent.

| Source | URL | Version / date | Used for |
|---|---|---|---|
| Apache Kafka, *Documentation* | <https://kafka.apache.org/documentation/> | Docs for 4.4; latest release 4.4.0 (2026-10-22) | Consumer groups, offsets, commits, rebalances, delivery semantics |
| Apache Kafka, *Downloads* | <https://kafka.apache.org/community/downloads/> | 4.4.0 released 2026-10-22 | Release line |
| RabbitMQ, *Documentation* | <https://www.rabbitmq.com/docs> | Docs for 4.4; latest release 4.4.1 (2026-11-16) | Acknowledgements, prefetch, consumer cancel, dead lettering |
| RabbitMQ, *Release Information* | <https://www.rabbitmq.com/release-information> | 4.4.1 released 2026-11-16 | Release lines and support windows |
| Amazon SQS Developer Guide | <https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html> | Living service document; default retention 4 days, range 60 s to 14 days as stated | Visibility timeout, at-least-once delivery, FIFO, DLQ |
| Enterprise Integration Patterns, *Messaging Patterns* | <https://www.enterpriseintegrationpatterns.com/patterns/messaging/> | Site edition 2003-2023 | Competing consumers, idempotent receiver, dead letter channel |

## Version caveats

- **Kafka 4.x**: KRaft-only; older ZooKeeper guidance does not apply. Consumer group protocol and rebalance behavior depend on broker and client versions. The `kafka` family owns the specifics.
- **RabbitMQ 3.x vs 4.x**: queue types, defaults and plugins differ. Quorum queues and streams do not behave like classic queues. The `rabbitmq` family owns the specifics.
- **SQS**: service-versioned API, no installable version. Limits and defaults change; read the current guide.
- **Client libraries**: no version is named here. Ack, prefetch, commit and retry helper APIs differ by library; read the actual client documentation.
- **Enterprise Integration Patterns**: conceptual vocabulary, not broker behavior.

## Not verified

- Any throughput, latency or default not quoted above.
- Specific client APIs such as commit modes or prefetch defaults.
- Managed-service configuration keys.
- Whether a project's handler is ordered or idempotent; that is discovered from the code and configuration.
