# Kafka reliability source register

## When to load this reference

Load when a delivery, transaction, consumer-group or DR claim depends on an exact release, KIP, default or feature availability, or when recording what was checked.

## Register

| Source | Version or date | Claim it supports | Accessed |
|---|---|---|---|
| Apache Kafka documentation — <https://kafka.apache.org/documentation/> | 4.4 line, site last modified 2026-10-22 | Configuration, operations and design entry points | 2026-12-08 |
| Apache Kafka downloads — <https://kafka.apache.org/community/downloads/> | 4.4.0 (2026-10-22), 4.3.2, 4.2.2 supported | Current releases and supported lines | 2026-12-08 |
| Producer configs — <https://kafka.apache.org/44/configuration/producer-configs/> | 4.4 | `acks` semantics, idempotence/retry/in-flight interaction, delivery timeout | 2026-12-08 |
| Consumer configs — <https://kafka.apache.org/44/configuration/consumer-configs/> | 4.4 | `group.protocol` default `classic`, classic-only heartbeat/session settings | 2026-12-08 |
| Topic configs — <https://kafka.apache.org/44/configuration/topic-configs/> | 4.4 | `min.insync.replicas` default 1, `unclean.leader.election.enable` default false, retention defaults | 2026-12-08 |
| Consumer rebalance protocol — <https://kafka.apache.org/44/operations/consumer-rebalance-protocol/> | 4.4 | Classic vs consumer protocol, migration, KIP-1274 timeline, limitations | 2026-12-08 |
| Apache Kafka 4.0.0 release announcement — <https://kafka.apache.org/blog/2025/03/18/apache-kafka-4.0.0-release-announcement/> | 2025-03-18 | KRaft-only, new group coordinator, KIP-848 GA | 2026-12-08 |
| Geo-replication (MirrorMaker 2) — <https://kafka.apache.org/44/operations/geo-replication-cross-cluster-data-mirroring/> | 4.4 | Replication flows, group/offset checkpointing, ACL mirroring, exactly-once since 3.5, `read_committed` recommendation | 2026-12-08 |
| Monitoring — <https://kafka.apache.org/44/operations/monitoring/> | 4.4 | Consumer lag, group-coordinator and broker metrics used in diagnosis | 2026-12-08 |

## Version notes

- **Consumer protocol:** `group.protocol=consumer` is GA since 4.0 but defaults to `classic` in 4.4. KIP-1274's 5.0/6.0 defaults are future plans, not current behavior.
- **KRaft-only since 4.0.** A 3.x ZooKeeper cluster has different upgrade and tooling rules.
- **MirrorMaker 2 exactly-once** is a dedicated-cluster feature since 3.5.0 with a two-step upgrade for existing clusters; do not present it as automatic.
- **Cluster Linking** is a Confluent feature, not Apache Kafka. Treat it conditionally based on the deployment.
- **Share groups** (KIP-932) are production-ready from 4.2 but are not a replacement for ordered consumer groups.
- **Defaults** such as `min.insync.replicas=1` and `auto.offset.reset` are version-specific; quote them from the installed release's configuration page.
- **Kafka Streams** `processing.guarantee` defaults and transaction APIs change by release; check the installed line.

## Re-verification checklist

- [ ] Broker and client versions confirmed.
- [ ] Group protocol confirmed from the client config, not assumed.
- [ ] Default quoted from the installed configuration page.
- [ ] Feature availability (transactions, MM2 EOS, share groups) checked against the installed line.
- [ ] DR claim checked against a tested drill, not documentation alone.
- [ ] No guarantee claimed for an external side effect without an idempotency mechanism.
