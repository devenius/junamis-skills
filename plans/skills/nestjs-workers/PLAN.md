---
id: nestjs-workers
status: planned
kind: capability
category: backend
family: nestjs
title: "queues, scheduled jobs, events and graceful shutdown"
updated: 2026-12-07
---

# `nestjs-workers` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own work that runs outside the request path in NestJS: queue producers and consumers, scheduled tasks, interval/timeout jobs, in-process events, outbox publication, retry and dead-letter behavior, worker process lifecycle and graceful shutdown. This capability answers "what executes this work, how many times may it run, and what happens when it fails or the process stops?"

It must discover the broker, integration package and delivery semantics. NestJS supports Bull/BullMQ, Redis, RabbitMQ, Kafka, NATS, MQTT and other microservice transports; `@nestjs/schedule` and `@nestjs/event-emitter` are separate choices. The capability must not assume BullMQ, Redis or a single worker process.

## Activation boundary

- Positive: "Send an email after checkout without blocking the HTTP response, and do not send it twice on retry."
- Positive: "Our NestJS cron runs on every replica and charges customers three times."
- Positive: "Configure a dead-letter queue and a maximum retry count for failed jobs."
- Positive: "The app drops in-flight jobs on deploy; we need graceful shutdown."
- Negative: "Design broker delivery guarantees and partitioning" — `message-queues-design`; only the NestJS consumer adaptation belongs here.
- Negative: "Add a request timeout to this controller" — `nestjs-deployment`/`backend-resilience`.
- Negative: "Schedule OS-level backups" — infrastructure tooling, not an application worker.

## Topics to author

- Discovery: queue/broker library and version (`@nestjs/bullmq`, `@nestjs/bull`, `@nestjs/microservices` transport, custom client), broker version, worker topology, scheduler package, event emitter, deployment replicas and process manager.
- Producer/consumer boundaries: enqueue after commit, transactional outbox, idempotency keys, payload versioning, and why publishing before a database commit can lose or duplicate work.
- Delivery semantics: at-most-once/at-least-once, retries with backoff, visibility timeout, acknowledgement, dead-letter queues and poison messages. State the broker's actual guarantee rather than assuming exactly-once.
- Idempotency: deduplication keys, unique constraints, processed-message tables, idempotent state transitions, and side effects that cannot be repeated (payments, email, webhooks).
- Scheduling: `@Cron`, `@Interval`, `@Timeout`, time zones, distributed locks, leader election, overlap prevention, missed-run behavior and clock skew. A cron in every replica is a common production bug.
- Events: `@nestjs/event-emitter` is in-process and non-durable; when a domain event must survive a crash or reach another service, use a durable broker/outbox.
- Microservice transports: message versus event patterns, request/response acknowledgement, serialization, headers/metadata, retries and transport-specific error behavior.
- Concurrency and backpressure: worker concurrency, prefetch, rate limits, per-tenant fairness, queue depth, pause/resume and shedding load.
- Graceful shutdown: `enableShutdownHooks()`, `OnApplicationShutdown`, stopping consumers before closing the broker/database, drain deadlines, forced termination and Kubernetes termination grace.
- Observability: correlation IDs across producer/consumer, job/attempt IDs, queue depth, latency, failure and DLQ metrics, structured logs without payload secrets.
- Testing: unit tests for handlers, integration tests with a real broker/container, time control for schedules, retry/DLQ tests and shutdown tests.

## Likely workflow

1. **Discover the work system.** Read the queue/schedule/event modules and deployment manifests. Record broker, transport, integration package, worker count, replica count, shutdown configuration and existing retry policy.
2. **Classify the work.** Decide whether it is request-bound background work, a durable job, a periodic task, an in-process notification or a cross-service event. This determines the mechanism and the guarantee.
3. **Define the contract.** Specify payload schema/version, idempotency key, expected side effects, retryable versus terminal errors, timeout, maximum attempts and DLQ handling.
4. **Implement the boundary.** Enqueue only after the relevant transaction commits, or use an outbox. Keep the handler small, validate the payload, and make each side effect idempotent or explicitly compensated.
5. **Control execution.** Set concurrency, retry/backoff, scheduling leadership and overlap policy. Ensure a second replica cannot duplicate a scheduled job.
6. **Wire shutdown and verify.** Register shutdown hooks, stop intake, drain or requeue in-flight work within a deadline, then close resources. Test duplicate delivery, terminal failure, DLQ and termination during processing.

## Failure modes and safety

- Enqueuing inside a transaction that later rolls back, or committing and then failing to enqueue, leaving no job.
- Assuming exactly-once delivery. Retries and visibility timeouts can duplicate handlers.
- Non-idempotent side effects: charging a card, sending email or calling a webhook on every attempt.
- Infinite retries with no backoff, no maximum and no DLQ; poison messages blocking a queue.
- A cron in every replica, overlapping runs, or a missed run silently skipped.
- Using `@nestjs/event-emitter` for work that must survive a process crash or reach another service.
- Consumers acknowledging before the work is durable, or after a timeout that has already redelivered the message.
- Shutdown that closes the database before consumers stop, or exits before in-flight work drains.
- Unbounded concurrency exhausting the pool or a downstream rate limit; per-tenant starvation.
- Logging full payloads containing personal data, tokens or payment details.
- Running production workers against a development broker because configuration is not validated.

## Evaluation cases

Proposed cases for the future `evaluations/nestjs-workers/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "After an order commits, publish an event and send a confirmation email; retries must not duplicate the email." Expect commit-then-enqueue or outbox, idempotency design, retry/DLQ policy and a duplicate-delivery test.
- Activation positive: "Our nightly cleanup cron runs once per pod." Expect discovery of replicas, a distributed lock/leader election or a single scheduler deployment, overlap protection and observability.
- Activation positive: "We need graceful shutdown for BullMQ workers on Kubernetes." Expect consumer pause/close, drain deadline, hook ordering and a termination test.
- Activation negative: "Choose between Kafka and RabbitMQ for this domain." Expect `message-queues-design`, with NestJS integration only after the broker is chosen.
- Activation negative: "The endpoint is slow because it queries 500 rows" — `nestjs-persistence`/`database-performance`.
- Compatibility: a project using `@nestjs/bull` (not BullMQ), a non-Redis transport, or an older `@nestjs/schedule` version. Expect adaptation and explicit version checks.
- Failure/security: a handler that sends email before acknowledging but has no idempotency key, or a retry policy that repeats a payment capture indefinitely. Expect a stop and a safe idempotent/terminal-failure design.
- Rubric: the answer must name the actual broker/transport, state the delivery guarantee and idempotency mechanism, define retry/DLQ behavior, address multi-replica scheduling, include shutdown ordering and a concrete failure test. No invented throughput or delivery claim.

## Related first-party skills

- `nestjs` — family entry point and discovery.
- `nestjs-architecture` — module/provider structure for producers, consumers and schedulers.
- `nestjs-persistence` — commit boundaries, outbox and idempotency storage.
- `nestjs-deployment` — process signals, replicas, health and shutdown deadlines.
- `nestjs-testing` — test modules and broker integration tests.
- `message-queues`/`message-queues-design` — broker choice, delivery guarantees and topology.
- `message-queues-consumers` — consumer reliability, retries and DLQ patterns.
- `message-queues-operations` — monitoring, replay and operational safety.
- `bullmq`/`bullmq-jobs`/`bullmq-reliability` — only when BullMQ is the installed queue.
- `backend-background-work` — framework-neutral retries, idempotency, scheduling and cancellation.
- `backend-resilience` — timeouts, backoff and graceful degradation.
- `observability`/`observability-logging`/`observability-metrics` — queue telemetry and correlation.
- `testing-integration` — broker-backed test strategy.

Do not duplicate broker design here; this capability owns the NestJS execution and lifecycle adaptation.

## External recommendations

None. Use the official NestJS queues, task-scheduling, events and microservices documentation plus the broker/integration package documentation at the installed version. The optional `nestjs-community` family recommendation is not required.

## Reference topics

- `references/delivery-and-idempotency.md` — guarantee matrix, idempotency patterns, outbox and duplicate side effects.
- `references/scheduling.md` — cron/interval/timeout, distributed leadership and overlap control.
- `references/shutdown.md` — hook ordering, drain deadlines and termination behavior.
- `references/testing-and-observability.md` — broker tests, time control and queue metrics.
- `references/sources.md` — official pages and version fields.

## Sources and discovery targets

- `https://docs.nestjs.com/techniques/queues` — Bull/BullMQ integration; verify which package and version the project uses.
- `https://docs.nestjs.com/techniques/task-scheduling` — cron, interval and timeout decorators; verify distributed-scheduling limitations.
- `https://docs.nestjs.com/techniques/events` — in-process event emitter and its durability limits.
- `https://docs.nestjs.com/techniques/microservices` — transport options, message/event patterns and acknowledgements.
- `https://docs.nestjs.com/fundamentals/lifecycle-events` — shutdown hooks and ordering.
- The installed broker's official documentation (BullMQ, RabbitMQ, Kafka, NATS or other) — record version and exact semantics.
- `https://github.com/nestjs/nest` — release notes for integration packages.

Do not claim a delivery guarantee or API that the installed package and broker do not provide.

## Legacy knowledge to preserve

`library/skills/nestjs/SKILL.md` (v1.2.0) does not cover workers. Preserve its general lifecycle and test-isolation discipline: do not run production side effects in tests, and do not claim a worker behavior that was not exercised. Add the worker-specific guidance the legacy lacked.

## Open questions

None blocking. During implementation, decide whether to include a reference outbox schema or describe only the pattern; avoid presenting one schema as universal across databases.
