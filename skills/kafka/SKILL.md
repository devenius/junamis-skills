---
name: kafka
description: "Use for broad Apache Kafka work that crosses more than one concern: building or reviewing an event-streaming system, deciding whether a problem belongs to topic design, delivery reliability or cluster operations, choosing among the kafka children, or planning a migration. Entry point to the kafka family; discovers broker and client versions, KRaft state, topics, consumer groups and security, then selects and orders the smallest useful set of children while naming what it deliberately leaves out. Kafka-specific only; general queue theory belongs to message-queues."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: kafka
  category: data-persistence
  kind: framework
---

# Kafka

## Purpose and activation

Plan and review Kafka event-streaming work at the level where log storage, client behavior, group coordination and cluster operations meet. These concerns are coupled: a partition-count change breaks key ordering, a rebalance storm looks like consumer lag, and a retention change can silently discard replay data. Treating each symptom locally produces a pipeline that passes a smoke test and loses records during a broker roll.

The outcome is a scoped decision record plus an ordered change plan with one observable acceptance check per change. This family selects children; it does not re-teach their depth.

Activate when:

- the request is broad ("review our Kafka pipeline", "make this production ready") and no single Kafka concern owns it;
- several concerns interact: topic layout, serialization, producer durability, consumer groups, replication, retention, security;
- the same symptom could belong to more than one layer, such as consumer lag from a slow handler, a rebalance storm, an under-replicated partition or a hot key;
- a broker or client upgrade, a KRaft migration, or a tiered-storage or `group.protocol` change alters assumptions;
- the task asks what to fix first, what to leave alone, and how to prove the change is safe.

Deactivate once the task resolves to one concern; load that child directly.

## When not to use

- **General queue theory, delivery semantics, backpressure or DLQ policy independent of Kafka:** use `message-queues` and its children first; return here for Kafka mechanics.
- **A single topic-layout decision:** use `kafka-design`.
- **Delivery guarantees, offsets, transactions, rebalance storms or disaster recovery:** use `kafka-reliability`.
- **Broker sizing, ISR health, lag monitoring, ACLs, rolling upgrades or capacity:** use `kafka-operations`.
- **Metrics, dashboards, alert routing or SLOs for the cluster:** use `observability` after the Kafka-specific signal owner is named.
- **A narrow application bug in a producer or consumer handler:** use `backend-background-work` or the application skill; this family only owns broker and client configuration.
- **A live outage with data loss in progress:** stabilize and roll back with `reliability-incident-response` before redesigning.

## Project discovery

Record evidence, not a memory of "a typical cluster". Every later recommendation inherits these facts.

| Area | Evidence to collect |
|---|---|
| Broker version | `kafka-broker-api-versions.sh --bootstrap-server` (deprecated in 4.4 in favor of `kafka-cluster.sh api-versions`) or the managed service's version; release notes for the installed line. |
| Metadata mode | Kafka 4.0 and later run only in KRaft mode; a 3.x cluster may still be ZooKeeper-based. Check `process.roles` and the controller quorum, not the README. |
| Client versions | Each producer, consumer, Connect, Streams and admin client library and its version; old clients may not speak to a 4.x broker. |
| Topic inventory | Partition count, replication factor, `cleanup.policy`, retention, `min.insync.replicas`, key usage, and which topics are internal. |
| Consumer groups | `group.id`, group protocol (`classic` or `consumer`), committed offsets, lag, member count, and rebalance history. |
| Producers | `acks`, idempotence, transactions, `transactional.id`, retry and delivery timeouts, compression, partitioning strategy. |
| Security | Listeners, TLS/SASL mechanisms, authorizer, ACL coverage, super users, and whether encryption is enabled at rest. |
| Topology | Broker count, rack awareness, controller count, disk layout, tiered storage, and cross-cluster replication. |
| Observability | Broker and client JMX metrics, lag exporters, alert ownership, and what is currently paged on. |
| Acceptance | The observable outcome: a failing test, a fault scenario, a lag or ISR threshold, or a replay verification query. |

If the broker version, metadata mode or client version cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** One or two sentences: what must be true for the user or operator, and how it will be observed.
2. **Inventory the stack.** Complete the discovery table with commands or console evidence.
3. **Trace one record.** Follow a representative event from producer through topic-partition to consumer commit, noting serialization, key, acks, group, offset and side effects.
4. **Map state and failure.** List what is durable (log, offsets, transaction state), what is in memory, and every step that is unsafe to repeat.
5. **Rank gaps.** Score by data-loss risk, blast radius and reversibility. Correctness and security defects precede structural preferences.
6. **Select children.** Use the table below. Name the owner for each fix, the order of work, and the concerns deliberately left unowned.
7. **Define acceptance.** One observable check per change: a fault-injection result, a lag threshold, an ISR state, or a replay that reproduces the same output.
8. **Stage and verify.** Change the smallest unit, roll one broker or client at a time, and record evidence plus residual risk before reporting.

### Child selection

All three children are independently selectable and ready. Never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `kafka-design` | Topic naming, partition count, keying, retention or compaction, schema compatibility, producer acks/idempotence, consumer-group strategy or ordering guarantees shape the task. | The topic already exists and the problem is delivery or cluster health. | `kafka-reliability`, `kafka-operations` |
| `kafka-reliability` | Offsets and commits, delivery guarantees, transactions and EOS boundaries, poison messages, rebalance storms, retries/outbox or disaster recovery dominate. | The question is capacity, ISR, ACLs or monitoring. | `kafka-design`, `kafka-operations` |
| `kafka-operations` | Broker sizing, replication and ISR, rack awareness, lag/under-replicated monitoring, rolling upgrades, ACLs or capacity dominate. | The code path or topic contract is the real defect. | `kafka-design`, `kafka-reliability` |

Record the inverse too: which child is **not** loaded and why. "No `kafka-operations` because the cluster is healthy and the defect is a commit-order bug" is a decision, not an omission.

### Sequencing rules

Order work by risk, not by architecture diagram:

1. **Stop active data loss first.** `min.insync.replicas`, `acks`, unclean leader election and retention settings precede tuning.
2. **Make consumption idempotent before increasing retries or replay.** A duplicate side effect is worse than a delayed record.
3. **Fix keying and partition count before scaling consumers.** More consumers cannot fix a hot partition.
4. **Establish lag and ISR baselines before a rolling upgrade.** Without a before picture, a regression is invisible.
5. **Close authorization gaps before widening access.** ACL changes are security changes.
6. **Measure before optimizing.** Throughput and latency claims need a baseline from the same cluster.

## Correctness, security and operations

- **The log is the system of record.** A topic's retention is a data-lifecycle decision, not a cache setting. Confirm replay requirements before shortening it.
- **Partition count is a contract.** Increasing partitions changes key-to-partition mapping; ordering is per partition, never per topic.
- **Delivery is a chain.** Producer `acks`, replication, `min.insync.replicas`, consumer commit order and idempotence each bound the guarantee. Name the weakest link.
- **Exactly-once is bounded.** Kafka transactions cover consume-process-produce inside Kafka, plus offsets; external side effects still need idempotency or an outbox.
- **Offsets are not data.** Committing before processing loses records; processing before committing duplicates them. Choose deliberately.
- **Rebalances are load events.** A stop-the-world rebalance pauses consumption; a storm is a reliability incident, not just noise.
- **Replication needs diversity.** Three replicas on one rack survive a disk failure, not a rack failure.
- **Authorization is per resource.** Topic, group, transactional ID and cluster ACLs are separate; a working producer is not a working consumer.
- **Version-dependent advice.** KRaft-only operation, `group.protocol`, tiered storage and client compatibility change across releases. Name the version and the discovery command; never present one release's behavior as universal.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Misconfigured topic | Short retention, replication factor 1, or a keyless compacted topic discovered after an incident. | Recreate with explicit configs; preserve data by mirroring before delete; document the contract. |
| Unverified schema | Consumers break on a new field or a type change. | Check the schema registry/compatibility mode; roll forward with a compatible version or a new subject. |
| Missing rollback for offsets | A group reset or committed offset change cannot be undone. | Export committed offsets first; use `--to-datetime`/`--to-offset` deliberately; keep the old group ID. |
| Unsafe production change | A config change touches retention, ISR or ACLs on a shared cluster. | Require explicit confirmation, a maintenance window and a verified restore path. |
| Partial upgrade | Brokers and clients disagree on protocol versions. | Follow the documented rolling upgrade and finalize with `kafka-features.sh`; roll back only within supported metadata versions. |
| Unverified claim | "It should work" after a config guess. | Label the claim unverified; run the check or report the blocker. |

Stop and report a blocker when the required version, dependency or environment is unavailable. The cross-cutting diagnostic catalogue is in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
kafka-topics.sh --bootstrap-server "$B" --describe
kafka-consumer-groups.sh --bootstrap-server "$B" --describe --group "$G"
kafka-configs.sh --bootstrap-server "$B" --describe --entity-type topics --entity-name "$T"
kafka-cluster.sh api-versions --bootstrap-server "$B"
```

Add task-specific evidence:

- a producer/consumer round trip with a forced broker failure, showing no acknowledged-record loss;
- a duplicate-delivery test proving one side effect;
- a replay from a recorded offset that reproduces the same output;
- an ACL test showing an allowed and a denied principal;
- an ISR/lag observation before and after a rolling restart.

Complete when:

- broker, client and metadata-mode facts are recorded with evidence;
- one record path was traced end to end;
- correctness and security defects are separated from preferences;
- every selected child has a named owner and position in the sequence;
- concerns deliberately left out are stated with a reason;
- each change has one measurable acceptance check;
- checks that ran are reported with results, and unrun checks are labeled;
- residual risk and the next check are listed.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- Children: `kafka-design`, `kafka-reliability`, `kafka-operations` — select with the table above.
- `message-queues`, `message-queues-design`, `message-queues-consumers`, `message-queues-operations` — broker-neutral delivery, consumer and operations theory; load these when the question is not Kafka-specific.
- `observability` and its children — metrics, logs, traces, SLOs and alert design once the Kafka signal owner is known.
- `backend-background-work` — outbox, idempotent consumers and job contracts in the application.
- `database-transactions` — transaction boundaries when Kafka and a database participate in one business operation.
- `security-secrets` for credential handling; `authentication-authorization` when identity policy rather than Kafka ACLs is the question.
- `devops-deployment` and `reliability-rollback` for rollout mechanics and rollback outside the Kafka upgrade procedure.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry applying to Kafka skills; official Apache Kafka documentation and first-party guidance are the fallback.

## Sources

- Apache Kafka documentation, release 4.4 (site last modified 2026-10-22) — <https://kafka.apache.org/documentation/>. Accessed 2026-12-08.
- Apache Kafka downloads, current supported releases 4.4.0, 4.3.2 and 4.2.2 (4.4.0 released 2026-10-22) — <https://kafka.apache.org/community/downloads/>. Accessed 2026-12-08.
- Apache Kafka 4.0.0 release announcement, 2025-03-18: KRaft is the only mode and ZooKeeper support was removed — <https://kafka.apache.org/blog/2025/03/18/apache-kafka-4.0.0-release-announcement/>. Accessed 2026-12-08.
- Apache Kafka 4.4 upgrading guide — <https://kafka.apache.org/44/getting-started/upgrade/>. Accessed 2026-12-08.

The dated register with version caveats is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Architecture](references/architecture.md) | Explaining topics, partitions, replicas, producers, consumers, controllers or coordinators, or deciding which component owns a symptom |
| [Versioning](references/versioning.md) | Establishing broker/client versions, KRaft state, `group.protocol`, tiered storage or upgrade compatibility |
| [Failure modes](references/failure-modes.md) | A cross-boundary symptom needs a cause, a detection signal and a safe recovery step |
| [Sources](references/sources.md) | Checking the exact page, version or date behind a claim, or recording dated evidence |
