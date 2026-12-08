# Dead letters, poison jobs and recovery

## When to load this reference

Load when the failed set is growing, a single payload fails every attempt, a replay is requested, or a crash or Redis event lost jobs. Load it before deleting, cleaning or retrying any failed job.

## The failed set is the dead-letter queue

BullMQ does not provide a separate dead-letter service. A job that exhausts attempts or exceeds `maxStalledCount` remains in the `failed` set until it is removed, cleaned or retried.

| Fact | Consequence |
|---|---|
| Failed jobs are retained by default unless removal options apply | Memory grows; retention must be a policy |
| Payload, error, attempts and timestamps are inspectable | This is the triage evidence |
| `job.retry()` moves a completed or failed job back to waiting | Replay is a queue mutation, not a copy |
| `clean(grace, limit, state)` deletes in bounded batches | Destructive and must be scoped |
| There is no built-in replay audit | You must record who replayed what |

Treat the failed set as a queue with an owner, an SLA and a triage cadence. An unread failed set is data loss with extra steps.

## Triage

1. Count failed jobs by job name, error class and age.
2. Sample payloads without printing secrets or personal data.
3. Separate permanent (poison) from transient (dependency outage) and ambiguous (partial effect).
4. Check whether the same business effect already succeeded under another job.
5. Decide: fix and replay, discard with a reason, or escalate to the producer owner.
6. Record the decision, the filter and the result.

## Poison jobs

A poison job fails every attempt with the same input.

- Convert the failure to `UnrecoverableError` so it does not consume the retry budget.
- Keep the payload for diagnosis; redact sensitive fields in logs.
- Fix the producer or the data, not the retry count.
- Replay one job first, with the same idempotency key, and verify the outcome.
- If the payload cannot be fixed, discard it with an audit record and a business decision.

Do not increase attempts on a permanent validation failure. It delays the terminal state and adds load.

## Replay gate

Replay is a privileged operation. Require all of the following:

| Gate | Evidence |
|---|---|
| Authorization | Named approver and environment |
| Scope | Filter by job name, error class or time range; never "all" |
| Dry run | Count and sample before mutation |
| Idempotency | The effect is safe to repeat, or already recorded |
| Rate | Bounded replay rate to avoid a second storm |
| Audit | Who, what filter, when, how many, result |
| Stop switch | A way to pause the replay and the queue |
| Reconciliation | A plan for effects already applied |

Never replay production payloads into a test environment. Never replay refunds, charges or emails without an idempotency guarantee.

## Job.retry semantics

- Works only for `completed` or `failed` jobs.
- Returns the job to waiting; it does not create a copy.
- `resetAttemptsMade: true` gives the job its full attempt budget again.
- Repeating `retry` on the same job is a queue mutation; guard it with a filter and a lock.
- Confirm option names and behavior in the installed version.

## Recovery after Redis loss

If Redis lost data because of eviction, restart without persistence or a failover, the queue cannot reconstruct jobs. Recovery options:

1. Restore Redis from a tested backup or AOF.
2. Rebuild from the system of record or an outbox.
3. Reconcile business state and enqueue missing work with deterministic ids.
4. Record the loss window and the affected jobs.

Do not claim recovery from a queue that was never durable. Route the server drill to `redis-operations`.

## Post-incident actions

- Add an alert for failed-job age, not only count.
- Add a dashboard for error class distribution.
- Add a producer-side validation or schema check.
- Add an idempotency record if the incident duplicated an effect.
- Add a shutdown or lock fix if the incident was a stall.
- Assign an owner and a date to each action.

## Checklist

- [ ] Failed jobs have an owner and a review cadence.
- [ ] Permanent failures do not retry.
- [ ] Payload access is restricted and redacted.
- [ ] Replay has authorization, filter, dry run, rate and audit.
- [ ] Idempotency is proven before replay.
- [ ] Retention is bounded and documented.
- [ ] Redis-loss recovery is tested or marked unverified.

## Sources

- BullMQ documentation, "Retrying failing jobs" — https://docs.bullmq.io/guide/retrying-failing-jobs — accessed 2026-12-08.
- BullMQ documentation, "Retrying jobs" — https://docs.bullmq.io/guide/jobs/retrying-job — accessed 2026-12-08.
- BullMQ documentation, "Removing jobs" (`clean`, `drain`, `obliterate`) — https://docs.bullmq.io/guide/queues/removing-jobs — accessed 2026-12-08.
- BullMQ documentation, "Stalled jobs" — https://docs.bullmq.io/guide/workers/stalled-jobs — accessed 2026-12-08.
- BullMQ documentation, "Going to production" — https://docs.bullmq.io/guide/going-to-production — accessed 2026-12-08.
- Redis documentation, "Redis persistence" — https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/ — accessed 2026-12-08.
