# Idempotency and payments

## When to load this reference

Load when creating orders from checkout, coordinating authorization and capture, or handling provider webhooks. Load it before writing a retry loop or a webhook handler.

## Order creation

| Decision | Safe default |
|---|---|
| Key source | Client-generated opaque key for checkout submit; server operation ID for internal retries |
| Scope | Tenant or customer plus operation plus key |
| Storage | Durable table in the same database as the order |
| Fingerprint | Hash of canonical cart, amount, currency and customer |
| Duplicate | Same fingerprint returns original order; different fingerprint conflicts |
| Concurrency | Unique constraint decides the winner; in-progress returns a defined conflict |
| Expiry | Documented retention; after expiry a new key is a new request |

Write the order and the idempotency state in one transaction, or derive the order from a unique business key. Never use an in-memory cache for this.

## Authorization

1. Create the provider object with an idempotency key and the exact amount and currency.
2. Confirm with the provider; the client redirect is not proof.
3. Read the provider status. Store the reference, authorized amount, status and expiry.
4. Move the order to `authorized` only after the provider confirms.
5. If declined, record the decline reason and release the reservation.

Authorization windows vary by card network, payment method, merchant region and provider. Read them from the provider's current documentation or the returned object; never assume seven days.

## Capture

| Situation | Action |
|---|---|
| Capture on fulfillment | Capture when the shipment is created, for the shipped amount |
| Capture on order | Capture immediately after authorization |
| Partial capture | Capture the supported amount; release the remainder |
| Capture fails | Keep the order unfulfilled; retry with the same idempotency key or open a new attempt |
| Authorization expired | Do not capture; create a new authorization and notify the customer |
| Multiple captures | Only where the provider supports multicapture; otherwise one capture |

A capture response is the source of truth for the captured amount. Store it; do not derive it from the order total.

## Webhook handling

1. Read the raw body without parsing or transformation.
2. Verify the signature with the endpoint secret and a timestamp tolerance.
3. Reject invalid or stale requests.
4. Return `2xx` quickly after verification and enqueue the work.
5. Deduplicate by event ID and by business effect.
6. Fetch the current provider object when the event is thin or arrives out of order.
7. Apply a monotonic transition; never move a terminal state backward.
8. Record the event, the applied effect and any discrepancy.

Provider delivery is at-least-once and not ordered. Duplicate and reordered events are normal, not exceptional.

## Reconciliation

Run a scheduled comparison over a closed time window:

- local orders in payment states versus provider objects;
- captured amount versus provider captured amount;
- refunded amount versus provider refunded amount;
- provider fees from the balance or settlement report;
- missing local orders for provider payments;
- local orders with no provider payment.

Record discrepancies with an owner. Do not auto-fix money without review.

## Test checklist

- [ ] Same key and payload twice: one order.
- [ ] Same key, different amount: conflict.
- [ ] Concurrent submit: one winner.
- [ ] Declined authorization: order failed, reservation released.
- [ ] Capture after expiry: rejected, no paid state.
- [ ] Duplicate webhook: one effect.
- [ ] Out-of-order webhook: no regression.
- [ ] Refund timeout retried with the same key: one refund.

## Sources

- Stripe, *Idempotent requests*, accessed 2026-12-08.
- Stripe, *Payment Intents lifecycle* and *Place a hold*, accessed 2026-12-08.
- Stripe, *Webhooks*, accessed 2026-12-08.
- Shopify, *Idempotent requests*, accessed 2026-12-08.
