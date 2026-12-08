# Change capture and the outbox

Load when designing or reviewing how changes reach the index.

## The failure window

Every synchronization design has a window between "the source change is durable" and "the index reflects it". The goal is that the window is bounded and recoverable, not that it is zero.

```
BEGIN;
  UPDATE product ...;
  INSERT INTO search_outbox (...);   -- same transaction
COMMIT;                              -- both or neither
        │
        ▼  relay worker (retry, backoff, dead-letter)
   transform/enrich ──▶ index bulk ──▶ ack outbox row
```

If the index write happens *after* COMMIT in the request handler and the process dies in between, the change is lost. An outbox row written in the same transaction closes that hole: the work is durable if and only if the change is.

## Outbox table shape

| Column | Purpose |
|---|---|
| `id` | Monotonic key for ordering and batching |
| `aggregate_type` / `aggregate_id` | What changed; partition by aggregate id |
| `event_type` | create / update / delete / permission-change |
| `version` | Monotonic per aggregate (source `updated_at`, sequence, or event id) |
| `payload` | Either the full document, a diff, or just the id to re-read |
| `created_at` | Lag measurement and retention |
| `processed_at` / `status` | Claim and completion |
| `attempts` / `last_error` | Retry and dead-letter decisions |

Payload choice matters: carrying the full document is fast but can go stale and duplicates personal data; carrying only the ID and re-reading the source is always fresh but adds read load and can see a newer state than the event (usually fine with versioning).

## Relay design

- **Claim safely.** `SELECT ... FOR UPDATE SKIP LOCKED LIMIT n` lets multiple workers drain the outbox without double-processing. (Verify the exact syntax against the installed PostgreSQL version.)
- **Partition by aggregate ID.** Order is only guaranteed per document; parallelizing across documents is safe, parallelizing within one is not.
- **Batch.** Small transactions for claiming, larger batches for the index bulk call.
- **Retry with backoff.** Exponential with jitter for 429/503 and network errors; a bounded attempt count for deterministic errors.
- **Dead-letter.** After the bound, move the row aside with the error and alert. A poison message must not block the queue.
- **Ack after success.** Mark processed only after the index confirms the items. If a crash happens between the index write and the ack, the event is re-delivered; idempotency handles it.
- **Cleanup.** Delete or archive processed rows on a schedule; the outbox is not an audit log unless explicitly retained as one.
- **Lag metric.** `now() - created_at` for the oldest unprocessed row, exported to a dashboard.

## CDC

Log-based change data capture (for example PostgreSQL logical replication, or a connector reading the WAL) delivers every committed row change without application cooperation.

- Requires a replication slot or equivalent, a publication, and a consumer; slots retain WAL and can fill disk if the consumer stops.
- Ordering follows the log; per-key ordering is preserved if the consumer partitions by key.
- Deletes appear as delete events; the connector must translate them into index deletes.
- Schema changes require coordination with the connector; a column rename can break the pipeline.
- It captures changes from *all* writers, including admin tools and migrations, which is its main advantage over hooks.
- Initial snapshot plus streaming is the standard bootstrap; the snapshot must be consistent with the stream position.

## Triggers

A trigger writing an outbox row captures every SQL writer, including ones outside the application. Costs: trigger overhead on the write path, harder debugging, and migration coupling. Use when there are multiple writers and CDC infrastructure is not available.

## Choosing

- Prototype / low value: application hook plus a nightly reconciliation.
- Correctness without CDC: transactional outbox (application or trigger) plus a retrying relay.
- Multiple writers or high volume: log-based CDC, with an outbox only if the application needs richer events than row changes.
- Always: a periodic reconciliation as the safety net, because every mechanism has a window.

## Verification

- Kill the relay mid-batch: the event is redelivered and the document converges.
- Stop the consumer with CDC: the slot grows (alert on it) and resumes without loss.
- Inject a poison event: it dead-letters and does not block others.
- Replay the same event twice: the document is unchanged.
- Compare source and index counts after a known workload.
