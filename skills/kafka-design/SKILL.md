---
name: kafka-design
description: "Use when shaping Kafka data contracts and consumption topology: topic naming, partition count, key choice and ordering, retention versus compaction, schema compatibility, producer acks and idempotence, and consumer-group strategy. Discovers broker and client versions, existing topic contracts and group protocols first, then produces a reviewed design with explicit tradeoffs. Kafka-specific design only; general queue design belongs to message-queues-design."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: kafka
  category: data-persistence
  kind: capability
---

# Kafka design

## Purpose and activation

Produce a Kafka data-contract and consumption design that is explicit about ordering, durability, retention and evolution. Bad Kafka design is rarely a syntax error: it is a key that concentrates traffic, a topic whose retention silently drops replay data, a schema change that breaks every consumer, or a consumer group that cannot scale past its partition count.

The outcome is a design note: topic names and owners, partition and key strategy, retention/compaction policy, schema and compatibility mode, producer and consumer settings, ordering guarantees, and the acceptance checks that will prove them.

Activate when:

- creating a topic or a set of topics and deciding partitions, keys, retention or cleanup policy;
- reviewing whether an existing topic layout can scale, be replayed, or survive a consumer outage;
- choosing a serialization format and schema-evolution rules;
- deciding producer durability settings and whether transactions are needed;
- planning consumer-group strategy: one group or many, classic or `consumer` protocol, static membership;
- the user asks what ordering guarantees the pipeline actually provides.

Do not activate for cluster health, ISR, ACLs or upgrades; that is `kafka-operations`. Do not activate for offset resets, rebalance storms or disaster recovery; that is `kafka-reliability`.

## When not to use

- **Broker sizing, replication health, lag monitoring, ACLs or rolling upgrades:** use `kafka-operations`.
- **Commit strategy, transactions in depth, poison messages, rebalance storms or MirrorMaker:** use `kafka-reliability`.
- **Broker-neutral queue design, delivery semantics or consumer patterns:** use `message-queues-design` first.
- **Schema registry or serialization library implementation:** use the project's schema tooling and `api-design-versioning` for the compatibility policy vocabulary.
- **A single application handler bug:** use `backend-background-work` or the application skill.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Broker version | API version command or managed-service version; KRaft is the only mode from 4.0. |
| Client versions | Producer, consumer, Streams, Connect and schema library versions from the lockfile or manifest. |
| Existing topics | Names, owners, partitions, replication factor, `cleanup.policy`, retention, `min.insync.replicas`, key usage. |
| Group protocol | `group.protocol` per consumer (`classic` or `consumer`), member count, assignors, session settings. |
| Schemas | Format (Avro, Protobuf, JSON Schema), registry, subject naming, compatibility mode, current versions. |
| Traffic shape | Events per second, average and maximum record size, peak-to-average ratio, key cardinality and skew. |
| Consumers | How many independent applications read a topic, their latency budget, replay requirements and side effects. |
| Retention need | Regulatory, replay, disaster-recovery and reprocessing windows; who relies on old data. |
| Environment constraints | Disk budget, tiered storage availability, security requirements, multi-tenant limits. |
| Acceptance | Throughput target, lag budget, replay test, consumer count, schema compatibility test. |

If traffic shape or replay requirements are unknown, say so and design for a stated assumption rather than presenting a guess as fact.

## Workflow

1. **State the contract.** What is the event, who owns the schema, who produces it, who consumes it, and how long must it be replayable?
2. **Name the topic.** Use a consistent scheme (for example domain, entity, event type, environment) and record the owner. Avoid names that encode a temporary consumer.
3. **Choose the key.** The key sets ordering and distribution. Prefer the entity ID that must stay ordered; reject keys with low cardinality or heavy skew unless you accept a hot partition.
4. **Size partitions.** Bound by the slowest consumer's throughput, not the producer's. Leave headroom for growth but avoid a count so high that rebalances and metadata become expensive. Remember keys remap when the count changes.
5. **Choose retention or compaction.** Time/size retention for event streams; compaction for state snapshots with tombstones; both when you need a compacted window plus an audit tail. Verify with consumers before shortening.
6. **Design the schema.** Pick a format with a registry, define subject strategy, set a compatibility mode, and plan how breaking changes get a new topic or major version.
7. **Set producer guarantees.** `acks=all` with `min.insync.replicas >= 2` and idempotence for durable streams; transactions only when atomic multi-partition produce or consume-process-produce is required.
8. **Set consumer strategy.** One group per application; choose classic or `consumer` protocol based on client support; decide commit mode; cap concurrency at partition count.
9. **Write the ordering statement.** Per key, per partition, or none. Name every point where order can break: retries, multiple producers, repartitioning, parallel handlers.
10. **Define acceptance.** A replay test, a skew measurement, a schema-compatibility check, and a consumer-scale test.

## Design decision table

Use this table to make a decision explicit rather than implicit. Each row needs a recorded choice and a reason.

| Decision | Default to | Switch when | Cost of the switch |
|---|---|---|---|
| Key | Entity ID that must stay ordered | Cardinality is too low or skew too high | Ordering guarantee weakens or changes |
| Partition count | Peak consumer parallelism with headroom | Growth is likely and remap is acceptable | Key remap; consumers must migrate |
| Cleanup policy | `delete` with time retention | You need latest-state lookup | Compaction keeps duplicates temporarily and expires tombstones |
| Retention | Slowest consumer outage plus DR window | Regulatory or replay windows are longer | Disk or tiered-storage cost |
| Producer acks | `all` with `min.insync.replicas >= 2` | Never for durable business events | Availability drops when ISR shrinks |
| Idempotence | On | Never off for retried producers | Slightly more broker state |
| Transactions | Only for atomic multi-partition or read-process-write | External side effects exist | External idempotency still required |
| Commit mode | Manual, after the side effect | At-most-once is acceptable | Duplicates on crash if committed after processing |
| Group protocol | `classic` unless the client supports `consumer` | Large or elastic groups need incremental rebalances | Some classic settings become unsupported |
| Serialization | Schema-registry format with a compatibility mode | A closed, single-consumer internal topic | Evolution discipline is still required |

Record the inverse as well: "compaction rejected because consumers need every event" is a design decision.

## Correctness, security and operations

- **Partition count is a one-way decision in practice.** Increasing it changes key mapping; decreasing is not supported. Plan for the peak consumer count and growth.
- **Key skew is the common failure.** Measure key distribution from real data; a single hot key caps throughput regardless of partitions.
- **Retention is a data contract.** `retention.ms` defaults can be shorter than a consumer's outage; confirm the replay window against the slowest consumer and the DR plan.
- **Compaction is not deletion.** A compacted topic keeps the latest value per key; tombstones expire after `delete.retention.ms`, so a consumer that starts late may miss deletes.
- **Acks and ISR are a pair.** `acks=all` without `min.insync.replicas >= 2` still permits loss when the ISR shrinks to one.
- **Idempotence has a boundary.** It prevents duplicates from producer retries within a session; it does not deduplicate across restarts or between applications. Use a transactional ID or an application dedupe key.
- **Exactly-once is scoped.** Kafka transactions cover Kafka reads/writes and offsets. External effects need idempotency or an outbox.
- **Schemas are APIs.** Field defaults, optionality and enum evolution must be compatible; a required field added to a widely consumed topic is a breaking change.
- **Consumer groups are isolation boundaries.** Two applications in one group split partitions and steal each other's messages. Use separate group IDs.
- **Version-dependent advice.** `group.protocol`, tiered storage, share groups and defaults change across releases. Name the version and the discovery command.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Hot partition | One partition's lag and size dominate. | Re-key with higher cardinality; accept ordering change; backfill to a new topic. |
| Too few partitions | Consumers idle at the partition cap. | Add partitions, accept remap, or create a new topic and migrate consumers. |
| Too many partitions | Long rebalances, metadata and file-handle pressure. | Merge topics or accept the cost; do not churn partition counts. |
| Retention too short | Consumers hit `OffsetOutOfRange` after an outage. | Lengthen retention or tiered storage; reset deliberately; do not pretend data exists. |
| Incompatible schema | Deserialization errors after deploy. | Roll consumers forward with a compatible reader; introduce a new subject; never delete the old schema. |
| Weak acks | Acknowledged records vanish after a broker failure. | Raise `acks` and min ISR; verify with a forced failure test. |
| Group collision | Two apps in one group, each seeing half the data. | Separate `group.id` values; reset only with confirmation. |
| Ordering assumption | Out-of-order effects after a retry or repartition. | State the real guarantee; add a sequence number or idempotent state transition. |

## Verification and completion criteria

```bash
kafka-topics.sh --bootstrap-server "$B" --describe --topic "$T"
kafka-configs.sh --bootstrap-server "$B" --describe --entity-type topics --entity-name "$T"
kafka-consumer-groups.sh --bootstrap-server "$B" --describe --group "$G"
```

Design-specific evidence:

- a key-distribution measurement from a sample of real records;
- a producer/consumer round trip with `acks=all` and one broker stopped, showing no acknowledged loss;
- a replay from the beginning of retention producing the same downstream state;
- a schema compatibility check against the previous version;
- a consumer-scale test at the partition cap.

Complete when the design note names the topic contract, key and partition rationale, retention policy, schema evolution rule, producer/consumer settings, the exact ordering guarantee, and one acceptance check per decision. Mark any unmeasured assumption as unverified.

## Related first-party skills

- `kafka` — family entry when the task spans design plus operations or reliability.
- `kafka-reliability` — commit strategy, transactions, rebalance behavior, replay and DR.
- `kafka-operations` — broker capacity, ISR and monitoring for the design you propose.
- `message-queues-design` and `message-queues` — broker-neutral queue and delivery design.
- `api-design-versioning` — compatibility vocabulary for the schema contract.
- `database-transactions` — when a Kafka write must be atomic with a database change.
- `observability` — lag and throughput signals that prove the design works.

## External recommendations

None. `catalog/external-skills.yaml` has no verified Kafka entry; use official Apache Kafka documentation.

## Sources

- Apache Kafka 4.4 documentation, configuration references (topic, producer, consumer) and consumer rebalance protocol page, site last modified 2026-10-22 — <https://kafka.apache.org/documentation/>. Accessed 2026-12-08.
- Apache Kafka downloads: 4.4.0 released 2026-10-22, with 4.3.2 and 4.2.2 supported — <https://kafka.apache.org/community/downloads/>. Accessed 2026-12-08.
- Apache Kafka 4.0.0 release announcement, 2025-03-18, KRaft-only and KIP-848 GA — <https://kafka.apache.org/blog/2025/03/18/apache-kafka-4.0.0-release-announcement/>. Accessed 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Topic design](references/topic-design.md) | Choosing names, partitions, keys, retention, compaction or tiered storage for a topic |
| [Schemas and serialization](references/schemas-and-serialization.md) | Choosing a format, registry subjects, compatibility mode, or evolving a record safely |
| [Producers and consumers](references/producer-consumer.md) | Setting acks, idempotence, transactions, commit mode, group protocol or concurrency |
| [Failure modes](references/failure-modes.md) | A design is suspected of causing skew, data loss, replay gaps or ordering bugs |
| [Sources](references/sources.md) | Checking the exact page, version or date behind a design claim |
