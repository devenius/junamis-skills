# Delays, schedules and deduplication

## When to load this reference

Load when adding a one-off delay, creating a recurring job, migrating repeatable jobs to Job Schedulers, choosing a deduplication mode, setting priorities, or removing a schedule that keeps producing jobs.

## Delayed jobs

`delay` is milliseconds before the job becomes eligible. It is a lower bound, not an appointment: promotion depends on scheduler and worker availability.

```ts
await queue.add('reminder', data, { delay: 5_000 });

const delay = targetTime.getTime() - Date.now();
await queue.add('report', data, { delay });
```

- A negative or zero delay behaves as immediately eligible in current versions; confirm the installed version.
- Delayed jobs consume memory while they wait. Cap the delay horizon and the number of future jobs.
- A delayed job is not visible to a worker until promoted. Do not use delay as a lock or as a promise that nothing else will process the work.
- Cancelling means removing the delayed job by id; design the id before the job is created.

## Job Schedulers

Current BullMQ creates recurring jobs with a Job Scheduler. The scheduler is a factory: it produces a job, then schedules the next one.

```ts
await queue.upsertJobScheduler(
  'nightly-digest',
  { pattern: '0 15 3 * * *', tz: 'UTC' },
  { name: 'digest', data: { kind: 'nightly' }, opts: { attempts: 3 } },
);
```

| Option | Meaning | Guard |
|---|---|---|
| `every` | Fixed interval in milliseconds | Drift and load can reduce actual frequency |
| `pattern` | Cron expression | Field count differs by SDK; JS examples use seconds |
| `tz` | Time zone for cron | Use `'UTC'` when the business day is UTC |
| `startDate` / `endDate` | Bound the schedule | Remove expired schedules deliberately |
| `limit` | Maximum produced jobs | Confirm semantics for the installed major |
| Template `name`, `data`, `opts` | Defaults for produced jobs | Keep payload small and versioned |

Scheduler behavior to design around:

- `upsertJobScheduler` is idempotent by scheduler id. Call it from one deploy step or startup path, not from every request.
- The next job is produced when the last one begins processing. A busy queue can therefore receive fewer runs than the nominal interval; it does not create an unbounded catch-up backlog.
- One job associated with the scheduler is normally in `delayed` status.
- Use `queue.getJobSchedulers()` and `queue.removeJobScheduler(id)` to inspect and remove. `removeRepeatable` and `getRepeatableJobs` are v5 APIs removed in v6.
- Migrating from v5 requires recreating schedules as Job Schedulers before deploying v6. v6 errors on legacy repeatable metadata.

## Version compatibility

| Version | Scheduling behavior |
|---|---|
| Pre-2.0 | `QueueScheduler` required for delayed, retry and rate-limit promotion |
| 2.x–5.x | Scheduler class no longer required; legacy `repeat` options available in v5 |
| 6.x | Legacy repeatable APIs removed; Job Schedulers and `tz` only |

Confirm the installed major, all producer versions and the Redis data before mixing them. A rolling deploy with old producers and a v6 worker over legacy repeat metadata is not a supported combination.

## Deduplication

Deduplication suppresses a second add with the same id for a defined window.

```ts
await queue.add('sync', data, { deduplication: { id: `account:${accountId}` } });
```

| Mode | Window | Use |
|---|---|---|
| Simple | Until the existing job completes or fails | One in-flight job per key |
| TTL | A configured time window | Coalesce bursts, e.g. one sync per minute |
| Replace / extend | Existing delayed job is replaced or its window extended | Latest state wins |

- Deduplication is not idempotency. It reduces duplicate submissions; it does not make a repeated execution safe.
- The dedupe id must be stable across producers and processes. A random id suppresses nothing.
- On v6, `debounce` is removed in favor of deduplication. Port the intent, not the option name.
- Removal of the existing job ends simple-mode suppression.

## Priorities

- Priority values run from 1 to 2,097,151; lower is higher priority.
- `0` means no priority. Jobs without a priority are processed before prioritized jobs.
- Adding a prioritized job is more expensive than a FIFO add; do not prioritize everything.
- Use priorities for a small number of classes (interactive, normal, bulk), not per-tenant values that create starvation.
- Priority is not preemption. A running job is not interrupted by a newly added higher-priority job.

## Removal and cleanup

| Operation | Removes | Does not remove |
|---|---|---|
| `drain()` | Waiting and prioritized; delayed only when requested | Active, waiting-children, completed, failed |
| `clean(grace, limit, state)` | Jobs in one state older than the grace period | Other states; bounded by limit |
| `obliterate()` | The whole queue and its contents | Nothing — total destruction |
| `removeOnComplete` / `removeOnFail` | Finalized jobs after completion or failure | In-flight work |

Treat all three as production changes. Require a named queue, prefix and environment; estimate the count; confirm the schedule owner; and have a replay or restore path.

## Checklist

- [ ] Every recurring job has a stable scheduler id and a time zone.
- [ ] Scheduler creation runs once, not per worker or request.
- [ ] Delay horizons and future-job counts are bounded.
- [ ] Dedupe ids are stable and distinct from idempotency keys.
- [ ] Priority classes are few and documented.
- [ ] Removal policy covers completed and failed sets.
- [ ] v5 repeatable jobs are migrated before a v6 deploy.

## Sources

- BullMQ documentation, "Delayed jobs" — https://docs.bullmq.io/guide/jobs/delayed — accessed 2026-12-08.
- BullMQ documentation, "Job Schedulers" — https://docs.bullmq.io/guide/job-schedulers/ — accessed 2026-12-08.
- BullMQ documentation, "Repeat options" — https://docs.bullmq.io/guide/job-schedulers/repeat-options — accessed 2026-12-08.
- BullMQ documentation, "Deduplication" — https://docs.bullmq.io/guide/jobs/deduplication — accessed 2026-12-08.
- BullMQ documentation, "Prioritized jobs" — https://docs.bullmq.io/guide/jobs/prioritized — accessed 2026-12-08.
- BullMQ documentation, "Removing jobs" — https://docs.bullmq.io/guide/queues/removing-jobs — accessed 2026-12-08.
- BullMQ documentation, "Migrate from v5 to v6" — https://docs.bullmq.io/guide/migrations/migrate-from-v5-to-v6 — accessed 2026-12-08.
