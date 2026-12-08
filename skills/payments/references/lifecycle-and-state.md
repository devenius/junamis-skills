# Lifecycle and state

How to model a payment as a guarded state machine with one authority per fact.

## Why a state machine

Payment objects move through states driven by three different actors: the customer's browser, your server, and the provider. If the local database, the UI and the provider each keep their own idea of "paid", they will disagree. A state machine with guards and a named authority makes the disagreement impossible to hide.

## Authority

| Fact | Authority | Never trust |
|---|---|---|
| Money was collected | Provider object or verified signed event | The client's success page, a query string |
| Amount and currency | Provider object, checked against the server-computed intent | The request body |
| Refund completed | Provider refund object | The refund button's response alone |
| Subscription active | Provider subscription or invoice state, mapped to entitlements | A client-side flag |
| Dispute open | Provider dispute object | Email alone |

The provider is authoritative for money. Your server is authoritative for what the money buys. Reconcile the two; do not let either overwrite the other silently.

## A minimal internal model

Map every provider string to a small internal enum. Exact provider names differ by product and API version, so keep the mapping in one adapter.

| Internal state | Typical provider states | Terminal |
|---|---|---|
| `pending` | Created, requires payment method, requires confirmation | No |
| `requires_customer_action` | Requires action, requires capture (when authorization only) | No |
| `processing` | Processing, pending async settlement | No |
| `succeeded` | Succeeded, paid, captured | Yes for collection |
| `failed` | Failed, declined | No; a retry may create a new attempt |
| `canceled` | Canceled, expired | Yes |
| `refunded` | Refunded, partially refunded | Partly terminal |
| `disputed` | Disputed, under review | Separate track |

A failed attempt usually returns the intent to a retryable state at the provider. Model attempts separately from the intent so history is not lost.

## Guards and transitions

Every transition answers:

1. **Who may trigger it?** Provider event, server job, or user action.
2. **Is it allowed from the current state?** Reject illegal transitions rather than overwriting.
3. **Is it newer?** Compare an event ID and a monotonic sequence or the object's version.
4. **Is it idempotent?** Applying the same event twice yields the same state.

Example rules:

- `succeeded` is terminal for collection; a later `failed` event for an older attempt must not overwrite it.
- A refund reduces the refundable amount; over-refunding must be rejected by a constraint, not a check-then-act.
- `canceled` releases a hold; it cannot follow a captured payment without a refund.
- A dispute does not erase the original success; it opens a parallel track.

## Out-of-order events

Providers do not guarantee delivery order. Strategies, in order of preference:

1. **Re-fetch the object** on every event and apply its current state; the event is a trigger, not the payload of record.
2. **Compare version or sequence** and ignore older events.
3. **Store every event** in an append-only table keyed by event ID, then derive state.
4. **Reconcile with a poll** for any object that has not reached a terminal state within a bound.

Never apply a state from an event body without at least checking that it is not older than what you have.

## Idempotency keys

Generate one key per logical operation, server-side, before the first provider call:

- Persist `key -> (status, provider_object_id, response)` with a unique constraint.
- Concurrent requests with the same key wait for or return the first result.
- Retries reuse the key; a genuinely new charge uses a new key.
- Provider idempotency windows are finite (Stripe API v1 retains keys for at least 24 hours). A retry after the window is a new request, so reconcile before retrying late.

The mechanics of the key store belong to `database-transactions` and `backend-resilience`; the payment-specific rule is that the key identifies the business operation, not the HTTP request.

## Authorization versus capture

- **Authorize then capture** holds funds and gives you a window to validate the order before charging. The hold expires.
- **Capture immediately** is simpler but makes cancellation a refund.
- Track `authorized_amount`, `captured_amount` and `voided` separately.
- A capture can be partial; the remainder is voided, not refunded.

## Reconciliation states

Each local payment should carry a reconciliation status: `matched`, `missing_locally`, `missing_at_provider`, `amount_mismatch`, `currency_mismatch`, `duplicate`. A payment is not "done" until it is matched to a provider record and, where relevant, to a payout.
