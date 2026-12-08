# Kafka design source register

## When to load this reference

Load when a design claim depends on an exact release, default or KIP statement, or when recording what was actually checked.

## Register

| Source | Version or date | Claim it supports | Accessed |
|---|---|---|---|
| Apache Kafka documentation — <https://kafka.apache.org/documentation/> | 4.4 line, site last modified 2026-10-22 | Concepts, configuration and operations entry points | 2026-12-08 |
| Apache Kafka downloads — <https://kafka.apache.org/community/downloads/> | 4.4.0 (2026-10-22), 4.3.2, 4.2.2 supported | Current versions | 2026-12-08 |
| Topic configs — <https://kafka.apache.org/44/configuration/topic-configs/> | 4.4 | `cleanup.policy` default `delete`, `retention.ms` default 7 days, `min.insync.replicas` default 1, compaction controls, tiered-storage topic settings | 2026-12-08 |
| Producer configs — <https://kafka.apache.org/44/configuration/producer-configs/> | 4.4 | `acks` semantics, idempotence/retry interaction, `linger.ms` 5 by default since 4.0, partitioner behavior | 2026-12-08 |
| Consumer configs — <https://kafka.apache.org/44/configuration/consumer-configs/> | 4.4 | `group.protocol` default `classic`; classic-only heartbeat and session settings | 2026-12-08 |
| Consumer rebalance protocol — <https://kafka.apache.org/44/operations/consumer-rebalance-protocol/> | 4.4 | KIP-848 GA, server-side assignors, migration, KIP-1274 timeline, limitations | 2026-12-08 |
| Apache Kafka 4.0.0 release announcement — <https://kafka.apache.org/blog/2025/03/18/apache-kafka-4.0.0-release-announcement/> | 2025-03-18 | KRaft-only, new group coordinator, consumer protocol GA | 2026-12-08 |
| Tiered storage operations — <https://kafka.apache.org/44/operations/tiered-storage/> | 4.4 | Remote/local retention, required plugin, limitations | 2026-12-08 |
| KIP-405 tiered storage — <https://cwiki.apache.org/confluence/spaces/KAFKA/pages/97554472/KIP-405+Kafka+Tiered+Storage> | Merged; production-ready since 3.9 | Design and compacted-topic limitation | 2026-12-08 |

## Version notes

- Partition-count behavior (no decrease) and key remapping are stable Kafka semantics, but always confirm commands against the installed release.
- `group.protocol=consumer` is available and GA but not the default in 4.4. Do not describe KIP-1274's future defaults as current.
- Tiered storage is production-ready but off by default and needs a `RemoteStorageManager`.
- Schema compatibility definitions are registry- and format-specific. This register does not assert one registry's default; check the project's registry documentation.
- Producer and consumer defaults change between releases; quote them only from the configuration page of the installed line.

## Re-verification checklist

- [ ] The claim matches the installed broker and client versions.
- [ ] The page was opened during this review.
- [ ] The release selector and access date are recorded.
- [ ] No default is quoted without its configuration page.
- [ ] No throughput or partition-count number is presented as a measured benchmark.
