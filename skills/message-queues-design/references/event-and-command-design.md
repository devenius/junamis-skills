# Event and command design

Version anchor: conceptual. Broker capabilities named here must be checked against the installed Kafka 4.4.0, RabbitMQ 4.4.1 or SQS client (2026-12-08).

## Facts versus instructions

An **event** records a fact: `order.placed`, `payment.captured`, `user.email_changed`. It is in the past tense, it is true regardless of who listens, and it may have many consumers. Re-delivering it does not change the fact; the consumer must decide whether it already acted.

A **command** asks for an action: `reserve.inventory`, `capture.payment`, `send.receipt`. It has an intended owner, it may fail, and it may need a reply. Re-delivering it repeats an instruction, which is dangerous without an idempotency key.

A **document** carries state: `customer.updated` with a snapshot. It is useful for replication, but poor for behavior, because consumers cannot tell which change happened and may apply an old snapshot over a newer one.

Choose the type from the consumer's need:

- Consumers need to react to a change -> event.
- One owner must perform a task -> command.
- A replica needs current state -> document, with a version or timestamp, and consumers must reject stale versions.

## Naming

- Events: `<aggregate>.<past-tense-fact>`, for example `order.placed`, `invoice.paid`.
- Commands: `<verb>.<aggregate>` or `<aggregate>.<imperative>`, for example `reserve.inventory`, `order.cancel`.
- Include the bounded context if names would collide: `billing.invoice.paid`.
- Do not encode the consumer in the name (`send_email_to_fraud`); name the fact or intent, not the reaction.

## Envelope

Keep the envelope stable across types; the payload varies.

```json
{
  "id": "01J...ULID",
  "type": "order.placed",
  "version": 3,
  "occurred_at": "2026-12-08T10:15:00Z",
  "producer": "orders-api/1.14.2",
  "correlation_id": "checkout-7f3a",
  "causation_id": "01J...command-id",
  "key": "customer-42",
  "payload": { }
}
```

Rules:

- `id` is assigned once by the producer and survives retries and redelivery. It is the dedupe key.
- `version` is the schema version of `type`, not the application version.
- `occurred_at` is when the fact happened, not when it was published.
- `correlation_id` ties one business flow together; `causation_id` points to the message that caused this one. Together they reconstruct a distributed trace.
- `key` is the partition/order key and should be visible, not hidden in the payload.
- Trace context (for example W3C `traceparent`) may go in headers; keep it optional so messages remain readable without a tracer.
- Do not put secrets, full card numbers or unnecessary personal data in the payload.

## Payload

- Send the fields consumers need, plus the identity of the aggregate. Do not send the whole ORM row.
- Prefer explicit, stable names over database column names.
- Use ISO-8601 UTC timestamps and minor-unit integers for money with a currency field. Do not send floats for money.
- Include the aggregate id and version in the payload when order or staleness matters.
- Nullability is a contract: a field that is sometimes null must be documented, and consumers must handle it.

## Idempotency per type

- Events: dedupe by `id`, or by a natural key such as `(order_id, event_type, aggregate_version)`.
- Commands: dedupe by an explicit command key chosen by the caller, so a retry of the same instruction is recognized.
- Documents: compare the version and ignore older state.

## Common mistakes

- An "event" that is really a command to one consumer.
- A mutable snapshot where consumers need the specific change.
- A payload that duplicates the database schema and leaks internal columns.
- A missing `id`, forcing consumers to guess identity from the payload.
- Mixing envelope versions across message types.
- Using a timestamp as the dedupe key; two legitimate messages can share a millisecond.
