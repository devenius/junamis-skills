# Reliability sources and version notes

## When to load this reference

Load when a retry, stall, lock or replay claim depends on a documented default or a version-specific API, or when recording evidence for a reliability decision.

## Verified facts

| Fact | Value checked | Source |
|---|---|---|
| Delivery | At-least-once; duplicate execution possible | docs.bullmq.io |
| Failure definition | Processor throws, or job exceeds max stalled count | docs.bullmq.io |
| `attempts` | Maximum attempts including the first; without it no automatic retry | docs.bullmq.io |
| Built-in backoff | `fixed` and `exponential`; custom via worker settings | docs.bullmq.io |
| Jitter | Fraction 0..1 randomizing the delay | docs.bullmq.io |
| Unrecoverable | `UnrecoverableError` skips retries, overriding attempts | docs.bullmq.io |
| Rate limit | `RateLimitError` returns to wait without consuming an attempt | docs.bullmq.io |
| Stall default | `maxStalledCount` default 1 | docs.bullmq.io |
| Lock default | 30-second expiration, per troubleshooting | docs.bullmq.io |
| Stall check default | 30 seconds, per stalled-jobs page | docs.bullmq.io |
| Failed set | No separate dead-letter service; retained until removed/retried | docs.bullmq.io |
| Manual retry | Completed or failed jobs only; `resetAttemptsMade` available | docs.bullmq.io |
| Idempotency | Required because delivery is at-least-once | docs.bullmq.io |
| `jobId` | Duplicate add suppressed while the job exists; not idempotency | docs.bullmq.io |
| v6 | Legacy repeat APIs and `debounce` removed | docs.bullmq.io |

The check date is when the page was read, not when the behavior shipped. Project configuration can override documented defaults; discover both.

## Version gates

| Version | Reliability impact |
|---|---|
| Pre-2.0 | QueueScheduler required for stalled and delayed recovery |
| 2.x+ | Scheduler class no longer required; workers handle stalled checks |
| 5.x | Job Schedulers available; legacy repeatable jobs still valid |
| 6.x | Legacy repeat APIs removed; deduplication replaces debounce |
| Language ports | Shutdown timeouts and lock APIs differ; read the port docs |

## Evidence to record

- Installed `bullmq` version per producer and worker.
- Redis server and client versions, persistence and eviction policy.
- Attempts, backoff type, delay, jitter and maximum elapsed time.
- Lock duration, stalled interval and max stalled count, with source.
- Idempotency key definition and retention window.
- Failed-set retention and owner.
- Drill type, command, observed job states and side effects.

## Claims to avoid

- "BullMQ guarantees exactly-once." It does not.
- "A unique `jobId` prevents duplicate side effects." It does not.
- "Failed jobs retry forever." Attempts are bounded by configuration, and stalls can fail a job.
- "Stalled means the old execution stopped." It may still be running.
- "The failed set is a managed DLQ." It is a retained set with manual operations.
- "Raising the lock fixes stalls." It only delays recovery unless the job is shortened.
- "Replaying is safe because the job is idempotent." Only if the idempotency record still exists and covers the replay window.
- "Redis persistence makes the queue durable." The exact loss window depends on AOF/RDB and failover.

## Sources

- BullMQ documentation, "Retrying failing jobs" — https://docs.bullmq.io/guide/retrying-failing-jobs — accessed 2026-12-08.
- BullMQ documentation, "Stop retrying jobs" — https://docs.bullmq.io/patterns/stop-retrying-jobs — accessed 2026-12-08.
- BullMQ documentation, "Stalled jobs" — https://docs.bullmq.io/guide/workers/stalled-jobs — accessed 2026-12-08.
- BullMQ documentation, "Troubleshooting" — https://docs.bullmq.io/guide/troubleshooting — accessed 2026-12-08.
- BullMQ documentation, "Job Ids" — https://docs.bullmq.io/guide/jobs/job-ids — accessed 2026-12-08.
- BullMQ documentation, "Retrying jobs" — https://docs.bullmq.io/guide/jobs/retrying-job — accessed 2026-12-08.
- BullMQ documentation, "Idempotent jobs" — https://docs.bullmq.io/patterns/idempotent-jobs — accessed 2026-12-08.
- BullMQ documentation, "Migrate from v5 to v6" — https://docs.bullmq.io/guide/migrations/migrate-from-v5-to-v6 — accessed 2026-12-08.
- npm registry, `bullmq` 6.7.13 published 2026-12-06 — https://registry.npmjs.org/bullmq — accessed 2026-12-08.
- Redis documentation, "Redis persistence" — https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/ — accessed 2026-12-08.
