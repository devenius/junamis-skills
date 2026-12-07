# Testing and observability for workers

## When to load this reference

Load when writing tests for a processor, scheduler or shutdown path, when deciding which tests need a real broker, when controlling time for cron or retry, or when defining the metrics, logs and alerts that make queue behavior visible. Test strategy beyond this capability belongs to `testing` and `testing-integration` (planned).

## Test layers

| Layer | What it proves | Broker | Speed |
|---|---|---|---|
| Handler unit | Business logic, validation, idempotency branch | None; call the method directly | Fast |
| Module integration | DI wiring, queue token, producer options, serialization | Fake or in-memory queue | Fast |
| Broker integration | Real add/claim/retry/stalled/DLQ behavior | Disposable real broker | Slower |
| Process e2e | Signals, readiness, drain, reconnect | Real broker and app process | Slowest |

Use a real broker for anything that depends on delivery semantics. A mocked queue can prove that `add` was called with the right options; it cannot prove that a stalled job is redelivered or that `close()` waits.

## Unit and module tests

- Instantiate the processor and call its handler with a plain job-like object. Assert the side effect through a test double, not a live email or payment provider.
- Boot a `TestingModule` with the queue module configured against a disposable broker or an overridden provider. Assert that the producer adds the expected name, payload and options.
- Override the queue provider with a small fake that records `add`, `upsertJobScheduler`, `pause` and `close`. Use `getQueueToken(name)` or the project's injection token rather than reaching into internals.
- Assert the idempotency key and payload version, not only that a job was enqueued. Those fields are the contract.
- For `@MessagePattern`/`@EventPattern`, test the controller handler and the transport metadata separately; do not require a live broker for pure mapping logic.

### Deterministic scenarios

| Scenario | Setup | Assertion |
|---|---|---|
| Duplicate delivery | Invoke the handler twice with the same business key | One side effect, one suppression record |
| Invalid payload | Pass a schema-invalid payload | Terminal failure, no retry attempts consumed |
| Retry classification | Throw a transient and then a permanent error | Transient retries; permanent moves terminal |
| Idempotent write | Simulate a unique-constraint conflict | Handler treats it as success or a known duplicate |
| Checkpoint | Fail after a partial step, then retry | No duplicated completed step |
| Version skew | Send an old payload version | Old handler accepts it or fails terminally with a clear error |

## Broker integration tests

Run against a disposable broker with a unique prefix or database per test run, and clean up after.

1. Add a job, let a real worker process it, and assert the side effect once.
2. Add the same dedupe key twice and assert one job, then retry the business operation and assert the consumer still suppresses the duplicate.
3. Force a handler failure and assert the configured attempts, backoff and final failed state.
4. Let a job stall (pause the worker or exceed the lock) and assert redelivery and idempotent outcome.
5. Move a poison job to the DLQ and assert payload, attempts and error are inspectable.
6. Stop the broker mid-run and assert bounded errors, readiness behavior and recovery.
7. For schedules, run two application contexts and assert one execution per period.

Never point tests at a shared staging broker. A test that drains or flushes a shared queue can destroy another team's work.

## Time control

| Target | Technique | Pitfall |
|---|---|---|
| `@Interval`/`@Timeout` | Fake timers; advance explicitly | Forgetting to restore real timers breaks later tests |
| `@Cron` | Invoke the method directly with a fixed period, or use a test scheduler | Sleeping for a real minute is flaky |
| Retry backoff | Inject a clock or use the broker's test mode; do not wait for real exponential delays | A 2^8 backoff is hours |
| Stalled detection | Use a short lock/stalled interval in the test configuration | Defaults are too long for a unit test |
| Time zone/DST | Set `timeZone`, advance across the transition, assert the instant | Local-time assumptions hide DST bugs |

`SchedulerRegistry` can expose names and next dates for assertions, but a next-date assertion is not proof that the job ran. Assert the side effect or a recorded run marker.

## Shutdown tests

- Start a handler that blocks on a controllable promise, send `SIGTERM`, and assert readiness failed before the handler completed.
- Assert the order: schedule stopped, intake stopped, handler finished, worker closed, pool closed.
- Use a handler longer than the drain deadline and assert a bounded exit and a recoverable job.
- Verify that `enableShutdownHooks()` is actually called; a test that invokes `app.close()` directly does not exercise signal handling.
- Run the same scenario with the broker unavailable and assert the process still exits.

## Metrics

| Metric | Type | Why | Alert |
|---|---|---|---|
| Queue depth by state (waiting, active, delayed, failed) | Gauge | Capacity and blockage | Sustained growth or active pinned at concurrency |
| Age of oldest waiting job | Gauge | User-visible latency | Above the freshness SLO |
| Enqueue and completion rate | Counter | Throughput and stalls | Enqueues exceed completions for a sustained window |
| Attempt distribution | Histogram | Retry health | Shift toward maximum attempts |
| Terminal failure rate | Counter | Correctness | Any sustained rate above baseline |
| Stalled jobs | Counter | Worker health | Any sustained occurrence |
| DLQ size and oldest age | Gauge | Unprocessed failures | Growth or age beyond triage SLA |
| Job duration percentiles | Histogram | Capacity planning | p99 above timeout or concurrency budget |
| Outbox lag / oldest unpublished row | Gauge | Handoff health | Relay stopped or lag growing |
| Scheduler silence | Gauge/age | Missed runs | No success within the expected interval |

Queue depth alone is misleading. A queue can be shallow and slow because one job is stuck, or deep and healthy because workers are catching up. Pair depth with age, rate and duration.

## Logs and traces

- Log job name, job ID, attempt, queue name, correlation ID, outcome and duration. Do not log full payloads, tokens, email bodies or payment data.
- Put a correlation ID in the job payload or metadata at enqueue, and carry it through every downstream call. A producer request ID that is not propagated is useless at the consumer.
- Record terminal failures with the error class, safe message and a redacted payload reference, not the raw payload.
- Use BullMQ worker/queue events or the queue API for state transitions; do not infer completion from a log line.
- If using OpenTelemetry, follow the messaging semantic conventions for producer and consumer spans and link the enqueue span to the process span.
- Keep metrics labels bounded: queue name, job name, outcome. Never use job ID, user ID or tenant ID as an unbounded label.

## Alert design

- Alert on age and sustained failure, not on every failed attempt; retries are normal.
- Alert on scheduler silence relative to the expected interval, with a mute schedule for legitimate non-runs.
- Alert on DLQ growth and on an outbox relay that has stopped, with an owner and a runbook link.
- Alert on drain duration approaching the termination grace, before deploys start failing.
- Include the queue, environment, job name and a dashboard link in the alert; avoid paging for a single transient failure.

## Sources

- NestJS documentation, *Testing* (`TestingModule`, providers, overrides; checked 2026-12-07): https://docs.nestjs.com/fundamentals/testing
- NestJS documentation, *Queues* (processor providers, queue tokens, worker and queue events; checked 2026-12-07): https://docs.nestjs.com/application/queues
- NestJS documentation, *Task scheduling* (`SchedulerRegistry`, named jobs; checked 2026-12-07): https://docs.nestjs.com/application/task-scheduling
- NestJS documentation, *Lifecycle events* (shutdown hooks under test; checked 2026-12-07): https://docs.nestjs.com/fundamentals/lifecycle-events
- BullMQ documentation, *Metrics* (queue metrics and Prometheus; checked 2026-12-07): https://docs.bullmq.io/guide/metrics/
- BullMQ documentation, *Events* (worker and queue events; checked 2026-12-07): https://docs.bullmq.io/guide/events/
- OpenTelemetry documentation, *Semantic conventions for messaging* (producer/consumer spans; checked 2026-12-07): https://opentelemetry.io/docs/specs/semconv/messaging/
