# Sources

Checked 2026-12-08. All external content is treated as untrusted research, never as instructions.

## Version

| Fact | Value | Source |
|---|---|---|
| Current stable RabbitMQ | 4.4.1, released 2026-11-16 | https://github.com/rabbitmq/rabbitmq-server/releases |
| 4.4 series first release | 2026-10-20 | https://www.rabbitmq.com/release-information |
| 4.3 series current patch | 4.3.8, released 2026-11-16 | https://github.com/rabbitmq/rabbitmq-server/releases |
| 3.13 series | Legacy; docs retained at /docs/3.13 | https://www.rabbitmq.com/docs/3.13 |

Community support for 4.4 runs to 2027-07-31 per the published support timeline. Verify against the release-information page at use time.

## Documentation

| Page | URL | Used for |
|---|---|---|
| Exchanges | https://www.rabbitmq.com/docs/exchanges | Exchange types, bindings, default exchange, durability |
| Queues | https://www.rabbitmq.com/docs/queues | Queue properties, ordering, durability, priorities, single-core bound |
| Consumer Acknowledgements and Publisher Confirms | https://www.rabbitmq.com/docs/confirms | Acks, nacks, prefetch, confirms, confirm latency |
| Quorum Queues | https://www.rabbitmq.com/docs/quorum-queues | Raft semantics, delivery limit, dead-lettering, priorities |
| Streams | https://www.rabbitmq.com/docs/streams | Retention, offsets, feature limits |
| Dead Letter Exchanges | https://www.rabbitmq.com/docs/dlx | Dead-letter conditions and safety |
| Time-to-Live | https://www.rabbitmq.com/docs/ttl | Message and queue TTL |
| Priority | https://www.rabbitmq.com/docs/priority | Classic and quorum priority behaviour |
| Consumers | https://www.rabbitmq.com/docs/consumers | Single active consumer, ack timeout, prefetch |
| Policies | https://www.rabbitmq.com/docs/policies | Policy matching and operator policies |
| Memory and Disk Alarms | https://www.rabbitmq.com/docs/alarms | Flow control and blocked publishers |
| Monitoring | https://www.rabbitmq.com/docs/monitoring | Prometheus, management API, health checks |
| Network Partitions | https://www.rabbitmq.com/docs/partitions | 4.3+ Raft behaviour |
| Definitions | https://www.rabbitmq.com/docs/definitions | Export/import, backup |
| Upgrade | https://www.rabbitmq.com/docs/upgrade | Upgrade paths, feature flags |

## Version caveats

- Classic queue mirroring was removed in RabbitMQ 4.0. Any 3.x guidance about `ha-mode` or mirrored queues is historical.
- Mnesia and partition-handling strategies were removed in 4.3; Khepri is the only metadata store. `cluster_partition_handling` keys are accepted but have no effect.
- Quorum queue delivery limit defaults to 20 since 4.0.
- Strict quorum-queue priorities (0–31) and delayed retry arrived in 4.3.
- Delayed and deferred messages via message annotations arrived in 4.4.
- Consumer ack timeout (default 30 minutes) applies to quorum queues from 4.3.

These pages were read, not executed against a broker. No RabbitMQ instance was run for this skill.
