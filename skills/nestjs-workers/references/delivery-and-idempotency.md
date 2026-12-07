# Delivery, handoff and idempotency

## When to load this reference

Load when choosing what guarantee a NestJS mechanism actually provides, deciding whether to enqueue after commit or use an outbox, designing an idempotency key and dedupe retention, or handling duplicate side effects, retries and dead letters. Framework-neutral job semantics and retry classification live in `backend-background-work`; this reference maps them to NestJS packages and broker behavior.

## Guarantee matrix

| Mechanism | Delivery | Duplicates | Lost work | Durable across restart |
|---|---|---|---|---|
| `@nestjs/event-emitter` | In-process call | Caller can re-run | Process crash, unhandled error | No |
| BullMQ (`@nestjs/bullmq`) | At-least-once while the job is retained | Retry, stalled recovery, crash after side effect | Broker loss, premature removal | Yes, in the broker |
| Bull (`@nestjs/bull`) | At-least-once while retained | Same, with older semantics | Same | Yes, but Bull is in maintenance mode |
| Microservice `emit()` | Transport-dependent, often at-most-once | Transport redelivery | Transport-dependent | Depends on broker persistence |
| Microservice `send()` | Request/response | Retried request | No response, connection closed | Only if the transport persists |
| Transactional outbox | At-least-once after commit | Relay retry | Undrained outbox, retention | Yes, in the database |

"At-least-once" is a property of the path, not a promise that every handler runs once. Dedupe suppresses a repeated effect inside a retention window; it does not create exactly-once delivery.

## BullMQ mapping

| Concern | NestJS/BullMQ mechanism | Default and caution |
|---|---|---|
| Add a job | `@InjectQueue('name') queue.add(name, data, opts)` | Data must be serializable; name selects the handler branch |
| Retry | `attempts` plus `backoff` in job options or `defaultJobOptions` | Without `attempts`, a failed job is not retried; without backoff it retries immediately |
| Backoff | `{ type: 'fixed' \| 'exponential', delay, jitter }` | Exponential is `2^(attempts-1) * delay`; jitter is 0–1 |
| Dedupe key | `jobId` | A job with an existing ID is not added; retention and completion change the window |
| Retention | `removeOnComplete`, `removeOnFail` | Defaults keep completed and failed jobs; removing early loses evidence and dedupe |
| Scheduling | `queue.upsertJobScheduler(id, repeat, template)` | BullMQ no longer accepts `repeat` in `Queue.add()` |
| Concurrency | Worker/processor concurrency | Per-process concurrency multiplies across replicas; rate limits are separate |
| Failure terminal | Failed set / DLQ pattern | No automatic separate DLQ unless you build one |
| Shutdown | `worker.close()` | TypeScript waits for active jobs with no built-in timeout; impose your own deadline |

`@nestjs/bullmq` processors extend `WorkerHost` and implement `process(job)`. BullMQ does not support `@Process('name')`; branch on `job.name` inside `process`. Worker and queue events use `@OnWorkerEvent` and `@OnQueueEvent`; they are observability hooks, not a transaction boundary.

## Handoff: commit first or outbox

| Pattern | Correct when | Failure it prevents | Failure it introduces |
|---|---|---|---|
| Enqueue after `await transaction.commit()` | The side effect is acceptable to lose briefly and a reconciliation exists | Job for rolled-back work | Commit succeeds, enqueue fails, work is lost |
| Transactional outbox: business row plus outbox row in one transaction | The event or job must not be lost | Both dual-write gaps | Relay lag and duplicate publication |
| Enqueue inside the transaction | Almost never | None | Rollback leaves an orphan job; the worker may run before commit |
| Dual write to database and broker | Only with reconciliation and idempotency | Nothing by itself | Two sources of truth that diverge |

Outbox rules:

1. Write the outbox row in the same transaction as the business change. The payload must be self-contained or reference an immutable record.
2. A relay claims unpublished rows with `FOR UPDATE SKIP LOCKED` or an equivalent lease, publishes, then marks them published; it must tolerate publishing twice.
3. Consumers dedupe on the event ID, not the transport message ID, because the relay may republish with a new transport ID.
4. Retention must exceed the longest consumer outage you intend to recover from, and outbox lag must be alertable.

## Idempotency design

| Side effect | Key | Store | Retention |
|---|---|---|---|
| Send email | `order:<id>:confirmation:v1` | Unique row with status and provider message ID | Longer than the maximum redelivery window |
| Capture payment | `payment:<id>:capture` | Payment provider idempotency key plus local ledger | Provider's stated window, preferably permanent |
| Create/update record | Business natural key plus operation | Unique constraint or upsert | As long as the record |
| Call partner webhook | `event:<id>:delivery` | Delivery ledger with attempt and response | At least the partner's retry window |
| Publish event | Event ID plus producer | Outbox published marker | Until consumers have advanced |

Rules:

- Derive the key from the business event (invoice ID plus operation), not from a random request ID or the queue's job ID.
- Store the outcome, not a "seen" flag; a retry after a partial failure needs to know whether the effect completed.
- Make the write and the dedupe record atomic where possible: unique constraint plus state transition in one transaction, or an idempotent external API.
- A completed marker that expires before redelivery reopens the duplicate; measure the real redelivery window.
- Distinguish dedupe from ordering. A duplicate suppressed out of order can still leave stale state; include a version or sequence and ignore older writes.

## Terminal failures and dead letters

| Condition | Action |
|---|---|
| Validation error, missing entity, unsupported payload version | Fail terminally; do not consume the retry budget |
| Transient network, 429, lock timeout, 5xx | Retry with jitter inside the elapsed budget |
| Ambiguous write after timeout | Retry only if idempotent; otherwise park for inspection |
| Attempts exhausted | Move to a failed set or DLQ with payload, attempts, last error and trace ID |
| DLQ grows | Alert; name an owner and triage cadence; replay only with authorization and a dry run |
| Old payload version after deploy | Keep the old handler until consumers drain, or fail terminally with a clear version error |

A dead-letter record without an owner is data loss with extra steps. Record who triages it, how long it is kept and how a replay is scoped.

## Microservice transports

- `ClientProxy.send()` returns a cold observable and has no default timeout. Pipe it through the RxJS `timeout()` operator and handle the error; otherwise a missing reply waits until the connection closes.
- `ClientProxy.emit()` returns a hot observable; delivery starts even without subscription. It is a notification path, not a durable outbox.
- `@MessagePattern` handles request/response; `@EventPattern` handles events. Multiple handlers for one event pattern run in parallel, so do not rely on order.
- Payloads and patterns need validation at the consumer, just like HTTP input. Some transports support `gracefulShutdown` with `gracePeriod` (default 10000 ms); verify the installed transport.

## Verification

1. Force the same job twice, including after completion. Expect one side effect and one idempotency record.
2. Roll back the business transaction and confirm no job exists; then fail the enqueue after commit and confirm the outbox or reconciliation recovers it.
3. Submit an invalid payload. Expect terminal failure without exhausting attempts.
4. Exhaust attempts on a valid-but-failing job. Expect the failed/DLQ record with attempts and last error.
5. Replay one filtered dead letter after a dry run. Expect the same idempotency outcome and an audit record.

## Sources

- NestJS documentation, *Queues* (BullMQ options, attempts, backoff, jobId, retention, worker events; checked 2026-12-07): https://docs.nestjs.com/application/queues
- NestJS documentation, *Microservices* (send, emit, patterns, no default send timeout; checked 2026-12-07): https://docs.nestjs.com/microservices/basics
- NestJS documentation, *Events* (in-process, non-durable; checked 2026-12-07): https://docs.nestjs.com/application/events
- BullMQ documentation, *Retrying failing jobs* (defaults, backoff, jitter; checked 2026-12-07): https://docs.bullmq.io/guide/retrying-failing-jobs
- BullMQ documentation, *Job schedulers* (upsertJobScheduler, removed repeat; checked 2026-12-07): https://docs.bullmq.io/guide/job-schedulers/
- BullMQ documentation, *Stalled jobs* (lock renewal, redelivery; checked 2026-12-07): https://docs.bullmq.io/guide/workers/stalled-jobs
- PostgreSQL documentation, *SELECT — The Locking Clause* (`FOR UPDATE SKIP LOCKED`; checked 2026-12-07): https://www.postgresql.org/docs/current/sql-select.html
