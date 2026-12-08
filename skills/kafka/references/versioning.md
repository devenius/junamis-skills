# Kafka versioning and compatibility

## When to load this reference

Load when the task depends on a broker or client version, on KRaft versus ZooKeeper, on the consumer group protocol, on tiered storage, or on whether an upgrade path is supported. Always discover the installed version first; this reference records the state at authoring time, not a promise about the user's cluster.

## Checked facts (2026-12-08)

| Fact | Evidence |
|---|---|
| Latest release is 4.4.0, released 2026-10-22 | Apache Kafka downloads page |
| Supported release lines are 4.4.0, 4.3.2 and 4.2.2 | Apache Kafka downloads page |
| Kafka 4.0 (2025-03-18) runs only in KRaft mode; ZooKeeper mode was removed | 4.0.0 release announcement |
| 3.9 was the last release line with ZooKeeper mode (deprecated there) | 3.9.0 release announcement |
| `group.protocol` defaults to `classic`; the `consumer` protocol is GA since 4.0 | 4.4 consumer configs and rebalance-protocol docs |
| Tiered storage (KIP-405) is production-ready since 3.9 | 3.9 release announcement, KIP-405 |

Do not quote these numbers as current without re-checking; releases move every four months.

## KRaft versus ZooKeeper

Since 4.0, KRaft is the only mode. Discovery on a 3.x cluster:

- `process.roles` in the broker config (KRaft) versus `zookeeper.connect` (ZooKeeper mode);
- a controller quorum configured with `controller.quorum.voters` (static) or a dynamic quorum;
- `kafka-metadata-quorum.sh --bootstrap-server ... describe --status` for the KRaft quorum.

A ZooKeeper-mode 3.x cluster must be migrated to KRaft on 3.9 before upgrading to 4.x. Do not describe a migration as a simple version bump; it has its own staged procedure.

## Server and client compatibility

- Kafka 4.0 removed old protocol API versions. The 4.0 upgrade notes require brokers to be at least 2.1 before Java clients are upgraded to 4.0, and clients to be at least 2.1 before brokers are upgraded.
- The upgrade path is documented for source versions 3.3.x through the preceding 4.x line. KRaft software/metadata versions must be at least 3.3.x; older KRaft clusters should first move to 3.9.
- A rolling upgrade is broker by broker, followed by `kafka-features.sh --bootstrap-server ... upgrade --release-version <line>`. Metadata downgrade is only possible when no metadata changes exist between versions.
- Check each client library (Java, librdkafka-based, Python, Go, .NET) for its own minimum broker version; "Kafka 4.4" does not mean every client is compatible.

## Consumer group protocol

There are now two group types:

- **Classic** (`group.protocol=classic`, the default in 4.4): client-side assignment with eager or cooperative assignors.
- **Consumer** (`group.protocol=consumer`): server-side incremental assignment (KIP-848). The broker controls heartbeat interval, session timeout and assignors through `group.consumer.*` settings.

Behavior to check before advising:

- The client library must support `group.protocol`; old clients ignore it.
- The broker `group.version` feature flag must allow the protocol.
- With `consumer`, client settings `heartbeat.interval.ms`, `session.timeout.ms`, `partition.assignment.strategy` and `enforceRebalance()` are unsupported.
- KIP-1274 plans `consumer` as the client default in 5.0 and the only protocol in 6.0. Do not describe that future default as current.
- Rolling upgrade and downgrade are documented; a group converts when the first consumer with the new protocol joins, and back when the last one leaves. Mixed groups have limits, especially with custom assignors.

## Tiered storage

KIP-405 is production-ready since 3.9, disabled by default. `remote.log.storage.system.enable` is broker-level and `remote.storage.enable` is topic-level, both defaulting to false. A `RemoteStorageManager` implementation is mandatory; Kafka does not ship a production one. Known limitations include no support for compacted topics, and disabling at the broker level requires disabling it on every topic first. Per-topic enable/disable management is a KRaft-mode feature.

## Share groups and queues

Kafka 4.2 made Queues for Kafka (KIP-932) production-ready as share groups: cooperative consumption with per-record acknowledgement and delivery counts. Share groups are for record-at-a-time work without a partition-ordered stream, not a replacement for ordered consumer groups. Share-group DLQ support and its configuration are version-dependent; check the installed release.

## Version discovery commands

```bash
kafka-cluster.sh api-versions --bootstrap-server "$B"
kafka-broker-api-versions.sh --bootstrap-server "$B"   # deprecated in 4.4
kafka-features.sh --bootstrap-server "$B" describe
kafka-metadata-quorum.sh --bootstrap-server "$B" describe --status
kafka-consumer-groups.sh --bootstrap-server "$B" --describe --group "$G"
```

For client libraries, read the lockfile or dependency manifest rather than the service version. Record every version you actually observed, and label anything you could not check as unverified.
