# Scheduling and deduplication

## When to load this reference

Load when authoring delayed, recurring or deduplicated jobs, when deciding between `jobId` and `deduplication`, or when a schedule fires too often, too rarely or after a deploy. Load it before writing a scheduler into worker startup.

## Delayed jobs

```ts
await queue.add('reminder', { userId }, { delay: 60_000 });
```

`delay` is milliseconds before eligibility. Promotion is a lower bound; a busy queue can promote later. Delayed jobs count toward memory and should have a bounded horizon.

To run at a wall-clock time, compute `target.getTime() - Date.now()` once on the producer. Do not recompute on the worker; by then the delay has already elapsed.

Removal requires the job id. If a delayed job must be cancellable, assign a deterministic `jobId` at creation and store it with the business record.

## Job Schedulers

```ts
await queue.upsertJobScheduler(
  'weekly-report',
  { pattern: '0 0 6 * * 1', tz: 'UTC' },
  { name: 'weekly-report', data: { version: 1 } },
);
```

| Concern | Rule |
|---|---|
| Creation point | One migration or leader-owned startup step, never per request or per worker |
| Identity | Stable scheduler id, independent of process hostname |
| Time zone | Explicit `tz`; use `UTC` when the business definition is UTC |
| Template | Name, data and job options live with the scheduler |
| Next run | Produced when the previous job begins processing |
| Inspection | `getJobSchedulers()` lists definitions |
| Removal | `removeJobScheduler(id)` stops future production |
| Legacy | v5 `repeat` APIs are removed in v6 |

Because the next job is produced when the last one starts, a saturated queue produces fewer runs than the nominal interval. That is backpressure, not a guarantee of catch-up. If every interval must be processed, use a durable schedule ledger and enqueue explicit period ids.

Cron field count differs between SDKs. The JS examples use six fields with seconds; other ports document their own. Read the port's reference.

## Deduplication

```ts
await queue.add('sync-account', data, {
  deduplication: { id: `account:${accountId}` },
});
```

| Mode | Suppression window | Typical use |
|---|---|---|
| Simple | Until the job completes or fails | One in-flight job per key |
| TTL | A fixed duration | Coalesce bursts of change events |
| Replace | Existing job is replaced, subject to the documented options | New desired state wins |
| Reschedule | Delay is updated while the job is delayed | Debounce-like behavior |

Rules:

- The id must be stable across producers and processes.
- Deduplication is not idempotency; the processor remains at-least-once.
- Simple-mode suppression ends when the job is removed or reaches a terminal state.
- A deduplicated add may emit a `deduplicated` event instead of creating a job; do not assume every call creates work.
- `debounce` is removed in v6; migrate the intent to deduplication.

## jobId versus deduplication

| Mechanism | Scope | Ends when | Best for |
|---|---|---|---|
| `jobId` | Queue-wide unique id | Job is removed | Deterministic single job per business key |
| `deduplication.id` | Configurable window | Completion, failure or TTL | Coalescing repeated requests |
| Idempotency key in the processor | Business side effect | Your retention policy | Preventing duplicate effects |

`jobId` does not prevent a second execution after the first is removed or after a crash. Use it to avoid duplicate submission, not as the safety proof.

Custom ids must not contain `:` and must not be all digits. Prefix numeric business identifiers, for example `invoice-123`.

## Recurring work without a scheduler

Use a scheduler for recurring work. A cron process that calls `add` is acceptable only when it is single-owner, idempotent per period and observable. If several replicas run cron, you have several producers.

A common safe pattern is a scheduler that creates a job with a period-specific `jobId` (for example `report-2026-12-08`). The unique id makes a duplicate period add harmless, provided the job is retained long enough.

## Checklist

- [ ] Delay horizon is bounded and cancellable by id.
- [ ] One scheduler per recurring job, created once.
- [ ] Schedule time zone is explicit.
- [ ] Period-specific ids exist where every interval matters.
- [ ] Dedupe ids are stable and distinct from idempotency keys.
- [ ] Removal of a schedule is part of the change plan.
- [ ] v5 repeatable definitions are migrated before v6.

## Sources

- BullMQ documentation, "Delayed jobs" — https://docs.bullmq.io/guide/jobs/delayed — accessed 2026-12-08.
- BullMQ documentation, "Job Schedulers" — https://docs.bullmq.io/guide/job-schedulers/ — accessed 2026-12-08.
- BullMQ documentation, "Repeat options" — https://docs.bullmq.io/guide/job-schedulers/repeat-options — accessed 2026-12-08.
- BullMQ documentation, "Manage Job Schedulers" — https://docs.bullmq.io/guide/job-schedulers/manage-job-schedulers — accessed 2026-12-08.
- BullMQ documentation, "Deduplication" — https://docs.bullmq.io/guide/jobs/deduplication — accessed 2026-12-08.
- BullMQ documentation, "Job Ids" — https://docs.bullmq.io/guide/jobs/job-ids — accessed 2026-12-08.
- BullMQ documentation, "Migrate from v5 to v6" — https://docs.bullmq.io/guide/migrations/migrate-from-v5-to-v6 — accessed 2026-12-08.
