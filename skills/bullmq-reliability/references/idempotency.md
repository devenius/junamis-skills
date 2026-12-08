# Idempotency for BullMQ jobs

## When to load this reference

Load when a job can run twice, when a retry or replay must not duplicate a charge, email, write or external call, or when reviewing whether a `jobId` is being mistaken for an idempotency guarantee.

## Why the queue cannot do it

BullMQ documents at-least-once delivery. A worker crash, lost lock, stalled job or redeploy can cause a second execution. `jobId` only prevents a second add while the first job still exists. Deduplication only suppresses submissions for a window. Neither makes the processor's external effect safe.

The idempotency boundary is the side effect: the database write, the payment call, the email send or the file write.

## Choose a key

| Event | Candidate key | Why |
|---|---|---|
| Invoice finalization | `invoice:{id}:finalize` | One final state per invoice |
| Order state transition | `order:{id}:{from}->{to}` | Repeated transition is a no-op |
| Email send | `email:{template}:{entityId}:{version}` | One send per template and version |
| File import | `import:{checksum}` | Same content is the same work |
| Tenant sync | `tenant:{id}:sync:{sourceVersion}` | One sync per source version |

Avoid keys derived only from the job id or a random request id. Those differ on every submission and suppress nothing.

## Implementation patterns

### Unique constraint

```sql
CREATE UNIQUE INDEX invoice_finalize_once
  ON invoice_effects (invoice_id, operation);
```

Insert the key and perform the effect in the same transaction. A duplicate insert fails deterministically; the processor treats that as success if the prior effect is complete.

### Idempotency ledger

| Column | Purpose |
|---|---|
| `key` | Business-derived unique key |
| `status` | `in_progress`, `succeeded`, `failed` |
| `result` | Small outcome or reference |
| `created_at`, `updated_at` | Retention and stale detection |
| `attempt` | Optional attempt number for diagnosis |

Claim the key before the external call. On completion, record the outcome. On a duplicate, return the recorded outcome or wait for the in-progress claim.

### Idempotent upsert

When the effect is a state write, make the write itself idempotent: `INSERT ... ON CONFLICT DO NOTHING`, a conditional update, or a content-addressed object key. The same input must produce the same final state.

### External provider key

Pass the idempotency key to the payment or email provider when it supports one. A provider-side key is only as good as its retention window; record it and do not regenerate it on retry.

## Retention

The idempotency record must outlive:

- the maximum retry and backoff window;
- stalled recovery and manual retry;
- failed-job retention and replay;
- any scheduled reconciliation.

If the record expires before a replay, the replay duplicates the effect. State the retention in days and derive it from the longest path.

## Concurrency and fencing

Two workers can process the same logical event at once if a lock expired or two jobs were added. A unique key prevents a second commit but can leave the first execution's partial work.

- Use a fencing token or version column so a stale execution cannot overwrite newer state.
- Make the external call and the local record agree through an outbox or reconciliation.
- Do not rely on a distributed lock alone; a lock can expire while the work continues.

## What to test

1. Run the processor twice with the same key and assert one effect.
2. Run it twice concurrently and assert one winner and a defined loser outcome.
3. Kill it after the external call but before the local commit; assert reconciliation produces one effect.
4. Replay a failed job after the retention window; assert the documented duplicate risk.
5. Submit two jobs for one business event with different job ids; assert the business key still collapses them.

Record what happened. A schema with a unique index is not evidence until the duplicate path has run.

## Anti-patterns

- Using the BullMQ `jobId` as the only idempotency key.
- Generating a new key on each retry inside the processor.
- Writing the effect first and the idempotency record afterwards with no reconciliation.
- Expiring the record before failed jobs are cleaned.
- Treating a cache entry as the idempotency record; eviction removes the proof.
- Using a queue-level lock as a substitute for a database constraint.

## Checklist

- [ ] Key derives from the business event, not the job id.
- [ ] Effect and key commit atomically, or a reconciliation exists.
- [ ] Retention exceeds retry, stall and replay windows.
- [ ] Concurrent duplicates have a defined outcome.
- [ ] External providers receive an idempotency key where supported.
- [ ] Duplicate and crash paths were exercised.
- [ ] Residual duplicate risk has an owner.

## Sources

- BullMQ documentation, "Idempotent jobs" — https://docs.bullmq.io/patterns/idempotent-jobs — accessed 2026-12-08.
- BullMQ documentation, "What is BullMQ" (at-least-once delivery) — https://docs.bullmq.io/ — accessed 2026-12-08.
- BullMQ documentation, "Job Ids" — https://docs.bullmq.io/guide/jobs/job-ids — accessed 2026-12-08.
- BullMQ documentation, "Deduplication" — https://docs.bullmq.io/guide/jobs/deduplication — accessed 2026-12-08.
- PostgreSQL documentation, "INSERT ... ON CONFLICT" — https://www.postgresql.org/docs/current/sql-insert.html — accessed 2026-12-08.
