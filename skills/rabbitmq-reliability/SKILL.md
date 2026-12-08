---
name: rabbitmq-reliability
description: "Make RabbitMQ delivery safe and recoverable: publisher confirms and returns, consumer acknowledgements and prefetch, automatic redelivery, poison-message handling and delivery limits, quorum queue data safety, network-partition behaviour, and disaster recovery with definitions export/import. Use when messages are lost, duplicated, redelivered forever, or a cluster must recover."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: rabbitmq
  category: data-persistence
  kind: capability
---

# RabbitMQ reliability

## Purpose and activation

Outcome: a delivery contract that states what can be lost, duplicated or reordered, backs it with confirms and acknowledgements, bounds retries, and includes a tested backup and recovery path.

This capability owns runtime delivery guarantees: publisher confirms and returned messages, consumer ack/nack/reject and prefetch, automatic requeue and redelivery, poison-message handling, quorum queue safety, partition effects and disaster recovery. Topology and queue-type selection belong to `rabbitmq-design`; cluster operation belongs to `rabbitmq-operations`; broker-neutral retry and idempotency theory belongs to `message-queues-consumers`.

Activate when:

- messages vanish after a restart or a node failure;
- consumers redeliver the same message forever or lose unacked work;
- a poison message blocks a queue;
- you must choose between `basic.nack` and `basic.reject`, or tune prefetch;
- a network partition or lost quorum made a queue unavailable;
- you need a definitions backup, restore or migration plan.

## When not to use

| Concern | Use instead |
|---|---|
| Broad RabbitMQ work | `rabbitmq` |
| Exchange/routing/queue-type/durability design | `rabbitmq-design` |
| Cluster membership, alarms, monitoring, upgrades | `rabbitmq-operations` |
| Broker-neutral retry classification and idempotency | `message-queues-consumers` |
| Kafka consumer groups and offsets | `kafka-reliability` |
| Application transaction and outbox mechanics | `database-transactions`, `backend-resilience` |
| Secrets used by clients | `security-secrets` |

## Project discovery

| Area | What to find |
|---|---|
| Version | Broker and client versions; 3.x versus 4.x changes requeue, delivery-limit and partition behaviour. |
| Publish path | Confirm mode, mandatory flag, return handler, nack handler, outbox or retry buffer. |
| Consume path | Auto versus manual ack, prefetch (channel or consumer), concurrency, processing timeout. |
| Queue type | Classic, quorum or stream; group size; delivery limit; dead-letter strategy. |
| DLX/retry | Dead-letter exchange, retry queues, TTL, max attempts, final queue, replay procedure. |
| Redelivery | `redelivered` flag, `x-delivery-count` / `x-acquired-count`, `x-death` history. |
| Consumer timeout | `consumer_timeout` value (default 30 minutes) and long-running handlers. |
| Cluster | Nodes, quorum-critical state, partition history, replica sync. |
| Backup | Definitions export location and cadence, data-directory backup, restore procedure, RPO/RTO. |
| Evidence | Logs, unacked counts, redelivery counts, incident notes, restart tests. |
| Acceptance | Loss/duplicate tolerance per message class; who accepts residual risk. |

## Workflow

1. **Classify each message class.** Must not lose, may duplicate, must preserve order, or best effort. The contract drives every later choice.
2. **Close the publish gap.** Enable confirms, set mandatory where unroutable messages matter, handle `basic.return` and `basic.nack`, and correlate confirms to messages. For must-not-lose data, publish from a transactional outbox with deduplication.
3. **Choose durable storage.** Durable queue plus persistent message, or a quorum queue, with the exchange durable. Prove it with a restart.
4. **Consume safely.** Manual ack after the side effect commits, bounded prefetch sized to capacity, idempotent processing keyed by message id.
5. **Bound failure.** On transient failure, nack/requeue with delay or use quorum delayed retry; on permanent failure, reject without requeue to the DLX. Set a delivery limit and an inspectable final queue.
6. **Handle poison messages.** Detect repeated delivery via `x-delivery-count`/`x-death`, move to a parking queue, alert, and provide a controlled replay.
7. **Plan for partitions and quorum loss.** Know that unacked messages are requeued, confirms may be nacked, and a minority side cannot serve quorum queues. Never force-forget a node that may hold needed data.
8. **Prepare disaster recovery.** Export definitions regularly and before changes; back up the data directory; document a restore into a fresh cluster and the RPO/RTO.
9. **Drill it.** Kill a consumer mid-processing, restart a node in a disposable cluster, exceed the delivery limit, restore definitions into a test vhost.
10. **Report.** State the guarantee per class, evidence, what was not tested and the residual risk.

### Ack decision table

| Situation | Call | Requeue |
|---|---|---|
| Processed and side effect committed | `basic.ack` | n/a |
| Transient failure, retry later | `basic.nack` or `basic.reject` | true (with delay) |
| Permanent failure or exhausted retries | `basic.reject` | false (to DLX) |
| Batch of deliveries | `basic.nack` with `multiple` | as above |

For quorum queues, `basic.reject` increments the delivery count but `basic.nack` does not (4.3+). Relying on nack for the delivery limit will loop forever.

## Correctness, security and performance

**Correctness**

- Confirms and acks are independent. A confirmed publish can still be lost by an auto-ack consumer.
- Ack on the same channel as the delivery; acking twice or on another channel closes the channel.
- Prefetch `0` means unlimited; high prefetch increases broker memory and redelivery on crash.
- Unacked messages are requeued when the channel or connection closes.
- Quorum queues: confirms wait for a quorum of replicas; unacked messages requeue on leader change.
- Delivery limit defaults to 20 for quorum queues since 4.0; exceeding it drops or dead-letters.
- Dead-letter republishing is at-most-once by default; quorum queues can use at-least-once with `overflow: reject-publish`.
- A missing DLX silently drops messages.

**Security**

- Tenant and vhost isolation for queues and definitions.
- TLS for client and node traffic; protect the Erlang cookie.
- Definitions files include password hashes; guard and rotate them.
- Do not log message bodies that may contain personal or payment data.

**Performance and operations**

- Prefetch 100–300 is a common starting range; quorum caps at 2000 and rejects global QoS.
- Batch confirms for throughput instead of syncing per message.
- Avoid per-message TTL in a shared retry queue (head-of-line expiry).
- Large backlogs raise memory and recovery time; use streams for huge backlogs.
- Alert on unacked growth, redelivery rate and DLQ depth.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Missing confirm handling | Silent loss on node failure | Enable confirms, handle nack/return, outbox |
| Auto-ack consumer crash | Messages lost after delivery | Manual ack after processing |
| Double ack | Channel closed with unknown delivery tag | Ack once, track tags, use idempotent wrapper |
| Poison loop | Same message redelivered forever | Delivery limit, `basic.reject`, DLX, parking queue |
| Requeue storm | CPU/network spike from immediate requeue | Delayed retry, backoff, bounded attempts |
| Nack used for retry on quorum | Delivery count never rises | Use `basic.reject` or delayed retry |
| Unacked pile-up | Memory growth, consumer starved | Cap prefetch, fix slow processing, add consumers |
| Quorum loss | Queue unavailable | Restore nodes first; do not force-forget |
| Partition | Leader election, redeliveries, nacked confirms | Restore connectivity; let Raft catch up |
| Lost definitions | Cannot rebuild topology after disaster | Regular export, versioned backup, tested restore |
| DLX missing | Dead-lettered messages vanish | Declare and bind DLX; monitor |

Stop when data loss is possible and the cause is unclear. Preserve logs and state before any destructive step.

## Verification and completion criteria

- The guarantee per message class is written down.
- Restart test shows whether messages survive; result stated honestly.
- Consumer crash produces redelivery; a poison message reaches a parking queue.
- Confirms and ack handling are exercised or marked unverified.
- Delivery limit and DLX are configured and tested.
- Definitions export and a restore into a test vhost succeed.
- RPO/RTO are documented.
- Unacked, redelivery and DLQ metrics are monitored.

Complete when the requester can answer: what is guaranteed, what may duplicate or be lost, how retries terminate, how the cluster recovers, and what remains untested.

## Related first-party skills

- `rabbitmq` — family entry.
- `rabbitmq-design` and `rabbitmq-operations` — topology and cluster lifecycle.
- `message-queues` and `message-queues-consumers` — broker-neutral delivery, retry and idempotency.
- `database-transactions` and `backend-resilience` — outbox, transactions and retry mechanics.
- `observability-metrics` and `reliability-incident-response` — metrics and active incidents.
- `cloud-reliability` and `devops-deployment` — resilience and deployment.

## External recommendations

None. RabbitMQ delivery guarantees are defined by its official documentation and the deployed version; no optional external skill applies.

## Sources

- RabbitMQ, *Consumer Acknowledgements and Publisher Confirms* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/confirms
- RabbitMQ, *Quorum Queues* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/quorum-queues
- RabbitMQ, *Dead Letter Exchanges* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/dlx
- RabbitMQ, *Consumers* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/consumers
- RabbitMQ, *Network Partitions* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/partitions
- RabbitMQ, *Definitions* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/definitions
- RabbitMQ, *Backup and Restore* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/backup

Version note: current release checked 2026-12-08 is RabbitMQ 4.4.1 (2026-11-16). Requeue counting, delivery limits and partition behaviour differ across 3.x, 4.0–4.2 and 4.3+. Discover the deployed version.

## Reference map

| File | Load when |
|---|---|
| [Confirms and acknowledgements](references/confirms-and-acks.md) | Designing publish/consume confirmation or prefetch. |
| [Poison messages and retries](references/poison-and-retries.md) | Messages loop, retries must be bounded, or a DLQ needs replay. |
| [Quorum semantics and partitions](references/quorum-and-partitions.md) | Reasoning about replication, quorum loss or a network split. |
| [Disaster recovery](references/disaster-recovery.md) | Backing up, restoring or migrating a cluster. |
| [Sources](references/sources.md) | Checking versions, defaults or citations. |
