# Retries and dead letters

Version anchor: concepts are broker-neutral; confirm client retry helpers and broker DLX/redrive features against Kafka 4.4.0, RabbitMQ 4.4.1 or the SQS Developer Guide as of 2026-12-08.

## Classify before retrying

Retry only errors that can succeed later. A retry is a bet that the failure is transient; most retries are made without checking that bet.

| Class | Examples | Action |
|---|---|---|
| Transient | Timeout, connection reset, 429, 503, lock contention | Retry with backoff and jitter, bounded |
| Permanent | Validation error, 400/422, deserialization failure, unknown schema version, authorization denied | Do not retry; park or drop with a record |
| Ambiguous | Timeout on a write that may have committed, provider error after sending | Retry only with an idempotency key, or reconcile first |
| Poison | The same input crashes or fails deterministically | Stop after a small number of attempts; DLQ with the payload |

The classification belongs in the handler or a shared policy, not scattered across `catch` blocks. Log the class with the attempt.

## Retry mechanics

- **In-process retry** is simple and keeps order, but blocks the partition or consumer while it sleeps. Use short delays only.
- **Retry topic/queue** preserves the main path. Publish to a delayed retry destination with an attempt header and a deadline, then consume it later. Ordering is not preserved across the hop unless you key carefully.
- **Broker redelivery** (nack/requeue) is cheap but often immediate and unbounded; combine it with a limit or a separate retry queue.
- **Exponential backoff with jitter** avoids synchronized retry waves. A fixed delay turns an outage into a periodic hammer.
- **A retry budget** caps retries as a fraction of successful traffic so a dependency failure cannot amplify load.
- **A per-message deadline** stops retries after a business-meaningful age, not only after a count.

Do not retry at several layers at once (client, handler, broker, caller). Choose one owner.

## Designing the DLQ

A dead-letter queue is an operational tool, not a trash can.

- **Naming**: include the source queue and environment, for example `payments.charge.dlq`.
- **Headers**: original queue, message id, attempt count, first/last error class and message, last attempt timestamp, schema version, correlation id.
- **Retention**: long enough to investigate and replay. Check the broker's maximum.
- **Alert**: DLQ depth or rate above zero for business-critical flows.
- **Owner**: a team and a runbook, not "the platform".
- **Access**: restricted; a DLQ can contain personal or payment data.
- **Poison vs transient**: separate queues if permanent failures would bury recoverable ones.

## Replay procedure

1. **Inventory.** Count by error class, age, message type and schema version. Sample payloads.
2. **Decide.** Fix and replay, transform and replay, or discard with a recorded reason. Never replay blindly.
3. **Verify idempotency.** The handler must survive a duplicate before replay. If the original attempt already applied the effect, replay will repeat it.
4. **Dry run.** Replay into a non-production consumer or a shadow path, or log what would happen.
5. **Rate limit.** Replay in small batches with a delay so the main consumer and downstream dependency stay healthy.
6. **Observe.** Watch lag, error rate and effect counts during and after.
7. **Rollback plan.** Know how to stop the replay and how to repair effects if it goes wrong.
8. **Record.** What was replayed, how many, what happened, what was discarded.

Replaying a DLQ that contains charges, emails or inventory changes without idempotency proof is a production incident in waiting. Require explicit approval.

## Testing

- Inject a permanent error: assert no retry storm and a DLQ entry with metadata.
- Inject a transient error that succeeds on the third attempt: assert bounded retries and one effect.
- Inject an always-failing message ahead of a valid one: assert the valid one proceeds after the poison is parked.
- Inspect the DLQ, run a scoped replay, and assert one effect and no flood.
- Fail the downstream for a sustained period: assert the retry budget prevents amplification.

## Common mistakes

- Retrying deserialization errors forever.
- Infinite retries that block a partition.
- A DLQ with no alert, so it fills silently.
- Replaying without checking that the original attempt already succeeded.
- Retry delays without jitter, synchronizing every worker.
- Losing the original headers when moving to a retry queue, making the DLQ useless.
