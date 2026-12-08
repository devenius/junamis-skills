# Outbox, inbox and sagas

Version anchor: pattern-level. Broker transaction and dedupe features differ by product and version; verify in Kafka 4.4.0, RabbitMQ 4.4.1 or SQS before designing on them (2026-12-08).

## The dual-write problem

A request writes to a database and publishes to a broker. There is no atomic commit across the two, so one can succeed while the other fails. Retrying can double the publish; not retrying can lose it. Neither order is safe:

- Publish then write: the write fails, the event is a lie.
- Write then publish: the publish fails, the event is missing.

The fix is to make the database the single source of truth for "what must be published" and let a relay do the publishing.

## Transactional outbox

1. In the same transaction as the business change, insert an outbox row: `id`, `aggregate_id`, `type`, `payload`, `created_at`, `published_at` (null), optional `partition_key` and `headers`.
2. A relay polls unpublished rows (or reads the database log via CDC), publishes them, and marks `published_at` only after a broker confirm.
3. Consumers dedupe by the event `id`, because the relay can publish and then crash before marking.
4. A cleanup job deletes published rows after a retention window longer than the reconciliation window.
5. A reconciliation job compares business state with delivered events for the gap window and repairs missing ones.
6. Order per aggregate: a single relay per aggregate, or an ordered index (`aggregate_id, id`), or accept reordering and make consumers tolerant.

### Relay choices

| Approach | Strength | Cost |
|---|---|---|
| Polling relay | Simple, portable | Latency, database load, batch tuning |
| CDC (log-based) | Low latency, no polling | Infrastructure, schema coupling, operation |
| Database trigger + queue | Immediate | Vendor-specific, harder to test |

Publisher confirms matter: marking before the broker confirms reintroduces the loss window. If the broker cannot confirm, use an idempotent producer keyed by the event id and accept duplicates.

### Outbox cleanup

Do not let the outbox grow forever. Published rows need a retention period that covers consumers that may lag, plus a backup if replay from the outbox is part of the recovery plan.

## Inbox

The consumer records the message id in a table inside the same transaction as its effect:

```
BEGIN;
  INSERT INTO inbox(message_id, consumer) VALUES ($1, $2) ON CONFLICT DO NOTHING;
  -- if inserted, apply the effect
  UPDATE ...
COMMIT;
```

If the insert conflicts, the message was already processed: skip. This gives effectively-once database effects even with at-least-once delivery. Expire old inbox rows after a window longer than the maximum redelivery and retention.

If the handler also emits a message, write to the outbox in the same transaction: inbox -> effect -> outbox, then ack. That is the standard "consume-transform-produce" chain without a distributed transaction.

## Sagas and process managers

A saga is a long-running business transaction across services, implemented as a sequence of local transactions with compensating actions. There is no rollback of an external effect; there is a new action that undoes or mitigates it.

**Orchestration**: one process manager owns the state machine, calls services, waits for replies, and decides the next step or compensation. Easier to reason about; the orchestrator is a component to scale and monitor.

**Choreography**: each service reacts to events and emits its own. More decoupled; the end-to-end flow is emergent and harder to debug.

Design checklist:

- Every step is idempotent, because it can be retried.
- Every step has a timeout and a defined outcome on timeout.
- Every compensating action is defined, and what to do when a compensation also fails.
- The process state is durable (database, not memory) and observable.
- A stuck saga has an alert and an operator runbook.
- The saga does not pretend to be atomic; it is eventually consistent and the user experience must reflect that.

## Exactly-once caveats

- **Broker transactions** (for example Kafka) can atomically consume, process and produce to the *same* broker cluster. They do not cover an external HTTP call, an email or a database outside the transaction.
- **Queue-level exactly-once processing** (for example SQS FIFO deduplication) is scoped to the queue and a deduplication window; it is not an end-to-end effect guarantee.
- **The only general guarantee** for external effects is idempotency at the effect boundary: unique constraint, conditional write, provider idempotency key.
- Write the claim with its scope: "exactly-once produce/consume within the Kafka cluster; the charge is idempotent by payment id".

## Verification

- Kill the producer between database commit and publish: the relay must publish after restart.
- Kill the relay after publish and before marking: the consumer must dedupe the duplicate.
- Kill the consumer after the effect and before ack: the inbox must prevent a second effect.
- Stop a saga step: the timeout and compensation must run.
- Reconcile a window: no missing and no doubled events.

## Common mistakes

- Marking the outbox row before the broker confirms.
- A relay that publishes concurrently without ordering, breaking per-aggregate order.
- An inbox without a unique constraint, so the race still duplicates.
- A saga with compensations that are not idempotent.
- Claiming exactly-once because the broker offers a transaction.
