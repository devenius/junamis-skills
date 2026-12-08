# Failure modes (cross-boundary)

Use this file when a symptom could belong to the broker, the client, the handler or the
database. Each entry gives a cause, a detection method and a recovery step.

## Duplicate work

**Symptom**: two charges, two emails, inventory decremented twice.

- Cause: at-least-once delivery plus a non-idempotent handler; visibility timeout shorter than processing; producer retry after an ambiguous publish; batch ack replay; DLQ replay.
- Detect: search the effect store for the same message id or business key twice; inject a duplicate in a staging environment; compare broker delivery counts with effect counts.
- Recover: stop the consumer, add an idempotency key with a unique constraint, backfill the dedupe records for the window, then resume with a lower concurrency. Replaying the duplicate after the fix must be a no-op.
- Prevent: dedupe TTL longer than the maximum redelivery window; effect and dedupe in one transaction.

## Lost work

**Symptom**: a message was consumed but the effect is missing.

- Cause: ack before commit; auto-ack on exception; offset committed past unprocessed messages; retention expired a backlog; a poison message silently discarded.
- Detect: reconcile broker offsets or delivery logs against effect rows for a time window; kill the consumer between ack and commit.
- Recover: restore from the outbox or the source event log, replay into an idempotent consumer, and reconcile.
- Prevent: commit-then-ack; manual ack; retention alarms on age, not only depth.

## Backlog and expiry

**Symptom**: lag or depth grows; messages disappear from the queue without being processed.

- Cause: producer rate above consumer capacity; downstream latency; a poison message blocking a partition; retention shorter than the drain time.
- Detect: age of the oldest message, lag per partition, processing rate vs publish rate, retention setting.
- Recover: remove or park the blocking message, scale consumers within downstream capacity, shed low-priority work, and extend retention only with a disk-capacity justification.
- Prevent: autoscale on age, a DLQ, load shedding at the edge, and an alert before retention expiry.

## Poison message

**Symptom**: one message retries forever and starves later messages.

- Cause: malformed payload, incompatible schema, a permanent downstream error, or a bug triggered by one input.
- Detect: redelivery count, queue age with a flat processing rate, DLQ depth.
- Recover: cap attempts, move it to a DLQ, fix the cause, replay with a dry run.
- Prevent: validate on ingest, classify permanent errors, and never retry a permanent failure.

## Ordering violation

**Symptom**: an update arrives before the create, or a cancel before the order.

- Cause: per-key messages spread over partitions; concurrency greater than one; retry that skips ahead; rebalance during processing.
- Detect: log the key and sequence per message, then scan for inversions.
- Recover: make the handler order-tolerant (state machine, version field), or serialize per key during the repair.
- Prevent: key by entity, cap concurrency per key, and design handlers for out-of-order delivery.

## Dual-write inconsistency

**Symptom**: a database row exists without its event, or an event without its row.

- Cause: publish and write in one request without a shared transaction.
- Detect: reconciliation query comparing the outbox or event log with the database state.
- Recover: rebuild the missing events from the database, dedupe on the consumer, and repair the window.
- Prevent: outbox plus relay with publisher confirms and idempotent consumers.

## Retry amplification

**Symptom**: the dependency is failing and load rises instead of falling.

- Cause: unlimited retries, no jitter, retries at several layers, or a long visibility timeout hiding in-flight duplicates.
- Detect: attempts per second, in-flight count, dependency error rate, latency.
- Recover: disable retries temporarily, drain, fix the dependency, then reintroduce with a budget.
- Prevent: bounded attempts, exponential backoff with jitter, a circuit breaker and one retry layer.

## Unsafe operations

**Symptom**: someone proposes purging a queue, resetting an offset, deleting a topic or replaying a DLQ to "make the dashboard green".

- Cause: pressure to restore metrics rather than to restore correctness.
- Detect: any destructive verb without an inventory, approval or backup.
- Recover: stop. Inventory the messages, classify them, decide replay versus discard, take a payload backup if possible, rate-limit the replay, verify idempotency, and document rollback.
- Prevent: restrict purge and offset-reset permissions, require a second approver, and keep a replay runbook.

## Reporting blocked work

When the broker version, ack mode or ordering requirement cannot be established, say
what is missing, what you could not verify, and which decision depends on it. Do not
guess a default and present it as fact.
