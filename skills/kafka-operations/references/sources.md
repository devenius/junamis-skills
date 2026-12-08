# Kafka operations source register

## When to load this reference

Load when an operational claim depends on an exact release, metric name, default or upgrade rule, or when recording what was actually checked.

## Register

| Source | Version or date | Claim it supports | Accessed |
|---|---|---|---|
| Apache Kafka documentation — <https://kafka.apache.org/documentation/> | 4.4 line, site last modified 2026-10-22 | Operations, configuration, security and monitoring entry points | 2026-12-08 |
| Apache Kafka downloads — <https://kafka.apache.org/community/downloads/> | 4.4.0 (2026-10-22), 4.3.2, 4.2.2 supported | Current releases and supported lines | 2026-12-08 |
| Monitoring — <https://kafka.apache.org/44/operations/monitoring/> | 4.4 | Broker, controller/KRaft, group-coordinator, tiered-storage and client metric names and meanings; remote JMX disabled by default | 2026-12-08 |
| Authorization and ACLs — <https://kafka.apache.org/44/security/authorization-and-acls/> | 4.4 | `StandardAuthorizer`, ACL model, operations per protocol, default-deny behavior, `allow.everyone.if.no.acl.found`, KRaft principal forwarding | 2026-12-08 |
| Upgrading guide — <https://kafka.apache.org/44/getting-started/upgrade/> | 4.4 | Rolling upgrade, KRaft >= 3.3.x requirement, `kafka-features.sh` finalization, metadata downgrade limits, notable 4.x changes | 2026-12-08 |
| Apache Kafka 4.0.0 release announcement — <https://kafka.apache.org/blog/2025/03/18/apache-kafka-4.0.0-release-announcement/> | 2025-03-18 | KRaft-only mode, ZooKeeper removal, old API version removal, KIP-848 GA | 2026-12-08 |
| Topic configs — <https://kafka.apache.org/44/configuration/topic-configs/> | 4.4 | `min.insync.replicas` default 1, `unclean.leader.election.enable` default false, retention defaults | 2026-12-08 |
| Tiered storage operations — <https://kafka.apache.org/44/operations/tiered-storage/> | 4.4 | Enablement, remote/local retention, limitations | 2026-12-08 |
| Producer configs — <https://kafka.apache.org/44/configuration/producer-configs/> | 4.4 | `acks` semantics, `request.timeout.ms` relative to `replica.lag.time.max.ms` | 2026-12-08 |

## Version notes

- **Metric names** are stable in spirit but can be deprecated or renamed. The monitoring page for the installed line is authoritative; several group-coordinator metrics were being migrated in the 4.x line.
- **KRaft-only since 4.0.** A 3.x cluster may be ZooKeeper-based; discover before applying 4.x upgrade rules.
- **Tool deprecations:** `kafka-broker-api-versions.sh` is deprecated in 4.4 in favor of `kafka-cluster.sh api-versions`. Prefer the current tool but accept the old one on older releases.
- **Remote JMX is disabled by default** and must be secured when enabled.
- **Defaults** such as `min.insync.replicas=1` are the reason explicit topic configs matter; quote them only from the installed release's configuration page.
- **Managed services** (Confluent Cloud, MSK, Aiven, Redpanda) differ in supported configs and tooling. Do not present Apache Kafka defaults as the managed service's behavior.

## Re-verification checklist

- [ ] Broker version and metadata mode confirmed from the cluster.
- [ ] Metric name exists in the installed release.
- [ ] Default quoted from the installed configuration page.
- [ ] Upgrade path checked against the official upgrading guide.
- [ ] Security claim checked against actual listeners and authorizer config.
- [ ] No benchmark, limit or managed-service behavior presented as universal.
