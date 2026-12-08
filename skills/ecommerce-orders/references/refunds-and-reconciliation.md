# Refunds and reconciliation

## When to load this reference

Load when issuing a full or partial refund, handling a refund failure, deciding whether to restock, or reconciling a day of orders against the provider's settlement report.

## Refund preconditions

| Check | Rule |
|---|---|
| Order state | Captured or settled; not merely authorized |
| Refundable amount | `captured - already_refunded`, in the capture currency |
| Ownership | Order belongs to the current tenant and customer |
| Authorization | Role permits refund; amount threshold may require a second approver |
| Reason | Recorded as a reason code, not free text only |
| Idempotency | Provider call carries a key; local record carries the same key |
| Inventory | Separate decision: restock after receipt, not at refund click |

## Refund sequence

1. Compute the refundable amount from local captured and refunded totals.
2. Validate the requested amount and currency.
3. Create a local refund record in `pending` with key, amount, reason and actor.
4. Call the provider with an idempotency key.
5. Apply the returned status: `pending`, `succeeded`, `failed` or `requires_action` if the provider supports it.
6. Update the order to `partially_refunded` or `refunded` only on confirmed success.
7. Emit a return or restock intent if policy requires it.
8. Append audit rows for the request and the result.

A provider may return a refund that later fails. Model that transition; do not collapse pending into success.

## Refund states

| State | Meaning | Customer message |
|---|---|---|
| requested | Local record created, provider not yet called | Processing |
| pending | Provider accepted, funds not confirmed | Processing |
| succeeded | Provider confirms completion | Refunded |
| failed | Provider reports failure | Not refunded; support required |
| cancelled | Cancelled before completion | Not refunded |

Never tell a customer money is available based on a local request alone.

## Partial refunds and discounts

Refund the amount actually paid for the returned units, including the allocated discount and tax share, not the pre-discount list price. Persist per-line discount and tax shares on the order so a partial refund can be computed without recomputing promotions.

If the order had free shipping or a threshold discount, define whether a partial return invalidates it. Record the rule version used.

## Fees and settlement

Provider fees are read from the provider's balance or settlement report. Do not invent a fee percentage or assume fees are returned on refund. Reconcile:

`settled = captured - refunded - provider_fees + adjustments`

Record the provider's own identifiers for each component. A local ledger that cannot be tied to provider IDs is not reconciled.

## Restock and returns

A refund is a financial fact. A return is a logistical fact. A restock is an inventory fact. Keep three records:

- refund: money returned;
- return authorization: customer intends to send goods back;
- receipt and disposition: goods received, inspected and restocked or written off.

Do not restock at refund time unless the policy explicitly accepts the loss. Do not refund before receipt for high-value goods unless the risk is accepted and recorded.

## Reconciliation runbook

1. Choose a closed window and a timezone.
2. Pull provider payments, refunds, fees and payouts for the window.
3. Pull local orders and refunds for the same window using provider references.
4. Match by provider ID first, then by amount and date with a tolerance.
5. Classify: matched, local-only, provider-only, amount mismatch, state mismatch.
6. Investigate each class; do not bulk-edit money.
7. Record the run, counts and open items.

## Sources

- Stripe, *Refunds and cancellations*, accessed 2026-12-08.
- Stripe, *Balance transactions* and *Payouts*, accessed 2026-12-08.
- Shopify, *Return* and *Refund* objects, accessed 2026-12-08.
- Adyen, *Refund* and *Reversal*, accessed 2026-12-08.
