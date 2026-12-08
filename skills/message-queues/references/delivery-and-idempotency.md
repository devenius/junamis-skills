# Delivery and idempotency

Version anchor: concepts below are broker-neutral. Where a broker feature is named,
confirm it in the installed version: Apache Kafka 4.4.0, RabbitMQ 4.4.1, or the Amazon
SQS Developer Guide (2026-12-08).

## Where duplicates and loss come from

Trace one message and mark every window:

```
producer --publish--> broker --deliver--> consumer --effect--> commit/ack
   (1)                  (2)               (3)          (4)        (5)
```

1. **Producer retry after an unknown publish result.** The publish may have succeeded
   even though the client saw an error. Without an idempotent producer or a dedupe key,
   the retry creates a second message.
2. **Broker replication or failover.** A message acknowledged to the producer can still
   be lost if durability settings trade safety for latency. Check the configured
   durability, not the marketing claim.
3. **Delivery timeout.** The consumer is alive but slow; the visibility timeout or
   session expires and the broker delivers the same message to another consumer. Two
   handlers now run concurrently.
4. **Crash after the side effect, before ack.** The effect happened; the broker does not
   know; the message is redelivered. This is the most common duplicate-charge path.
5. **Ack before the effect commits.** The reverse: the broker forgets the message and
   the effect never happens. This is the most common loss path.

Also consider: consumer rebalance while messages are in flight, batch ack where part of
the batch failed, and a DLQ replay that re-runs old messages.

## Ack timing

The safe rule is **commit the durable effect, then acknowledge**. When the effect and
the ack cannot be atomic (almost always, because the broker is remote):

- make the effect idempotent, so a redelivery is harmless;
- prefer manual ack over auto-ack for anything with a side effect;
- ack in batches only when a partial batch failure is handled; otherwise one failed
  message in a batch can be lost or replay the whole batch;
- for offset-based brokers, commit after processing. Auto-commit can advance past
  unprocessed messages;
- if the effect is a database transaction, consider recording the message id in the same
  transaction (inbox pattern) and acking after commit.

Never ack on receipt ("auto-ack") for work that can fail. A message that disappears on
a handler exception is worse than a duplicate.

## Idempotency

Idempotency means processing the same logical message twice produces the same state as
processing it once.

### Choosing the key

- Use a stable producer-assigned id, not a broker delivery id that changes on
  redelivery, and not a timestamp.
- Scope it to the effect: `charge:{paymentId}`, `ship:{orderId}:{lineId}`. A key that is
  too broad suppresses legitimate distinct work; one that is too narrow does not dedupe.
- Derive it from business identity when possible, so a producer retry and a consumer
  redelivery map to the same key.

### Storing the decision

| Mechanism | Use when | Caveat |
|---|---|---|
| Unique constraint on the effect table | The effect is one row | The insert itself is the dedupe; handle the conflict as success |
| Dedupe table with key, status and TTL | Multiple effects per message, or long processing | TTL must exceed the maximum redelivery window |
| Conditional update / state machine | The effect is a transition | Guard on the expected prior state |
| External provider idempotency key | Calling a payment or email API | The provider's window and scope are not yours |
| Stored response | The caller needs the same answer on retry | Must be written in the same transaction as the effect |

Handle the concurrent-duplicate case: two workers may both miss the dedupe check and
race to insert. The unique constraint must be the final arbiter, and the loser must
read the stored result rather than repeat the side effect.

### Ordering of effects

Write the dedupe record and the business effect in one transaction where they share a
database. If the external call must happen first, record intent, call, then record
result; a crash between call and record leaves an ambiguous state that needs
reconciliation by the provider's idempotency key or a query.

## Transactional outbox

The dual-write problem: a request writes to Postgres and publishes to the broker. One
can succeed while the other fails.

1. In the same database transaction as the business change, insert an outbox row with
   the event id, payload, destination and status.
2. A relay reads unpublished rows, publishes them, and marks them published only after
   a broker confirm.
3. Consumers dedupe by the event id, because the relay can publish twice when it crashes
   after publishing and before marking.
4. A cleanup job removes published rows after the retention window, and a reconciliation
   job compares database state with delivered events for the gap window.
5. Order rows per aggregate if the consumer needs order; a single relay with concurrent
   publishes can reorder.

Alternatives: change data capture from the database log (less application code, more
infrastructure), or a transactional broker if the database and broker truly share a
transaction (rare). For the mechanics of the database side, load
`database-transactions`; for the service boundary, `backend-background-work`.

## Inbox pattern

The consumer records the message id in a table inside the same transaction as its
effect. A second delivery finds the record and skips the effect. This gives effectively
once for database effects without relying on broker dedupe. Combine it with an outbox
when the handler also emits a new message.

## Verification

- Publish the same message twice; assert one row, one charge, one email.
- Kill the consumer after the effect and before ack; assert no second effect.
- Kill it after ack and before commit only if ack timing is suspected; assert detection.
- Force a visibility timeout with a slow handler; assert the concurrent duplicate is safe.
- Replay a DLQ entry after the fix; assert the effect is applied once.
- Inspect the dedupe TTL against the maximum redelivery and retention window.
