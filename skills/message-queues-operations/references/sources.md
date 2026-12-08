# Sources

Opened **2026-12-08**. Current release lines on that date; your installed versions may differ. Broker metric names, retention defaults and upgrade steps must be read from the installed documentation.

| Source | URL | Version / date | Used for |
|---|---|---|---|
| Apache Kafka, *Documentation* | <https://kafka.apache.org/documentation/> | Docs for 4.4; latest release 4.4.0 (2026-10-22) | Consumer lag, retention, partitions, operations, upgrade notes |
| Apache Kafka, *Downloads* | <https://kafka.apache.org/community/downloads/> | 4.4.0 released 2026-10-22 | Release line |
| RabbitMQ, *Documentation* | <https://www.rabbitmq.com/docs> | Docs for 4.4; latest 4.4.1 (2026-11-16) | Queues, streams, consumer cancel, dead lettering, cluster operations |
| RabbitMQ, *Release Information* | <https://www.rabbitmq.com/release-information> | 4.4.1 released 2026-11-16; community support to 2027-07-31 for 4.4 | Release lines and support windows |
| Amazon SQS Developer Guide | <https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html> | Living service document; default retention 4 days, range 60 s to 14 days as stated | Visibility timeout, retention, DLQ |
| Enterprise Integration Patterns, *Messaging Patterns* | <https://www.enterpriseintegrationpatterns.com/patterns/messaging/> | Site edition 2003-2023 | Message store, wire tap, channel purger, guaranteed delivery |

## Version caveats

- **Kafka**: 4.x is KRaft-only. Lag metric names and tooling differ by version; `kafka-operations` owns the commands. Confirm upgrade notes for each release.
- **RabbitMQ**: 3.x and 4.x differ in queue types and defaults; support windows change with each release. `rabbitmq-operations` owns the cluster procedures.
- **SQS**: service-versioned; no installable version. Limits and defaults change.
- **Monitoring stack**: metric names depend on the exporter and broker version; this skill names signal concepts, not exact keys.
- **Enterprise Integration Patterns**: conceptual.

## Not verified

- Any throughput, disk or retention default not quoted above.
- Exact metric names, alert syntax or broker admin commands.
- Managed-service limits.
- The specifics of a given project's upgrade path; read its release notes.
