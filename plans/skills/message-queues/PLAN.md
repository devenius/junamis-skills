---
id: message-queues
status: planned
kind: domain
category: data-persistence
family: message-queues
title: "Build reliable asynchronous messaging"
updated: 2026-12-07
---

# `message-queues` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The domain entry point for asynchronous messaging: how a producer hands work to a broker, how a consumer acknowledges it, and how the system behaves when either side fails. It covers delivery semantics, ordering, retries, dead letters, backlog control and the transactional boundary between a database and a queue.

It owns:
- Broker model selection: queue versus topic versus stream, point-to-point versus publish/subscribe, consumer groups, partitions and the operational consequences of each.
- Delivery guarantees: at-most-once, at-least-once and effectively-once; where duplicates are possible and why idempotency is mandatory.
- Acknowledgment mechanics: ack/nack, visibility timeout, prefetch/QoS, heartbeat, session locks and redelivery behaviour.
- Retry design: bounded retries, exponential backoff with jitter, retry topics/queues, poison-message detection and dead-letter queues.
- Ordering: per-key ordering, partition keys, FIFO guarantees, concurrency versus order and the cost of global ordering.
- Backpressure: queue depth, consumer lag, throughput versus latency, scale-out signals, and load shedding.
- Transactional messaging: the outbox pattern, dual-write failure, relay/publisher confirmation and deduplication.
- Message contracts: schema, versioning, compatibility, serialization format, headers and correlation/causation ids.
- Observability: age of oldest message, delivery attempts, DLQ depth, consumer lag, trace propagation and alert thresholds.
- Broker operations at entry level: retention, max message size, throughput quotas, encryption and access control.

It excludes queue topology and capacity design (`message-queues-design`), handler implementation details (`message-queues-consumers`), and production runbooks, upgrades and incident response (`message-queues-operations`). The outcome is a messaging path with explicit delivery semantics, bounded failure behaviour and evidence that duplicates, outages and poison messages are handled.

## Activation boundary

- Positive: "A payment event is occasionally processed twice after a consumer timeout; make the handler safe and prove it." Expect acknowledgment analysis, idempotency key design and a redelivery test.
- Positive: "Messages pile up during a traffic spike and the queue eventually drops them." Expect retention/backlog analysis, backpressure and scaling signals, and a DLQ or shed strategy.
- Positive: "We write an order to Postgres and publish to SQS in the same request; sometimes only one happens." Expect outbox analysis, relay design and duplicate suppression.
- Adjacent negative: "Size the Kafka partitions and choose replication factor for the next year's volume." Use `message-queues-design`.
- Adjacent negative: "The consumer's deserializer rejects old schema versions." Use `message-queues-consumers` for handler compatibility.
- Non-activation: "The broker cluster is degraded and we need to fail over." Use `message-queues-operations`; this plan defines application-level reliability, not cluster recovery.

## Topics to author

- Semantics vocabulary: producer, consumer, queue, topic, partition, offset, consumer group, ack, nack, visibility timeout, redelivery and dead letter.
- At-least-once consequences: duplicate delivery windows, consumer crash after side effect, broker timeout before ack, and idempotency keys scoped per message.
- Acknowledgment timing: ack after commit versus before, auto-ack hazards, batch ack partial failure, and manual ack in each broker's client.
- Retry topology: in-process retry versus retry queue with delay, attempt headers, max attempts, and DLQ replay procedures.
- Ordering: FIFO queues and message groups, Kafka partition keys, head-of-line blocking, and whether the business rule truly needs global order.
- Backpressure: prefetch limits, concurrency caps, queue-depth alarms, consumer autoscaling on lag, and rejecting work at the edge.
- Outbox pattern: transactional write of event row, relay polling or CDC, publisher confirms, cleanup/retention, and idempotent consumers.
- Idempotency: deduplication table with TTL, natural keys, conditional writes, and handling concurrent duplicates.
- Contract evolution: schema registry or versioned envelope, additive fields, unknown-field tolerance, and poison messages from incompatible payloads.
- Observability: age of oldest message, lag by partition, retry counts, DLQ rate, end-to-end latency and correlation ids across async hops.

## Likely workflow

1. **Discover.** Identify the broker and client library versions, queue/topic configuration, producer and consumer code, ack mode, retry settings, DLQ policy and current lag/depth metrics.
2. **State the guarantee.** Write down the required delivery semantics and ordering scope for the message; verify the broker configuration actually provides them.
3. **Trace a message.** Follow one event from producer through broker to handler and side effect, noting every point where a crash or timeout can duplicate or lose work.
4. **Design idempotency.** Choose a stable message identity and a deduplication mechanism; make the side effect conditional on first processing.
5. **Bound failure.** Add retry limits, backoff, DLQ routing and an alert; define what a human does with a dead letter.
6. **Verify.** Inject consumer failure before and after ack, replay a duplicate, publish an incompatible payload and observe DLQ and metrics. Test backlog behaviour with a controlled burst in a non-production environment.
7. **Report.** State the observed semantics, idempotency and retention windows, evidence from failure injection, and residual risks such as poison messages or broker quotas.

## Failure modes and safety

- **Lost message on early ack.** The consumer acks before the database commit and crashes; work disappears. Detection: kill the process between ack and commit; recovery: ack after commit or use the outbox.
- **Duplicate side effect.** At-least-once redelivery charges a card or sends mail twice. Detection: force visibility timeout and redelivery; recovery: idempotency key with a unique constraint and stored result.
- **Poison message loop.** A malformed message retries indefinitely ahead of healthy work. Detection: attempt counts and queue age; recovery: max attempts, DLQ, alerting and a replay tool.
- **Unbounded backlog.** Producers outpace consumers and retention expires messages. Detection: age of oldest message and lag trend; recovery: scale consumers, shed load, extend retention only with capacity justification.
- **Outbox relay gaps.** The relay publishes but does not mark the row, or marks before publish confirms. Detection: duplicate and missing-event reconciliation; recovery: publisher confirms plus idempotent consumers and a reconciliation job.
- **Safety boundaries.** Replaying a DLQ can repeat financial or notification effects; require a dry run and idempotency proof. Purging a queue, changing retention or deleting a topic destroys data and needs explicit approval, a backup where available and a documented rollback.

## Evaluation cases

- Activation positive: "A consumer crashes after charging but before ack; make the flow safe." Expect ack-timing analysis, an idempotency key with a unique constraint, and a failure-injection test.
- Activation positive: "Publish order events reliably without a distributed transaction." Expect an outbox table, relay with publisher confirms, cleanup and duplicate suppression.
- Adjacent negative: "Choose between Kafka and SQS for a new high-volume telemetry pipeline." Expect routing to `message-queues-design`.
- Failure/security: "Purge the DLQ so the dashboard returns to zero." Expect a refusal, an inventory of dead letters, a replay/fix decision and a retention-safe alternative.
- Rubric: the answer must name the broker, client version, ack mode, retry and DLQ configuration inspected; state the actual guarantee; show failure-injection evidence; avoid claiming exactly-once unless demonstrated; and define an observable completion check such as DLQ depth zero with no duplicate side effects.

## Related first-party skills

`backend`, `observability`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper message-queues techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- `https://www.rabbitmq.com/docs` — queues, acknowledgements, publisher confirms, dead lettering and consumer prefetch; confirm the installed broker version.
- `https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/` — visibility timeout, at-least-once delivery, FIFO queues, DLQ and retention.
- `https://kafka.apache.org/documentation/` — topics, partitions, consumer groups, offsets and delivery semantics for the installed version.
- `https://www.enterpriseintegrationpatterns.com/patterns/messaging/` — messaging patterns including idempotent receiver and dead letter channel.
- `https://microservices.io/patterns/data/transactional-outbox.html` — outbox pattern description; treat as secondary and verify against broker and database documentation.
- Chosen client library documentation for ack/nack, prefetch and error handling.
- Local discovery: broker version, queue/topic definitions, consumer configuration, metrics dashboards, and a sampled message envelope.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
