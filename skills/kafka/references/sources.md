# Kafka source register

## When to load this reference

Load when a Kafka claim depends on an exact release, default, KIP or compatibility statement; when you must record what was actually opened; or when re-verifying advice before review. Do not cite a row without checking it still matches the installed version.

## How to use the register

1. Match the claim to the row that supports it.
2. Check the release line against the broker and client versions discovered in the project.
3. Re-open the URL if the version has changed; update the access date.
4. Record the page title, release selector and access date in review evidence.
5. If no row covers the claim, mark it unverified rather than stretching a source.

## Register

| Source | Version or date | Claim it supports | Accessed |
|---|---|---|---|
| Apache Kafka documentation — <https://kafka.apache.org/documentation/> | 4.4 line, site last modified 2026-10-22 | Concepts, configuration, operations and security entry points | 2026-12-08 |
| Apache Kafka downloads — <https://kafka.apache.org/community/downloads/> | 4.4.0 (2026-10-22), 4.3.2, 4.2.2 supported | Current release and supported lines | 2026-12-08 |
| Apache Kafka upgrading guide — <https://kafka.apache.org/44/getting-started/upgrade/> | 4.4 | Rolling upgrade order, `kafka-features.sh` finalization, metadata downgrade limits, notable changes | 2026-12-08 |
| Apache Kafka 4.0.0 release announcement — <https://kafka.apache.org/blog/2025/03/18/apache-kafka-4.0.0-release-announcement/> | 2025-03-18 | KRaft-only operation, ZooKeeper removal, KIP-848 GA, new group coordinator | 2026-12-08 |
| Apache Kafka 3.9.0 release announcement — <https://kafka.apache.org/blog/2024/11/06/apache-kafka-3.9.0-release-announcement/> | 2024-11-06 | Last ZooKeeper-mode line; tiered storage production-ready | 2026-12-08 |
| Consumer rebalance protocol — <https://kafka.apache.org/44/operations/consumer-rebalance-protocol/> | 4.4 | Classic vs consumer protocol, `group.protocol`, migration, KIP-1274 timeline, limitations | 2026-12-08 |
| Producer configs — <https://kafka.apache.org/44/configuration/producer-configs/> | 4.4 | `acks` semantics, `linger.ms` default changed to 5 in 4.0, idempotence/retry interaction, partitioner behavior | 2026-12-08 |
| Consumer configs — <https://kafka.apache.org/44/configuration/consumer-configs/> | 4.4 | `group.protocol` default `classic`, classic-only heartbeat/session settings | 2026-12-08 |
| Topic configs — <https://kafka.apache.org/44/configuration/topic-configs/> | 4.4 | `cleanup.policy` default `delete`, `retention.ms` default 7 days, `min.insync.replicas` default 1, `unclean.leader.election.enable` default false, tiered-storage topic settings | 2026-12-08 |
| Monitoring — <https://kafka.apache.org/44/operations/monitoring/> | 4.4 | Metric names and meanings: `UnderReplicatedPartitions`, `UnderMinIsrPartitionCount`, `UncleanLeaderElectionsPerSec`, group-coordinator and KRaft metrics | 2026-12-08 |
| Authorization and ACLs — <https://kafka.apache.org/44/security/authorization-and-acls/> | 4.4 | Authorizer configuration, ACL model, operations per protocol, `allow.everyone.if.no.acl.found` default behavior | 2026-12-08 |
| Tiered storage — <https://kafka.apache.org/44/operations/tiered-storage/> | 4.4 | Broker/topic switches (default false), required `RemoteStorageManager`, local/remote retention, limitations | 2026-12-08 |
| Geo-replication (MirrorMaker 2) — <https://kafka.apache.org/44/operations/geo-replication-cross-cluster-data-mirroring/> | 4.4 | Replication flows, topic/group/ACL mirroring, exactly-once since 3.5, `read_committed` recommendation | 2026-12-08 |
| KIP-405 tiered storage — <https://cwiki.apache.org/confluence/spaces/KAFKA/pages/97554472/KIP-405+Kafka+Tiered+Storage> | Merged; production-ready since 3.9 | Design, limitations, compacted-topic restriction | 2026-12-08 |

## Version notes

- **Release numbers move:** Kafka targets three feature releases a year. The supported lines above were current on 2026-12-08; re-check before quoting.
- **KRaft-only:** a 3.x cluster may still be ZooKeeper-based. Do not apply 4.x assumptions to it; discover `process.roles` or `zookeeper.connect` first.
- **Consumer protocol:** `group.protocol=consumer` is GA but not the default in 4.4. The KIP-1274 timeline describes future defaults; label them as planned, not current.
- **Tiered storage:** production-ready is not the same as enabled. Both cluster and topic switches default off, and a remote storage plugin is required.
- **Client libraries:** a broker version does not imply a client version. Record each client from its manifest and check its own compatibility notes.
- **Defaults:** quote a default only from the configuration page for the installed release. Defaults change (for example `linger.ms` in 4.0).

## Re-verification checklist

- [ ] The claim matches the installed broker and client versions.
- [ ] The page was opened during this review, not recalled.
- [ ] The release selector and access date are recorded.
- [ ] No default or limit is quoted without its configuration page.
- [ ] No benchmark, quota or managed-service behavior is presented as universal.
