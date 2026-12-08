---
name: kafka-reliability
description: "Use when Kafka delivery can lose, duplicate or stall records: min ISR and acks, unclean leader election, poison messages and DLQs, rebalance storms, exactly-once boundaries, idempotent consumers, outbox and retry design, offset management and replay, or disaster recovery with MirrorMaker 2 or Cluster Linking. Discovers group.id, commit mode, producer settings and cluster state first, then proposes a guarantee with evidence. Kafka-specific reliability only; broker-neutral delivery theory belongs to message-queues."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: kafka
  category: data-persistence
  kind: capability
---

# Kafka reliability

## Purpose and activation

Make the delivery guarantee of a Kafka pipeline explicit and defensible. Most "Kafka lost a message" and "Kafka sent it twice" reports come from an unstated assumption: auto-commit before processing, a producer with weak acks, a retry without idempotence, or a rebalance that revoked partitions mid-batch.

The outcome is a guarantee statement per hop (at-most-once, at-least-once, exactly-once within Kafka, exactly-once end-to-end with an idempotent boundary), the configuration and code that enforce it, the failure test that proves it, and the evidence.

Activate when:

- choosing or auditing `acks`, `min.insync.replicas`, idempotence, transactions or `isolation.level`;
- deciding whether unclean leader election is acceptable;
- handling poison messages, retries, dead-letter queues or replay;
- diagnosing rebalance storms, commit failures, duplicate processing or stuck partitions;
- designing an outbox or an idempotent consumer with an external side effect;
- stating exactly-once boundaries for a consume-transform-produce pipeline;
- planning disaster recovery with MirrorMaker 2 or a vendor tool such as Cluster Linking.

Do not activate for topic layout or schema design (`kafka-design`) or for broker capacity, ISR monitoring and ACLs (`kafka-operations`).

## When not to use

- **Topic naming, partitions, keys, retention, schemas, producer/consumer settings as a design exercise:** use `kafka-design`.
- **Broker sizing, ISR health, rack awareness, upgrades, ACLs:** use `kafka-operations`.
- **Broker-neutral delivery semantics, backpressure or DLQ policy:** use `message-queues` and `message-queues-consumers`.
- **Exactly-once across Kafka and a relational database:** combine this skill with `database-transactions` for the transaction boundary.
- **A live outage:** stabilize with `reliability-incident-response` first.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Broker version | API version command; KRaft is the only mode from 4.0. |
| Client versions | Producer, consumer, Streams, Connect and MirrorMaker libraries from the manifest. |
| Producer | `acks`, `enable.idempotence`, `transactional.id`, `retries`, `delivery.timeout.ms`, `max.in.flight.requests.per.connection`. |
| Consumer | `group.id`, `group.protocol`, `enable.auto.commit`, `auto.offset.reset`, `isolation.level`, `max.poll.records`, `max.poll.interval.ms`, session/heartbeat settings, rebalance listener. |
| Topic | Replication factor, `min.insync.replicas`, `unclean.leader.election.enable`, retention, cleanup policy. |
| Group state | Members, states, committed offsets, lag, rebalance rate, recent leave reasons. |
| Side effects | Every external call in the handler: payment, email, HTTP, database write; which are idempotent and which have a key. |
| Transactions | Which producers are transactional, which consumers read committed, where offsets are sent. |
| DR | Cross-cluster replication tool, direction, lag, offset translation, failover runbook, RPO/RTO. |
| Acceptance | Duplicate test, forced-failure test, replay test, rebalance test, failover drill. |

If commit mode, producer guarantees or the side-effect inventory is unknown, stop and establish them before promising a guarantee.

## Workflow

1. **State the required guarantee.** For each hop: may a record be lost, duplicated, both, or neither? What does the business tolerate?
2. **Draw the pipeline.** Producer → topic → consumer → side effect → commit → next topic. Mark every non-idempotent step.
3. **Classify each hop.** Name the weakest link: `acks`, ISR, commit order, retry, transaction boundary, external call.
4. **Choose the mechanism.**
   - at-most-once: commit before processing;
   - at-least-once: process then commit, with an idempotent consumer;
   - exactly-once inside Kafka: transactions with `sendOffsetsToTransaction` and `read_committed`;
   - end-to-end exactly-once: Kafka transaction plus an idempotent external boundary (outbox/inbox, idempotency key).
5. **Bound the retries.** Bounded attempts, backoff with jitter, a DLQ for poison records, and a replay procedure that is tested.
6. **Design the rebalance path.** Commit on revoke, finish or checkpoint in-flight work, use static membership where appropriate, and cap `max.poll.records` so processing fits `max.poll.interval.ms`.
7. **Prove it.** Force a broker failure, kill a consumer mid-batch, inject a poison record, rebalance, and replay from an offset. Record what each test showed.
8. **Document the residual window.** Any place where a crash can still duplicate or lose, and the compensating control.

## Guarantee matrix

| Hop | Weak setting | Strong setting | Residual risk |
|---|---|---|---|
| Produce | `acks=1`, min ISR 1 | `acks=all`, min ISR >= 2, RF 3, idempotence | Broker loss beyond ISR without `acks=all` |
| Store | Unclean election on | Unclean election off | Availability sacrificed for durability |
| Consume | Auto-commit | Manual commit after processing | Duplicates on crash |
| Side effect | Non-idempotent call | Idempotency key or inbox table | Provider behavior on timeout |
| Multi-write | Separate produce and DB write | Transaction or outbox | Outbox relay duplicates unless deduped |
| Read | `read_uncommitted` | `read_committed` | Aborted records filtered, latency slightly higher |
| Replication | None | MirrorMaker 2 with `read_committed` | Async replication has RPO > 0 |

Exactly-once in Kafka is not exactly-once in the world. Say which one you mean.

## Rebalance behavior

Rebalances pause or revoke partitions. Common causes of storms:

- handler time exceeding `max.poll.interval.ms`;
- session timeout too short for GC or network delays;
- a member crashing during assignment;
- mixed client versions or incompatible protocols;
- deploys churning members faster than the group can stabilize.

A rebalance storm is an incident: stop deploys, read the leave reason, and fix the processing bound or timeout deliberately. Adding consumers during a storm usually worsens it.

## Transactions and EOS boundaries

- `transactional.id` must be stable per instance and unique across instances; it fences zombies.
- `isolation.level=read_committed` is required on consumers that must not see aborted records.
- `sendOffsetsToTransaction` makes the offset commit part of the transaction, which gives exactly-once for Kafka-to-Kafka.
- Transactions add latency and coordinator load; do not use them as a substitute for idempotence at an external boundary.
- Kafka Streams `processing.guarantee` is version-dependent; check the installed release rather than quoting a default.

## Poison messages and DLQ

A poison record fails forever. Without a policy it blocks a partition. Design:

- bounded attempts per record, with attempt count in headers or a state store;
- a DLQ topic with the original record, error, stack, attempt count and source offset;
- an alert on DLQ depth;
- a replay tool that reads the DLQ and republishes with a fixed handler;
- never skip silently; a skipped record is a data loss that must be recorded.

## Outbox and retries

For a database write plus a Kafka publish, the dual-write problem is real. Options:

- **Transactional outbox:** write the business row and an outbox row in one DB transaction; a relay publishes and marks sent; consumers dedupe by event ID.
- **Kafka transaction plus DB?** Kafka cannot join an arbitrary database transaction; do not claim it can.
- **Idempotent consumer:** an inbox table keyed by event ID, or a unique constraint on the effect.

Retries must be bounded and idempotent; a retry of a non-idempotent charge is a duplicate charge.

## Disaster recovery

- **MirrorMaker 2** is Apache Kafka's Connect-based cross-cluster replication. It can mirror topics, configs, groups and offsets, and ACLs; it preserves partitioning and supports exactly-once for dedicated clusters since 3.5. Offset translation and failover are the hard parts.
- **Cluster Linking** is a Confluent feature, not Apache Kafka. Describe it conditionally and never present it as available in an open-source cluster.
- Decide active/passive or active/active, RPO and RTO, and whether consumer offsets are translated. An untested failover is not a DR plan.
- Practise a failover and a failback, and record how long each took.

## Correctness, security and operations

- **Commit after the effect, or make the effect idempotent.** There is no third option that preserves both.
- **Acknowledge the weakest link.** A perfect consumer cannot recover a record the producer never got acknowledged.
- **Unclean election is a durability decision.** Default off; if enabled, record the accepted loss.
- **Offsets can go backwards only by reset.** Treat resets as destructive.
- **`auto.offset.reset` matters at the edges.** A brand-new group or an expired offset uses it; confirm the effective value.
- **Shutdown is part of reliability.** Stop polling, finish in-flight work, commit, then close; a forced kill widens the duplicate window.
- **Version-dependent behavior.** `group.protocol`, share groups, transaction APIs and MirrorMaker features change by release.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Duplicate side effects | Same business event twice in an external system. | Add idempotency key/inbox; dedupe; do not just "retry less". |
| Lost after ack | Acknowledged record absent; `acks=1` or min ISR 1. | Raise acks/min ISR; forced-failure test; accept past loss explicitly. |
| Rebalance storm | Frequent rebalances; lag saw-tooth; commit errors. | Stop deploys; fix poll interval or timeouts; then stabilize. |
| Poison record | Same offset retried forever; partition stuck. | DLQ with bounded attempts; alert; replay after fix. |
| Commit gap | Offset committed past unprocessed records. | Reset deliberately to the last safe offset; reconcile the effect. |
| Transaction hang | Producer stuck in a transaction; coordinator issues. | Abort with the same transactional ID; inspect coordinator; do not start a second instance with the same ID. |
| Zombie producer | Old instance still writing. | Fencing via transactional ID; verify only one instance. |
| DR lag | Mirror lag grows; failover would lose data. | Alert on replication latency; test failover; size the mirror. |

## Verification and completion criteria

```bash
kafka-consumer-groups.sh --bootstrap-server "$B" --describe --group "$G"
kafka-configs.sh --bootstrap-server "$B" --describe --entity-type topics --entity-name "$T"
kafka-transactions.sh --bootstrap-server "$B" list 2>/dev/null || true
```

Task-specific evidence:

- broker stopped during produce/consume: no acknowledged loss with `acks=all` and min ISR 2;
- consumer killed mid-batch: duplicate count measured and handled idempotently;
- poison record: routed to DLQ after bounded attempts, partition continues;
- rebalance: no partition double-processed, no offset regression;
- replay from a recorded offset: same downstream state;
- DR drill: measured RPO/RTO and a documented failback.

Complete when each hop has a stated guarantee, the enforcing configuration is shown, the failure test result is recorded, and the residual duplicate/loss window is documented. Never claim a guarantee you did not test.

## Related first-party skills

- `kafka` — family entry when reliability spans design and operations.
- `kafka-design` — topic, key, retention and schema decisions that bound reliability.
- `kafka-operations` — ISR, broker health, ACLs and monitoring.
- `message-queues-consumers` and `message-queues` — broker-neutral consumer and delivery patterns.
- `backend-background-work` — outbox, inbox and job contracts in the application.
- `database-transactions` — the database side of an outbox or idempotency table.
- `observability` and `observability-reliability` — lag, DLQ depth and SLO signals.
- `reliability-incident-response` and `reliability-rollback` during an active incident.

## External recommendations

None. `catalog/external-skills.yaml` has no verified Kafka entry; use official Apache Kafka documentation.

## Sources

- Apache Kafka 4.4 documentation, producer/consumer configs, rebalance protocol and transaction/geo-replication pages, site last modified 2026-10-22 — <https://kafka.apache.org/documentation/>. Accessed 2026-12-08.
- Apache Kafka downloads: 4.4.0 released 2026-10-22; 4.3.2 and 4.2.2 supported — <https://kafka.apache.org/community/downloads/>. Accessed 2026-12-08.
- Apache Kafka 4.0.0 release announcement, 2025-03-18, KRaft-only and KIP-848 GA — <https://kafka.apache.org/blog/2025/03/18/apache-kafka-4.0.0-release-announcement/>. Accessed 2026-12-08.
- Apache Kafka geo-replication (MirrorMaker 2) operations page, 4.4, including exactly-once support since 3.5.0 — <https://kafka.apache.org/44/operations/geo-replication-cross-cluster-data-mirroring/>. Accessed 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Delivery semantics](references/delivery-semantics.md) | Choosing acks, min ISR, idempotence, transactions or isolation level, and stating EOS boundaries |
| [Consumers and offsets](references/consumers-and-offsets.md) | Commit strategy, rebalance handling, poison messages, DLQ, replay or offset reset |
| [Disaster recovery](references/disaster-recovery.md) | Planning MirrorMaker 2, Cluster Linking, RPO/RTO, failover or failback |
| [Failure modes](references/failure-modes.md) | A delivery symptom needs a cause, a detection signal and a safe recovery |
| [Sources](references/sources.md) | Checking the exact page, version or date behind a reliability claim |
