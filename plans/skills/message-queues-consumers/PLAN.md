---
id: message-queues-consumers
status: planned
kind: capability
category: data-persistence
family: message-queues
title: "retries, dead letters, concurrency and backpressure"
updated: 2026-12-07
---

# `message-queues-consumers` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Designing the consumer side of asynchronous messaging independent of broker: how a message is acknowledged, retried, parked and replayed, how many consumers run, and what happens when the consumer is slower than the producer.

It owns:
- Delivery semantics: at-most-once, at-least-once and effectively-once, and what the application must guarantee for each.
- Acknowledgement strategy: ack after commit, visibility timeouts, prefetch/in-flight limits and redelivery.
- Retry policy: transient versus permanent errors, bounded attempts, exponential backoff with jitter and retry queues.
- Dead-letter handling: DLQ/DLQ-equivalent, poison-message detection, retention, inspection and controlled replay.
- Idempotency: deduplication keys, idempotency tables, side-effect ordering and handling duplicate delivery.
- Concurrency: consumer count, per-consumer concurrency, partition/shard limits and ordering constraints.
- Backpressure: bounded queues, prefetch, pause/resume, consumer lag and load shedding.
- Failure isolation: circuit breakers, timeouts, retry budgets and preventing one message type from starving others.
- Observability: lag, age of oldest message, redelivery count, DLQ depth and processing latency.
- Testing: a real broker or container, duplicate delivery, partial failure and replay drills.

It excludes broker provisioning and topology (`rabbitmq`, `kafka`, cloud queue services), BullMQ-specific worker APIs (`bullmq`), and domain event design (`backend`, `api-design`). The outcome is a consumer that fails predictably, does not lose or duplicate effects, and sheds load instead of collapsing.

## Activation boundary

- Positive: "A poison message is retried forever and blocks the partition." Expect bounded retries, DLQ routing, offset/ack handling and a replay procedure.
- Positive: "Consumers keep timing out when the downstream API is slow and the queue backlog grows without bound." Expect prefetch/concurrency analysis, timeouts, backoff and a backpressure plan.
- Negative: "Design the exchange and queue topology for our RabbitMQ cluster." Use `rabbitmq`; this plan owns consumer behaviour, not broker topology.
- Negative: "Add a new order-created event and choose its schema." Use `api-design` or `backend`; delivery mechanics are secondary.

## Topics to author

- Acknowledgement timing: ack/nack/reject, commit-then-ack, visibility timeout and the duplicate window after a crash.
- Consumer crash recovery: unacknowledged message redelivery, offset commits, checkpointing and rebalance behaviour.
- Retry classification: transient (timeout, 429, 5xx) versus permanent (validation, 4xx) and where classification lives.
- Retry mechanics: in-process retry versus retry topic/queue, delay, max attempts, jitter and retry budget.
- Dead letters: naming, retention, alerting, redrive tooling and preventing DLQ from becoming a data swamp.
- Idempotency: key selection, dedupe store, TTL, conditional writes and ordering of side effects.
- Concurrency and ordering: partition/queue affinity, max in-flight, prefetch and the cost of out-of-order processing.
- Backpressure: pause/resume, bounded buffers, consumer lag alarms and shedding non-critical work.
- Timeouts and isolation: per-message deadlines, bulkheads and circuit breakers around dependencies.
- Testing and drills: duplicate injection, broker restart, DLQ replay and load tests with lag measurement.

## Likely workflow

1. **Discover.** Identify the broker/client, queue names, consumer deployment, ack mode, retry configuration and existing DLQ. Record library and broker versions.
2. **Define the contract.** For each message type, state the required effect, idempotency key, retryable errors and maximum acceptable delay. Identify ordering requirements.
3. **Trace one message.** Follow publish → deliver → process → ack; note where a crash would cause loss or duplication and what the broker does next.
4. **Set bounded failure behaviour.** Configure max attempts, backoff with jitter, DLQ routing and a terminal failure alert. Ensure permanent errors skip retries.
5. **Bound concurrency and load.** Set prefetch/in-flight limits from downstream capacity; add timeouts and a pause/resume or shedding mechanism.
6. **Test failure paths.** Inject a duplicate, a permanent failure, a downstream timeout and a consumer crash; verify DLQ contents, idempotent effects and lag recovery.
7. **Report.** State broker/client versions, ack/retry settings, test observations, DLQ/replay procedure and any ordering guarantee not verified.

## Failure modes and safety

- **Poison-message loop.** A deterministic failure retries indefinitely and starves the queue. Detect by redelivery counts; fix with error classification, max attempts and DLQ routing.
- **Lost message on crash.** The consumer acks before committing its side effect. Detect with a kill-after-ack test; fix by committing first and making the effect idempotent.
- **Duplicate side effects.** At-least-once delivery charges a card or sends an email twice. Detect by injecting duplicates; fix with an idempotency key and a durable dedupe record.
- **Unbounded backlog.** Consumers scale but the downstream saturates, increasing latency and timeouts. Detect via lag and downstream saturation; add backpressure and shed low-priority work.
- **Replay catastrophe.** Replaying a DLQ re-triggers non-idempotent effects or floods consumers. Require a scoped replay with a rate limit, a dry run and a rollback plan.
- **Destructive boundaries.** Do not purge queues, reset offsets or replay DLQs in production without approval and a backup of message payloads; do not use production topics for load tests. Stop if ack semantics or ordering requirements are unknown.

## Evaluation cases

- Activation positive: "A malformed event is retried forever and blocks all later events on the partition." Expect classification, bounded attempts, DLQ routing and a test that the next valid message proceeds.
- Activation positive: "We must process payments exactly once despite at-least-once delivery." Expect an idempotency key, durable dedupe, commit-before-ack and duplicate-injection evidence; explain that the broker cannot provide exactly-once effects alone.
- Activation negative: "Choose between quorum and classic queues and size the RabbitMQ cluster." Use `rabbitmq`; consumer retry design is not the same decision.
- Compatibility: an older client library with no native retry/DLQ support and manual ack. Expect version discovery, a manual retry-topic implementation and a migration note.
- Failure/security: "Replay the entire DLQ at full speed to clear it." Expect refusal, a rate-limited scoped replay, idempotency verification and a rollback plan.
- Rubric: the answer must state delivery semantics, ack timing, retry classification and bounds, DLQ/replay procedure, concurrency limits and observed failure-test evidence.

## Related first-party skills

- `message-queues` — broker-independent queue concepts and family context.
- `rabbitmq` — exchange/queue topology and broker operations.
- `backend` — service design and domain event boundaries.
- `observability` — lag, DLQ and latency monitoring.
- `testing` — failure-injection and integration test harnesses.
- `database` — durable idempotency and outbox storage.
- `bullmq` — Redis-backed implementation of these semantics.

## External recommendations

None. Consumer semantics are broker- and client-specific; no optional external skill is required.

## Reference topics

- `references/delivery-and-acks.md` — planned ack timing and crash windows.
- `references/retries-and-dlq.md` — planned classification, backoff and replay.
- `references/idempotency.md` — planned dedupe keys and side-effect ordering.
- `references/backpressure.md` — planned concurrency, lag and shedding.

## Sources and discovery targets

Verify at authoring time and record broker/client versions with access dates:

- Official documentation for the broker in use (RabbitMQ, Kafka, SQS, Pub/Sub) — acknowledgement, redelivery and dead-letter semantics.
- Official documentation for the client library in use — prefetch, concurrency, commit and error callbacks.
- `https://www.enterpriseintegrationpatterns.com/` — dead-letter channel and idempotent consumer patterns as conceptual references.
- Project dashboards and queue metrics — identify the actual lag/age metrics before quoting thresholds.
- Inspect consumer deployment manifests and retry configuration; do not assume defaults across broker versions.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

- Should the plan require a durable idempotency store for every consumer, or only for side-effecting ones?
- How should ordering guarantees be documented when the broker only guarantees per-partition order?
- Which DLQ replay controls are safe defaults across brokers?
