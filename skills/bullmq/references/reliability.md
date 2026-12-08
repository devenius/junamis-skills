# Reliability model for BullMQ

## When to load this reference

Load when deciding whether a job may retry, how a failure becomes terminal, what a stalled event means, or what evidence is required before claiming crash recovery. Load it when reviewing an existing queue's failure behavior rather than authoring a new processor.

## Delivery guarantee

BullMQ documents at-least-once delivery. Under normal operation a job runs once, but a crash, a lost lock or a stalled worker can cause a second run. The library does not provide exactly-once processing, and it cannot make an arbitrary side effect idempotent.

| Event | What BullMQ guarantees | What it does not guarantee |
|---|---|---|
| `add` succeeds | The job is stored atomically in the datastore | That Redis is durable if persistence or eviction is misconfigured |
| Worker picks up | One worker holds the lock at a time | That the processor ran only once across crashes |
| Processor throws | The failure is recorded and retry rules apply | That a partially applied side effect was rolled back |
| Worker dies | The lock expires and the job can be retried as stalled | That the dead worker's external calls stopped |
| Job completes | State becomes `completed` and an event is emitted | That the event reached every listener |

## Retry policy

| Option | Effect | Guard |
|---|---|---|
| `attempts` | Total attempts, including the first | Without it, a failed job is not retried automatically |
| `backoff.type: 'fixed'` | Same delay between attempts | Use `jitter` to avoid synchronized retries |
| `backoff.type: 'exponential'` | Grows with the attempt count | Bound the total elapsed time, not only the count |
| `backoff.type: 'custom'` | Worker-defined strategy | Keep it deterministic and documented |
| `UnrecoverableError` | Moves to failed without retrying | Use for validation and permanent client errors |
| `RateLimitError` | Returns to wait without consuming an attempt | Do not let a permanent limit loop forever |

`attempts` counts the first run. `attempts: 3` means up to three executions, not three retries after the first. Jitter is a fraction between 0 and 1 in the documented built-in strategies; confirm the installed version's semantics before relying on an exact delay.

Do not put an unbounded retry on a poison payload. A validation error, missing entity or unsupported schema version should fail terminally on the first attempt.

## Idempotency

A retry is safe only when the processor is idempotent. Choose one of:

- a unique constraint on a business-derived key, with the side effect in the same transaction;
- an idempotency record written before the effect and checked on every attempt;
- an upsert that produces the same final state regardless of repetition.

The key must derive from the business event, not from the job id alone. A retried job keeps its id; two independently produced jobs for the same event do not. Record the outcome and retain the dedupe record longer than the maximum redelivery window.

`jobId` is not an idempotency mechanism. It suppresses a duplicate add only while the original job exists. Removal on completion or failure makes the id available again.

## Stalled jobs and locks

- While active, the worker holds a lock and renews it periodically.
- If renewal stops, the job becomes stalled: it is moved back to waiting, or failed after `maxStalledCount`.
- The documentation states a default `maxStalledCount` of 1 and a default lock expiration of 30 seconds; verify both in the installed version.
- Long synchronous CPU work, a blocked event loop, a lost Redis connection or forced job removal can all cause a missing lock.
- A stall is not proof that the processor stopped. External calls may still be running; idempotency is the protection.

When a lock is genuinely too short for measured p99 duration, raise it with evidence. Prefer shortening or checkpointing the job, or moving CPU work to a sandboxed processor. Do not raise the lock to hide an unbounded job.

## Failed jobs and dead letters

BullMQ has a failed set, not a separate dead-letter service. A job that exhausts attempts or exceeds its stall limit remains in `failed` until you remove, clean or retry it.

- Keep failed jobs long enough to inspect payload, attempts, error and timestamps.
- Treat the failed set as a queue with an owner and a triage cadence.
- Replay is a privileged operation: filter, count, dry-run and require idempotency.
- `job.retry()` works only for completed or failed jobs and can reset the attempt counter.
- `clean(state, grace, limit)` deletes in bounded batches; it is destructive and must be scoped.

## Recovery evidence

| Scenario | Evidence to collect |
|---|---|
| Worker crash mid-job | Job state after restart, attempt count, whether a duplicate side effect occurred |
| Redis restart or failover | Jobs retained, jobs lost, client reconnect time, whether stalled recovery ran |
| Poison payload | Terminal failure without exhausting the full retry budget |
| Retry storm | Attempt distribution, elapsed retry time, downstream error rate |
| Shutdown | Active job finished or released, no new fetch after signal, forced-kill outcome |

Mark any scenario you did not run as `unverified`. A configured retry is not evidence that recovery works.

## Checklist

- [ ] Every job has a business-derived idempotency key or an equivalent idempotent write.
- [ ] Attempts and total elapsed time are bounded.
- [ ] Permanent failures use `UnrecoverableError`.
- [ ] Backoff includes jitter where retries can synchronize.
- [ ] Lock duration is justified by measured duration, or the job is chunked.
- [ ] Failed-job retention has an owner and a replay gate.
- [ ] Crash and stall drills have recorded results.

## Sources

- BullMQ documentation, "Retrying failing jobs" — https://docs.bullmq.io/guide/retrying-failing-jobs — accessed 2026-12-08.
- BullMQ documentation, "Stop retrying jobs" (`UnrecoverableError`, `RateLimitError`) — https://docs.bullmq.io/patterns/stop-retrying-jobs — accessed 2026-12-08.
- BullMQ documentation, "Stalled jobs" — https://docs.bullmq.io/guide/workers/stalled-jobs — accessed 2026-12-08.
- BullMQ documentation, "Troubleshooting" (missing lock, lock expiry) — https://docs.bullmq.io/guide/troubleshooting — accessed 2026-12-08.
- BullMQ documentation, "Job Ids" — https://docs.bullmq.io/guide/jobs/job-ids — accessed 2026-12-08.
- BullMQ documentation, "Retrying jobs" (`job.retry`) — https://docs.bullmq.io/guide/jobs/retrying-job — accessed 2026-12-08.
