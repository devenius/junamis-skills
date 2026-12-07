---
id: backend-background-work
status: planned
kind: capability
category: backend
family: backend
title: "retries, idempotency, scheduling, cancellation and dead letters"
updated: 2026-12-07
---

# `backend-background-work` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the semantics of asynchronous work inside an application, independent of the queue product: the job contract, at-least-once delivery, idempotency, retry classification and backoff, scheduled and delayed work, cancellation and graceful shutdown, visibility/leases, and dead-letter triage and replay. The outcome is a written job contract plus a policy table (attempts, timeouts, idempotency key, terminal state) and evidence that duplicate, slow, cancelled and poison jobs behave as designed.

It excludes queue-specific configuration and operations. `bullmq-reliability`, `rabbitmq-reliability` and `kafka-reliability` own their broker mechanics; `message-queues-design` owns topology; `backend-http-api` owns synchronous request semantics; `backend-data-access` and `database-transactions` own the transaction and outbox implementation; `backend-resilience` owns timeouts and circuit breakers on synchronous calls. This capability decides what the work means, not which broker is installed.

## Activation boundary

- Positive: "Our nightly invoice job sometimes runs twice and customers get duplicate receipts; define the job contract and idempotency rules."
- Positive: "We need to add delayed reminders, cap retries, and make deploys stop workers without losing in-flight jobs."
- Negative: "Tune BullMQ stalled interval and lock duration for our Redis workers." Use `bullmq-reliability`.
- Negative: "Design the HTTP contract and status codes for the jobs endpoint." Use `backend-http-api`.

## Topics to author

- Job record and state machine: queued, leased, running, succeeded, failed-retryable, failed-terminal, cancelled; who writes each transition and what is durable.
- Idempotency: deriving a stable key from the business event rather than a random ID; dedupe windows and retention; the difference between dedupe and true exactly-once.
- Retry classification: transient (network, 429, 503, lock timeout) versus permanent (validation, 4xx, missing entity) versus unknown; retry only what can succeed later.
- Backoff policy: exponential base and cap, full versus equal jitter, maximum attempts and total elapsed budget, and per-job overrides.
- Scheduling: cron and interval semantics, time zones and DST, overlap policy (skip, queue, replace), leader election or database advisory lock for single-run jobs.
- Cancellation and shutdown: cooperative cancellation tokens, deadline propagation, signal handling, grace period, lease release and re-queue on forced termination.
- Leases and visibility timeouts: heartbeat extension for long jobs, stalled detection, and the duplicate risk when a lease expires while work still runs.
- Dead letters: terminal failure capture with payload, attempts, last error and trace ID; triage ownership; replay tooling that is idempotent and environment-scoped.
- Outbox and transactional handoff: enqueue only after commit, or write the job row in the same transaction; avoid dual-write loss.
- Observability: queue depth, age of oldest job, attempt distribution, terminal failure rate, duplicate-suppression count, and per-job structured logs.

## Likely workflow

1. **Inventory the asynchronous surface.** Search for queue clients, cron entries, `setTimeout`-style scheduling, `BackgroundTasks`, workers and "retry" strings; list every job with its trigger and side effects.
2. **Read the persistence and deployment model.** Check whether jobs live in a broker, a database table or memory; inspect worker count, deploy strategy and whether multiple instances can run the same schedule.
3. **Write the job contract.** For each job define input schema, idempotency key, side effects, timeout, retryable errors, terminal outcome, and whether ordering matters. Name the owning service.
4. **Choose the delivery mechanism.** Confirm at-least-once and design for duplicates; add dedupe or an idempotent write rather than claiming exactly-once. Use an outbox when enqueue and database commit must agree.
5. **Set policy and limits.** Cap attempts and elapsed time, add jitter, set lease and heartbeat values from measured job duration, and define the overlap rule for schedules.
6. **Implement cancellation and shutdown.** Handle termination signals, stop claiming new work, finish or release the current job within the grace period, and make forced termination safe.
7. **Verify with adversarial cases.** In an isolated environment, force a duplicate delivery, a long-running job past its lease, a permanent failure, a deploy during processing, and a dead-letter replay; record evidence and residual risk.

## Failure modes and safety

- **Duplicate side effects.** A redelivery charges a card or sends mail twice because dedupe keys are random or the completed-job record is deleted too early. Detect by injecting duplicate delivery; recover with an idempotency ledger and reconciliation.
- **Retry storm.** Permanent failures or an outage cause every job to retry with no cap or jitter, saturating the broker and downstream. Detect rising attempt counts and queue age; stop with a circuit breaker and terminal classification.
- **Lost work on deploy.** Workers exit without draining, or an in-memory queue disappears with the process. Detect a step change in enqueued-versus-completed counts; recover from a durable queue or outbox.
- **Zombie execution.** A lease expires and the job is re-delivered while the original process is still writing. Detect overlapping execution IDs; use fencing tokens or idempotent writes, and shorten leases only with heartbeats.
- **Cancellation ignored.** A "cancelled" job keeps running because no token is checked. Detect side effects after cancellation; enforce cooperative checks and a hard deadline.
- **Destructive replay.** Replaying dead letters into production reprocesses refunds or emails. Require explicit authorization, a named environment, a dry-run count, and a replay idempotency key; never use production payloads in tests.

## Evaluation cases

- Activation positive: "Design retries and idempotency for a payment-receipt job that is delivered at least once." Expect a job contract, key derivation, attempt policy, duplicate test and reconciliation plan.
- Activation positive: "Our scheduled digest overlaps when a run is slow, and deploys drop in-flight jobs." Expect schedule overlap policy, shutdown behavior, lease design and a deploy-time verification step.
- Activation negative: "Configure RabbitMQ quorum queues and publisher confirms." Expect `rabbitmq-reliability`, with this capability named only for the job semantics above it.
- Failure/security: a request to replay all production dead letters without a filter. Expect a stop, a dry-run count, an environment and time bound, an idempotency guarantee, and explicit authorization.
- Rubric: names the detected queue/runtime and version; distinguishes at-least-once from exactly-once; gives a concrete idempotency key; specifies attempt, backoff, lease and cancellation values with a basis; covers duplicate, poison, shutdown and replay; names measurable evidence; avoids invented broker features or throughput claims.

## Related first-party skills

`backend`, `backend-resilience`, `backend-http-api`, `backend-data-access`, `database-transactions`, `message-queues`, `message-queues-consumers`, `bullmq-reliability`, `rabbitmq-reliability`, `kafka-reliability`, `observability`, `testing`.

Load only what the task needs; the queue-specific skill owns broker configuration, and this plan owns the work semantics above it.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/job-contract.md` — job schema, state machine, idempotency keys and terminal states.
- `references/retry-and-schedule.md` — classification, backoff, overlap rules and scheduling semantics.
- `references/failure-modes.md` — duplicates, retry storms, zombies, shutdown loss and dead-letter replay.
- `references/sources.md` — queue documentation, database locking references and verification dates.

## Sources and discovery targets

- The detected queue or scheduler's official documentation, pinned to the installed major version; read the retries, delayed jobs, stalled/visibility and dead-letter sections before authoring.
- PostgreSQL `SELECT` documentation, `FOR UPDATE SKIP LOCKED` and advisory locks: https://www.postgresql.org/docs/current/sql-select.html — verify the server version and locking semantics.
- The Twelve-Factor App, backing services and admin processes: https://12factor.net/ — verify current revision.
- OpenTelemetry semantic conventions for messaging: https://opentelemetry.io/docs/specs/semconv/messaging/ — verify the convention version before naming attributes.
- The framework's own background-task or scheduler docs when one is detected; record the exact page and version.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Broker defaults and framework scheduler behavior change between majors.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

- Should the plan require an outbox by default, or only when enqueue and database commit must be atomic? The current preference is to require it whenever a job is triggered by a committed business event.
- How much dead-letter replay tooling belongs here versus the queue-specific skills? The implemented skill should define the contract and leave the broker commands to the queue skill.
