---
name: rabbitmq
description: "Build, review and operate RabbitMQ messaging systems: exchanges, queues and bindings, AMQP concepts, queue types (classic, quorum, stream), durability, publisher confirms and consumer acknowledgements, dead-lettering, prefetch, flow control, clustering and monitoring. Use when the RabbitMQ work is broad, spans routing and reliability, or when you must select among the design, reliability and operations capabilities."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: rabbitmq
  category: data-persistence
  kind: framework
---

# RabbitMQ

## Purpose and activation

Outcome: a RabbitMQ topology and operating stance whose routing, durability and failure behaviour match the delivery requirements, plus an explicit decision about which narrower capability owns the work.

RabbitMQ is a general-purpose broker implementing AMQP 0-9-1, AMQP 1.0, MQTT and STOMP. Its routing model is exchanges, queues and bindings. It is not a log-first system like Kafka, and it does not give consumers exactly-once processing: consumers acknowledge deliveries and unacknowledged ones are redelivered after a failure. With publisher confirms, durable queues and replicated queue types, an accepted message can be made durable; without them, a broker restart can lose it.

This is the `rabbitmq` family entry point. It selects among `rabbitmq-design` (topology, routing, queue types, TTL/DLX, priority, confirms), `rabbitmq-reliability` (confirms, acks, redelivery, poison messages, quorum semantics, partitions, disaster recovery) and `rabbitmq-operations` (clustering, alarms, flow control, monitoring, upgrades, capacity). It must not require all three.

Activate when:

- a request spans routing, durability and failure handling, or the concern is not yet narrowed;
- "one order event must reach billing, email and analytics without consumers stealing each other's messages";
- "publishers report success but messages vanish after a restart";
- "a malformed message is redelivered forever and blocks the queue";
- you must decide whether a task belongs to design, reliability, operations or the broker-neutral `message-queues` family;
- a RabbitMQ major upgrade changes queue types, defaults or management behaviour.

## When not to use

| Concern | Use instead |
|---|---|
| Broker-independent delivery semantics, consumer patterns, queue theory | `message-queues` and its children |
| Exchange/routing/queue-type/durability decisions only | `rabbitmq-design` |
| Confirms, acks, retries, poison messages, quorum safety, DR | `rabbitmq-reliability` |
| Cluster, alarms, monitoring, upgrade, capacity | `rabbitmq-operations` |
| Kafka-specific design and operations | `kafka` family |
| Redis-backed job processing | `bullmq` |
| Synchronous HTTP retries, circuit breakers | `backend-resilience` |
| Metrics backend, dashboards, alert routing | `observability` |
| Application domain modelling or service boundaries | `backend` |

Do not treat RabbitMQ as a drop-in for Kafka semantics. Streams resemble a log, but ordering, offset and retention behaviour differ from Kafka partitions.

## Project discovery

Record evidence before recommending a topology:

| Area | What to find |
|---|---|
| Broker version | `rabbitmqctl version`, `rabbitmq-diagnostics status`, container image tag; 3.x versus 4.x changes queue types, defaults and removed features. |
| Cluster | Node count, vhosts, resource limits, metadata store (Khepri in 4.3+), quorum-critical nodes. |
| Topology | Exchanges and types, queues, bindings, routing keys, default exchange use, exchange-to-exchange bindings, alternate exchanges. |
| Queue types | Classic, quorum or stream per queue; group size; whether any classic mirrored queues remain. |
| Durability | Durable queues/exchanges, persistent messages, publisher confirms enabled, consumer acknowledgement mode. |
| Client libraries | Language client and version, AMQP 0-9-1 versus AMQP 1.0, connection recovery, confirm and QoS APIs. |
| Consumers | Competing consumers per queue, prefetch, single active consumer, consumer priorities, ack timeout. |
| Failure policy | Dead-letter exchange, retry topology, delivery limit, max length, TTL, poison-message handling. |
| Policies | `rabbitmqctl list_policies`, operator policies, priority conflicts, `apply-to`. |
| Workload | Publish/deliver rates, message size, backlog size, fan-out, ordering needs, peak season. |
| Monitoring | Management plugin, Prometheus plugin, alarms, queue depth and unacked metrics, log aggregation. |
| Acceptance | The delivery guarantee, latency, ordering and durability the requester will accept, and who owns residual risk. |

Read the installed version and the actual declarations. Do not assume defaults from memory or from another major version.

## Workflow

1. **Discover the broker.** Establish the version, cluster shape, vhosts, policies and queue types above. State whether the setup is 3.x or 4.x, because classic mirroring, partition strategies and defaults differ.
2. **Map the message flow.** Draw producer → exchange → binding → queue → consumer for every path. One queue per service or consumer group; confirm that routing keys express the intended fan-out and that no two services share a queue by accident.
3. **Classify the delivery requirement.** Ask: may a message be lost after the broker accepted it, may it be duplicated, and must order be preserved? The answers choose queue type, confirms, ack mode and retry design.
4. **Choose queue type deliberately.** Classic for short-lived or low-risk queues, quorum for durable replicated work, streams for large fan-out, replay or very large backlogs. Record the reason and the replication factor.
5. **Set durability end to end.** Durable exchanges and queues, persistent messages, publisher confirms for publishers that cannot lose data, and manual consumer acknowledgements. One missing layer breaks the chain.
6. **Design failure handling.** A dead-letter exchange, a bounded retry path and an inspectable dead-letter queue. Decide the delivery limit and what happens to a poison message.
7. **Bound consumption.** Set prefetch from measured processing capacity, use manual ack, and confirm redelivery after a consumer crash.
8. **Check resources and operations.** Memory/disk watermarks, flow control, monitoring coverage, backup of definitions and an upgrade path.
9. **Select the narrowest child.** Route to `rabbitmq-design`, `rabbitmq-reliability` or `rabbitmq-operations` when the work is clearly one of them; keep cross-cutting decisions here.
10. **Verify and report.** Publish with confirms, kill a consumer mid-processing, restart a node in a disposable cluster, inspect queue depth and unacked counts, replay a dead-lettered message. Report versions, topology, settings, evidence and what was not tested.

### The AMQP routing model

| Exchange type | Routing rule | Typical use |
|---|---|---|
| Direct | Exact binding-key match | Commands and per-entity events |
| Topic | Binding pattern with `.` segments; `*` = one segment, `#` = zero or more | Event hierarchies such as `orders.eu.created` |
| Fanout | Every bound queue, routing key ignored | Broadcast to independent services |
| Headers | Match on message headers | Multi-attribute routing when keys are awkward |
| Default (`""`) | Implicitly bound to every queue by queue name | Point-to-point publish to a named queue |

A binding connects an exchange to a queue, stream or another exchange. Exchanges are empty routing tables until bound. Declarations are idempotent only when the properties match; a mismatch raises `PRECONDITION_FAILED` (406).

### Family selection

| Need | Skill |
|---|---|
| Exchange/routing design, queue type, durability, TTL/DLX, priority, confirm strategy | `rabbitmq-design` |
| Ack/redelivery, poison messages, quorum semantics, partitions, backup/restore | `rabbitmq-reliability` |
| Cluster, alarms, flow control, monitoring, upgrade, capacity | `rabbitmq-operations` |
| Broker-neutral consumer/retry/backpressure concepts | `message-queues`, `message-queues-consumers` |
| Telemetry design and alerting | `observability` |

## Correctness, security and performance

**Correctness**

- Durability needs all of: durable exchange, durable queue, persistent message and publisher confirm. A restart test is the only proof.
- Publisher confirms are orthogonal to consumer acks. A confirmed publish is not a processed message.
- One queue per consumer group. Shared queues silently load-balance between services that expect every message.
- Order is only preserved within a queue and is still disturbed by requeueing, multiple consumers and priorities. Use a single active consumer or a stream when order matters.
- Declarations must match across every producer and consumer, or redeclaration fails.

**Security**

- Use least-privilege vhost permissions; the default `guest` user is restricted to localhost by default and should not be reused.
- Enable TLS for client and inter-node traffic in production, and keep the Erlang cookie secret.
- Do not put credentials or personal data in message headers, routing keys or queue names that end up in monitoring.
- Treat imported definitions as sensitive: exported user records contain password hashes.

**Performance and operations**

- A single queue replica is limited to roughly one CPU core on its hot path; scale with more queues or partitioned streams, not one giant queue.
- Quorum queues are replicated through Raft and pay a latency and disk cost; they always keep messages on disk.
- Streams are disk-I/O heavy and depend on the page cache; size disk and retention deliberately.
- Memory and disk alarms block publishing connections cluster-wide. Plan backpressure; never disable alarms to "fix" a stall.
- Monitor queue depth, unacked count, publish/deliver rates, redeliveries and alarm state, not just process liveness.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Non-durable topology | Messages vanish on restart | Durable declarations, persistent messages, confirms; prove with a restart |
| Competing consumers on one queue | Each service sees a subset of messages | One queue per service with explicit bindings |
| Unbounded prefetch | Unacked pile-up, starved peers, memory growth | Measure and set `basic.qos`; cap per consumer |
| Poison-message loop | One message redelivered forever | Bounded retries plus DLX; delivery limit on quorum queues |
| Flow-control stall | Publishers block, producers retry blindly | Handle `connection.blocked`, add backpressure and alerts |
| Confirm gap | Publisher believes a message was accepted when it was not | Correlate confirms, handle nacks/returns, outbox with dedupe |
| Quorum loss | Queue unavailable after too many nodes down | Restore quorum before writes; plan maintenance with `check_if_node_is_quorum_critical` |
| Policy conflict | Two policies with equal priority apply unpredictably | Give explicit priorities and verify effective policy |
| Unsafe cleanup | Purge/delete/reset loses data | Require approval, export definitions, inspect before draining |

Never delete queues, purge messages, change policies or reset vhosts in production without approval and a backup. Stop when the queue type, durability requirement or vhost ownership is unknown.

## Verification and completion criteria

- Broker and client versions are recorded.
- The topology is drawn and each consumer has an identifiable queue.
- Queue type and durability are justified against a loss/duplicate/order requirement.
- Publisher confirms and manual acknowledgements are demonstrated or explicitly marked unverified.
- A consumer crash produces redelivery; a poison message reaches a dead-letter path rather than looping.
- A restart test shows whether messages survive; the result is stated honestly.
- Alarm and flow-control behaviour is known and monitored.
- Definitions are exported before any risky change.
- No check is claimed to have passed unless it was run.

Complete when the requester can answer from the record: what routes where, what survives failure, what may duplicate or be lost, who is paged, and what remains untested.

## Related first-party skills

- `rabbitmq-design` — topology and routing artifact.
- `rabbitmq-reliability` — delivery guarantees and recovery.
- `rabbitmq-operations` — cluster and lifecycle.
- `message-queues` and its children (`message-queues-consumers`, `message-queues-design`, `message-queues-operations`) — broker-neutral concepts; defer to them rather than restating queue theory.
- `observability` and `observability-metrics` — telemetry design.
- `backend`, `database` and `cloud-reliability` — service boundaries, outbox storage and cluster resilience.

## External recommendations

None. RabbitMQ behaviour is defined by its official documentation and the installed broker; no optional external skill applies.

## Sources

- RabbitMQ, *Documentation* (4.4 series, accessed 2026-12-08): https://www.rabbitmq.com/docs
- RabbitMQ, *Exchanges* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/exchanges
- RabbitMQ, *Queues* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/queues
- RabbitMQ, *Consumer Acknowledgements and Publisher Confirms* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/confirms
- RabbitMQ, *Quorum Queues* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/quorum-queues
- RabbitMQ, *Streams and Superstreams* (4.4, accessed 2026-12-08): https://www.rabbitmq.com/docs/streams

Version note: the current release at the check date is RabbitMQ 4.4.1 (released 2026-11-16). 3.13 and 4.0–4.3 differ materially: classic queue mirroring was removed in 4.0, and Mnesia plus partition-handling strategies were removed in 4.3. Always discover the deployed version.

## Reference map

| File | Load when |
|---|---|
| [Topology and AMQP](references/topology.md) | Designing exchanges, bindings, routing keys or queue declarations. |
| [Reliability overview](references/reliability.md) | Deciding confirms, acknowledgements, dead-lettering or queue type. |
| [Operations overview](references/operations.md) | Working on clusters, alarms, monitoring, upgrades or capacity. |
| [Sources](references/sources.md) | Checking versions, defaults or citation detail. |
