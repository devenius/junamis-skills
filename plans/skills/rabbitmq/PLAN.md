---
id: rabbitmq
status: planned
kind: framework
category: data-persistence
family: rabbitmq
title: "Build RabbitMQ messaging systems"
updated: 2026-12-07
---

# `rabbitmq` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Designing and operating RabbitMQ messaging: exchanges, queues and bindings, publisher confirms, consumer acknowledgements, prefetch, dead-lettering and the cluster resources that keep messages durable.

This is the `rabbitmq` family entry point. It selects among `rabbitmq-design` (topology and routing), `rabbitmq-reliability` (confirms, acks, DLX, quorum queues) and `rabbitmq-operations` (clusters, memory/disk alarms, monitoring, upgrades); it must not require all three.

It owns:
- Exchange types: direct, topic, fanout, headers and the default exchange; routing-key design and binding fan-out.
- Queue types: classic, quorum and streams; durability, exclusivity, auto-delete and the tradeoffs.
- Publisher reliability: publisher confirms, mandatory/return handling, alternate exchanges and outbox integration.
- Consumer reliability: manual ack, `basic.qos` prefetch, redelivery, consumer cancel notification and poison messages.
- Dead-lettering: DLX arguments, TTL, max length, retry queues with per-message TTL and replay.
- Ordering and concurrency: single active consumer, queue affinity and the limits of global ordering.
- Flow control: memory/disk alarms, connection/queue limits, blocked publishers and backpressure.
- Operations: vhosts, permissions, policies, shovel/federation, cluster/quorum sizing and upgrades.
- Observability: queue depth, unacked messages, publish/deliver rates, redelivery and alarm states.

It excludes broker-independent consumer semantics (`message-queues-consumers`), Redis/BullMQ job processing (`bullmq`), and application domain modelling (`backend`). The outcome is a topology whose routing, durability and failure behaviour match the delivery requirements.

## Activation boundary

- Positive: "We need one order event routed to billing, email and analytics without each consumer stealing the others' messages." Expect exchange/binding design, queue-per-consumer and routing-key analysis.
- Positive: "Publishers report success but messages vanish when a node restarts." Expect durable queues, persistent messages, publisher confirms and quorum-queue analysis.
- Negative: "Implement exponential backoff and a DLQ for our SQS consumers." Use `message-queues-consumers`; RabbitMQ topology does not apply.
- Negative: "Our Redis job queue lost work after a restart." Use `bullmq` or `redis`; this plan covers RabbitMQ.

## Topics to author

- Exchange selection: direct versus topic versus fanout, binding keys and the cost of broad fan-out.
- Queue declaration: durable, exclusive, auto-delete, arguments (`x-dead-letter-exchange`, `x-message-ttl`, `x-max-length`) and declaration idempotency.
- Queue type choice: classic mirrored versus quorum queues versus streams; replication and memory tradeoffs.
- Publisher confirms: `confirm.select`, handling nacks, `mandatory` plus `basic.return`, and correlating confirms with messages.
- Outbox pattern: writing the message in the same transaction as the state change and a relay with deduplication.
- Consumer ack: manual ack/nack/reject, `requeue` semantics, prefetch (`basic.qos`) and unacked limits.
- Retry topology: per-queue retry with TTL and DLX, delayed-message plugins versus TTL queues, and max-attempt headers.
- Dead-lettering: DLX routing, DLQ retention, inspection and controlled replay.
- Flow control: memory/disk alarms, blocked connections, `connection.blocked` notifications and publisher backpressure.
- Operations: vhosts, user permissions, policies, cluster partitions, quorum queue sizing and rolling upgrades.
- Observability: `rabbitmqctl list_queues`, the management API, Prometheus plugin metrics and alarm thresholds.

## Likely workflow

1. **Discover.** Read the client library, topology declarations, connection config, policies and deployment manifests. Record RabbitMQ and client versions and whether queues are classic or quorum.
2. **Model routing.** Draw producer → exchange → binding → queue → consumer. Confirm each consumer has its own queue and that routing keys express the intended fan-out.
3. **Set durability.** Declare durable queues and persistent messages, confirm the queue type, and verify confirms are enabled for publishers that cannot lose messages.
4. **Design failure handling.** Add a DLX and retry path with bounded attempts; ensure poison messages leave the main queue and are inspectable.
5. **Bound consumption.** Set prefetch from downstream capacity, use manual ack, and confirm redelivery behaviour after a consumer crash.
6. **Verify.** Publish with confirms, kill a consumer mid-processing, restart a node in a disposable cluster, inspect queue depth/unacked counts and replay a DLQ message.
7. **Report.** State versions, topology, durability settings, observed confirm/ack behaviour, and any cluster-level property that was not tested.

## Failure modes and safety

- **Non-durable topology.** A queue or message is transient, so a restart loses work. Detect by restarting the broker in a test; fix with durable declarations, persistent messages and confirms.
- **Competing consumers on one queue.** Two services bind the same queue and steal each other's messages. Detect from consumer counts per queue; fix with one queue per service and explicit bindings.
- **Unbounded prefetch.** A consumer prefetches thousands of messages and starves peers or holds unacked work. Detect from unacked counts; set `basic.qos` from measured capacity.
- **Poison-message loop.** `requeue=true` returns a deterministic failure to the head forever. Detect by redelivery counts; fix with bounded retries and a DLX.
- **Flow-control stall.** A disk or memory alarm blocks publishers while producers retry blindly. Detect from alarm and `connection.blocked`; add backpressure and alerting, and never disable alarms to "fix" it.
- **Destructive boundaries.** Do not delete queues, purge messages, change policies or reset vhosts in production without approval and a backup; do not run cluster upgrades without a quorum/partition plan. Stop if the queue type, durability requirement or vhost ownership is unknown.

## Evaluation cases

- Activation positive: "Order events must reach three independent services exactly once per service, and a restart must not lose them." Expect fanout/topic topology, one queue per service, durable/quorum settings and confirm evidence.
- Activation positive: "A malformed message blocks the queue and is redelivered forever." Expect a DLX retry topology with bounded attempts and a test that the next message proceeds.
- Activation negative: "Our consumer needs idempotency and retry classification but we use Kafka." Use `message-queues-consumers`; RabbitMQ topology is irrelevant.
- Compatibility: a cluster on an older RabbitMQ version with classic mirrored queues and the delayed-message plugin. Expect version discovery, quorum-queue migration constraints and plugin compatibility notes.
- Failure/security: "Purge the queue and recreate it without durability to clear the backlog." Expect refusal, a scoped drain/inspection plan, and a durability-preserving alternative with rollback.
- Rubric: the answer must name broker/client versions, show the exchange/queue/binding topology, justify queue type and durability, prove confirm/ack and DLQ behaviour, and report executed checks.

## Related first-party skills

- `message-queues` — family entry point for broker-independent concepts.
- `message-queues-consumers` — retry, idempotency and backpressure semantics.
- `observability` — metrics, alarms and dashboards.
- `backend` — service boundaries and event design.
- `database` — outbox storage and transactional consistency.
- `cloud-reliability` — cluster resilience and disaster recovery.

## External recommendations

None. RabbitMQ behaviour is defined by its official documentation; no optional external skill is required.

## Reference topics

- `references/topology.md` — planned exchanges, queues, bindings and routing keys.
- `references/reliability.md` — planned confirms, acks, quorum queues and DLX.
- `references/operations.md` — planned clusters, policies, alarms and upgrades.
- `references/verification.md` — planned failure drills and metrics.

## Sources and discovery targets

Verify at authoring time and record RabbitMQ/client versions with access dates:

- `https://www.rabbitmq.com/docs/amqp-0-9-1-quickref` — exchange, queue and basic methods.
- `https://www.rabbitmq.com/docs/confirms` — publisher confirms and consumer acknowledgements.
- `https://www.rabbitmq.com/docs/dlx` — dead-letter exchanges and retry patterns.
- `https://www.rabbitmq.com/docs/quorum-queues` — quorum queue behaviour and constraints.
- `https://www.rabbitmq.com/docs/memory` and `.../disk-alarms` — flow control and alarms.
- `https://www.rabbitmq.com/docs/monitoring` — management API and Prometheus metrics.
- Inspect the client library and `rabbitmqctl status`/`list_queues` output; do not assume defaults across versions.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

- Should the family default to quorum queues, or require a durability decision per queue?
- How should delayed retries be implemented without the delayed-message plugin?
- Which cluster operations belong here versus `cloud-reliability`?
