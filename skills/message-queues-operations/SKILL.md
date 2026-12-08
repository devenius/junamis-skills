---
name: message-queues-operations
description: "Use when running a message queue in production: interpreting consumer lag and age of oldest message, planning retention and disk capacity, handling rebalances and hot partitions, replaying safely, upgrading brokers or clients, and recovering from backlog, disk-full, stuck-consumer or lost-message incidents. Produces signals, thresholds, a runbook and a rollback, and defers broker-specific commands to kafka-operations or rabbitmq-operations."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: message-queues
  category: data-persistence
  kind: capability
---

# Message queue operations

## Purpose and activation

Keep an asynchronous pipeline healthy and recover it when it is not. Operations here means observable signals, capacity, safe changes and incident recovery for the messaging path, not application handler design. The outcome is a pipeline whose lag, age, disk and error signals have thresholds and owners, whose replay is controlled, and whose upgrade or incident has a rollback.

Activate when:

- lag or queue depth keeps rising and nobody knows whether it is traffic, a stuck consumer or a slow dependency;
- retention or disk is about to expire or drop unprocessed messages;
- a rebalance or deploy causes duplicate processing or a processing pause;
- a DLQ or an old offset needs a replay;
- a broker or client upgrade is planned;
- an incident involves backlog, disk full, a lost message or a poison message.

## When not to use

- **Designing the event contract or partitioning**: use `message-queues-design`.
- **Fixing handler retries, ack timing or concurrency**: use `message-queues-consumers`.
- **Kafka broker operations**: use `kafka-operations`; **RabbitMQ** cluster operations: `rabbitmq-operations`.
- **General observability setup**: use `observability`.
- **A live incident with unknown scope**: start with `reliability-incident-response`; return here for messaging-specific recovery.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Broker and client | Product, exact version, managed or self-hosted, replication, disk layout. |
| Topology | Topics/queues, partitions, replicas, retention (time and size), max message size, DLQ. |
| Consumers | Groups, replica count, concurrency, commit mode, rebalance behavior, deploy strategy. |
| Signals | Lag per partition, age of oldest message, depth, publish/consume rate, DLQ depth, disk, broker CPU/IO, error rate. |
| Thresholds | Existing alarms and their rationale; SLOs for end-to-end delay. |
| Access | Who can purge, reset offsets, delete topics, replay; approval process. |
| History | Recent incidents, upgrades, config changes, and the runbooks that exist. |
| Acceptance | A measurable recovery target: age back under N minutes, no expiry, no duplicate effects. |

## Workflow

1. **Establish the baseline.** Record the signals above for a normal period, not only during an incident. Without a baseline you cannot tell "slow" from "broken".
2. **Define health.** End-to-end delay SLO, maximum acceptable age, DLQ budget, disk headroom, and what "recovered" means.
3. **Build the dashboard.** Age and lag per partition, consume vs publish rate, DLQ rate, consumer restarts, rebalance count, broker disk and errors. Age is the user-facing signal; depth alone hides a stuck partition.
4. **Set alerts.** Warn on age trend and disk headroom; page on retention risk, DLQ growth for critical flows and consumer-down. Alert on symptoms users feel, not on every broker metric.
5. **Plan capacity.** Retention x throughput x replication x message size gives disk. Include replica fetch, indexes and headroom. Test the burst, not the average.
6. **Make changes safely.** One broker or client at a time, with a rollback, a compatibility check and a window. Read the upgrade notes for the installed versions.
7. **Practice replay.** Scope, dry run, rate limit, idempotency check, observe, roll back. Rehearse before an incident.
8. **Write the runbook.** Symptoms, first checks, safe actions, destructive actions requiring approval, escalation, and how to verify recovery.
9. **After an incident.** Record the timeline, the actual cause, the effect count, the recovery steps and what will change.

## Monitoring lag and health

- **Lag** is the distance between the producer's position and the consumer's committed position. For queue-style brokers the analogue is depth plus in-flight. It is necessary but not sufficient.
- **Age of oldest message** is the time the oldest unprocessed message has waited. It captures a stuck partition that depth averages hide.
- **Rate ratio**: consume rate vs publish rate. If publish exceeds consume for longer than the retention window, messages will expire.
- **Per partition, not only total.** One hot or stuck partition can be hidden by a healthy aggregate.
- **Retry and DLQ rates** distinguish "slow" from "failing".
- **Consumer restarts and rebalance count** explain pauses and duplicates.
- **Disk and retention headroom** are the capacity signals that turn a backlog into data loss.

Thresholds must come from the SLO and the baseline, not from a copied number. Version-dependent: exact metric names and units differ by broker and client; read the installed documentation.

## Retention, disk and capacity

- Retention is a promise: how long can a consumer be down before messages expire? Set it from the worst realistic outage and the replay need, then check the disk it requires.
- Size-based retention can delete older unprocessed messages under a burst, even if time retention would have kept them.
- Disk pressure causes broker errors, refused writes and sometimes data loss. Alarm on headroom, not on 100 percent.
- Message size matters: a few large payloads can dominate disk and latency. Use an external object store for large payloads if the broker supports a pointer pattern.
- DLQ retention is part of the data-protection story; a DLQ can hold payment or personal data.
- Do not extend retention to "fix" a backlog without checking disk and the real drain rate; it buys time, not throughput.

## Rebalances and consumer churn

- A deploy, scale event, crash or long handler triggers a rebalance. Expect a brief pause and duplicates for in-flight work.
- Long processing time can exceed the session or lease timeout and cause a permanent rebalance loop: the consumer is kicked before it finishes. Shorten work, extend the lease, or lower max in-flight.
- Static membership or cooperative protocols reduce churn where the broker and client support them; confirm the versions.
- Rolling deploys interact with rebalances: drain before replacing, and check that the group is stable between replicas.

## Replay

Replay is a production change with a rate.

1. Inventory: count, age, type, schema version, error class.
2. Decide: fix and replay, transform and replay, or discard with a reason.
3. Prove idempotency before replaying effects.
4. Dry run or shadow consumer.
5. Rate limit in small batches; watch lag and downstream errors.
6. Stop condition and rollback.
7. Record what happened.

Never replay a DLQ or reset an offset at full speed to "clear" a dashboard. Require approval and a payload backup where possible.

## Upgrades

- Read the target release notes and the upgrade path; some versions require intermediate steps.
- Check client-broker compatibility and the behavior changes that affect your ack/commit code.
- Upgrade the broker before clients when the target requires it, or follow the documented order; do not guess.
- Keep a rollback: previous package, snapshot where applicable, and a tested downgrade or failover plan.
- Test in staging with the real client and a representative load.
- Schedule with a window and an owner; watch lag, errors and rebalances during and after.
- Version-dependent: Kafka 4.x is KRaft-only, and RabbitMQ 3.x to 4.x changes queue behavior. The `kafka` and `rabbitmq` families own the specifics.

## Incident recovery

| Symptom | First checks | Safe action | Destructive action requiring approval |
|---|---|---|---|
| Lag rising | publish vs consume rate, per-partition lag, consumer health, downstream latency | Scale within capacity, pause low-priority producers, fix dependency | Increasing retention or partitions without a plan |
| Age rising but depth flat | one stuck partition, poison message, consumer paused | Park the poison message, restart the stuck consumer | Purging the partition |
| Disk high | retention, message size, replicas, orphaned data | Expand disk, reduce non-critical retention, move large payloads | Deleting a topic or shrinking retention |
| DLQ growing | error class, producer version, schema mismatch | Fix the cause, pause the producer, scoped replay | Purging the DLQ |
| Duplicates after deploy | rebalance, in-flight, commit mode | Idempotency guard, lower concurrency | Resetting offsets |
| Messages missing | retention expiry, offset reset, consumer bug | Reconcile with source/outbox, replay from the source | Assuming the broker has them |

Recovery is complete only when the user-facing age is back under the SLO, no message expired during the incident, effects are reconciled, and the duplicate count is known.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Monitoring only depth | Age high while depth looks normal | Add age and per-partition lag |
| Retention expiry during backlog | Messages vanish; consume rate cannot catch up | Extend retention with disk plan, shed load, replay from source |
| Disk full | Broker errors, refused writes | Free space safely, expand, fix retention, verify no loss |
| Rebalance loop | Group never stabilizes, repeated duplicates | Reduce processing time or max in-flight, increase timeout |
| Blind replay | Duplicate effects or consumer flood | Stop, inventory, idempotency proof, rate-limited replay |
| Upgrade regression | Errors or lag after upgrade | Roll back to the previous version, read release notes |
| No runbook | Slow, improvised recovery | Write and rehearse it after the incident |

## Verification and completion criteria

```bash
# broker and client versions
kafka-topics.sh --version
rabbitmqctl version
pnpm ls <client-package>
# project checks
pnpm test
pnpm test:integration
```

Evidence:

- a dashboard or query showing age, lag per partition, rates and DLQ;
- alarm definitions with thresholds tied to an SLO;
- a capacity calculation for retention at peak throughput;
- a staged replay with a stop condition, rehearsed in non-production;
- an upgrade tested in staging with a rollback;
- an incident timeline and reconciliation for any real event.

Complete when the signals, thresholds, owners, runbook, replay controls, capacity headroom and rollback are recorded; destructive actions are gated; unrun checks are labeled.

## Related first-party skills

- `message-queues` - family model and delivery semantics.
- `message-queues-consumers` - the ack/retry behavior operations observes.
- `message-queues-design` - the contract and partitioning behind the metrics.
- `kafka` and `kafka-operations` - Kafka broker signals and tooling.
- `rabbitmq` and `rabbitmq-operations` - RabbitMQ cluster and queue operations.
- `bullmq` and `bullmq-operations` - Redis-backed job operations.
- `observability` - metrics, dashboards, alerts and traces.
- `reliability-incident-response` and `reliability-rollback` - incident command and rollback.
- `database-transactions` - reconciliation against the source of truth.

## External recommendations

None. `catalog/external-skills.yaml` has no verified messaging entry; use official broker documentation and first-party guidance. Nothing is bundled or applied.

## Sources

- Apache Kafka 4.4.0 (2026-10-22), *Documentation* - consumer lag, retention, partitions, operations. <https://kafka.apache.org/documentation/>.
- RabbitMQ 4.4.1 (2026-11-16), *Documentation* and *Release Information* - cluster, queues, streams, support windows. <https://www.rabbitmq.com/docs>, <https://www.rabbitmq.com/release-information>.
- Amazon SQS Developer Guide - visibility timeout, retention, DLQ. <https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html>.
- Enterprise Integration Patterns - message store, wire tap, channel purger. <https://www.enterpriseintegrationpatterns.com/patterns/messaging/>.

Opened 2026-12-08. See [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Monitoring and lag](references/monitoring-and-lag.md) | Choosing signals, thresholds, dashboards and capacity calculations |
| [Replay and recovery](references/replay-and-recovery.md) | Planning a replay or recovering a backlog, disk or stuck-consumer incident |
| [Upgrades and incidents](references/upgrades-and-incidents.md) | Planning a broker/client upgrade or writing a runbook and post-incident review |
| [Sources](references/sources.md) | Checking versions, URLs and unverified claims |
