# Processing, idempotency and reconciliation

## When to load this reference

Load when designing what happens after verification: deduplication, state transitions, out-of-order events, and converging local state with the provider through polling and settlement reports.

## The pipeline

```
receive -> verify -> persist raw event (unique event id) -> acknowledge 2xx
       -> queue -> process (idempotent transition) -> mark done
       -> reconcile pending/uncertain
```

Separate the acknowledgement from the business work. A slow handler causes provider timeouts and retries, which multiply the duplicate problem.

## Deduplication

Two levels are needed:

1. **Event level.** Insert the provider event ID under a unique constraint in the same transaction that records processing. A conflict means "already seen": return success without repeating effects.
2. **State level.** Two different events can describe the same payment change. Apply a guarded transition, for example `UPDATE ... SET status='paid' WHERE status IN ('pending')`, or compare the provider object's version or last-updated time.

Retention of the event record must cover the provider's retry window plus your replay window. If it expires early, an old retry can be applied twice.

## Idempotent effects

List every side effect: order fulfillment, email, ledger entry, entitlement, inventory, credit. For each:

- use a natural unique key (payment ID, ledger entry ID);
- write in a transaction with the dedupe record;
- make external effects idempotent or keyed;
- never send an email from a retried path without a sent-marker.

A webhook handler that is "idempotent" only because the provider rarely retries is not idempotent.

## Out-of-order events

Providers generally do not guarantee order, and timestamps may have second resolution.

Strategies:

- **Fetch current state.** On an event, retrieve the object from the provider and apply its current state, rather than the event's snapshot.
- **Monotonic transitions.** Define a state machine where `succeeded` does not regress to `requires_action`.
- **Version guard.** If the object exposes a version or created time, ignore older ones.
- **Defer.** Park an event that depends on a missing predecessor and retry with a bound.
- **Order-independent design.** Compute the desired state from the event plus the API, not from arrival sequence.

Do not use the event `created` timestamp as a total order; multiple events can share a second.

## Event semantics

Distinguish:

- **Notification:** "something changed; go look".
- **Command:** "do this now".

For money, prefer notification plus authoritative read. A signed event is trustworthy about its own content but may be a stale snapshot by the time it is processed.

## Reconciliation with polling

Webhooks are fast but not guaranteed. Reconciliation is the correctness backstop.

Sources:

- provider API read of the payment/subscription/invoice;
- provider event list, including undelivered events;
- settlement or payout reports;
- your own ledger and order state.

Design:

1. Periodically select payments in a non-terminal state older than a threshold.
2. Retrieve state from the provider.
3. Compare with local state and a settlement report where available.
4. Repair with the same idempotent transition used by the webhook path.
5. Record mismatches with a reason and an owner.
6. Alert on a mismatch that persists or grows.

Rate limits matter; poll with backoff and a bounded batch, not a tight loop.

## Settlement reconciliation

A payment can be `succeeded` while the payout is delayed, net of fees, or adjusted by refunds and disputes. Reconcile at the payout level:

- sum of payments minus fees minus refunds minus chargebacks plus adjustments should equal the payout;
- each payout line should map to a payment or adjustment;
- unmatched lines are investigated, not rounded away.

Store gross, fee, net, currency, exchange rate and payout ID.

## Refunds, disputes and partial states

- A refund is its own object with its own events; do not mutate the original payment to "refunded" blindly.
- Partial refunds can repeat; track the remaining amount.
- A dispute has a deadline and evidence; the event should create a task, not just a status.
- A payment can be partially captured or partially refunded; model amounts, not booleans.

## Testing

- Duplicate event: one effect.
- Two events, same object: one effect.
- Older event after newer: no regression.
- Event before its predecessor: deferred or resolved by fetch.
- Dropped event: reconciliation finds and repairs it.
- Payout mismatch: reported and assigned.
- Handler crash after effect, before ack: retry does not repeat the effect.
