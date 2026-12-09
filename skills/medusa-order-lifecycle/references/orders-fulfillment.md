# Orders and fulfillment

## When to load this reference

Load when working on order creation, order totals and transactions, payment capture, fulfillment, shipment or partial fulfillment.

## Order records

| Record | Role |
|---|---|
| `Order` | Purchased items, customer, addresses, payment and shipping context, version |
| `OrderItem` / `OrderLineItem` | Versioned item plus its underlying line snapshot (product, price, adjustments, tax) |
| `OrderSummary` | Totals as a JSON object, including `total`, `subtotal`, tax and shipping |
| `OrderShippingMethod` | Shipping method with provider `data` passed to fulfillment |
| `OrderTransaction` | Payment-process event: `reference` (for example `capture` or `refund`) and `reference_id` |
| `Return` | Returned items and refund amount, linked to exchange or claim |

## Money identity

The Order Module does not process payments; the Payment Module does. The order records transactions that point at payment records.

`outstanding = OrderSummary.total - sum(OrderTransaction.amount)`

| Result | Meaning |
|---|---|
| 0 | No outstanding amount |
| > 0 | Customer owes the merchant |
| < 0 | Merchant owes the customer a refund |

Refund transactions have a negative amount and `reference: refund`. To compute refunded total, filter transactions by reference and sum absolute amounts.

Do not mutate an order's totals to "fix" a difference. Reconcile the transactions against the Payment Module records and the provider.

## Payment capture

- Authorization creates a payment; capture creates one or more `Capture` records. Incremental capture is supported.
- Capture only up to the authorized amount and record the provider reference.
- Capture timing is a business decision (on order or on fulfillment); be consistent.
- A refund creates a `Refund` record and can be repeated, up to captured minus refunded.
- The payment's `data` carries provider state from authorization and is passed back on capture/refund.

## Fulfillment model

| Record | Role |
|---|---|
| Fulfillment set | Form of fulfillment, such as shipping or pick-up |
| Service zone | Geographic areas where options are offered |
| Geo zone | Country, province, city restriction; province lower-case ISO 3166-2 |
| Shipping profile | Item type grouping that links items to shipping options |
| Shipping option | Price and rules for a method; return options set `is_return` |
| Fulfillment | Items, location, provider and labels for a shipment |
| Shipment | The dispatched package and tracking |

## Fulfillment workflow

1. Verify the order is paid or the business allows fulfillment before capture.
2. Select the provider and location that can serve the items.
3. Fulfill specific item quantities; do not fulfill more than ordered minus already fulfilled.
4. Create the shipment and tracking.
5. Let inventory consume the reservations for fulfilled quantities.
6. Emit notifications through subscribers, not inline in the fulfillment transaction.

Partial fulfillment is normal: an order can have several fulfillments and shipments, and can be closed with unshipped lines only by an explicit decision.

## Correctness and operations

- Track per-line ordered, fulfilled, returned and cancelled quantities.
- Provider calls are slow and can time out; do not hold a database transaction open across them.
- Store provider IDs and labels, and make retries idempotent.
- A fulfillment provider's `data` round-trips from the order shipping method; keep it serializable and free of secrets.
- Notify customers only from confirmed state, never from a client-side assumption.
- Audit who captured, fulfilled, cancelled or edited an order.

## Failure modes

| Failure | Symptom | Recovery |
|---|---|---|
| Fulfilled before payment | Goods shipped, payment failed | Policy gate; capture or authorize first |
| Over-fulfillment | More shipped than ordered | Enforce per-line remaining quantity |
| Duplicate shipment | Retry creates two | Idempotency key; provider lookup |
| Capture after authorization expiry | Order looks paid but funds released | Detect expiry; new authorization |
| Transaction mismatch | Summary differs from transactions | Reconcile; do not edit totals |
| Reservation not consumed | Stock still held after shipment | Consume by reservation ID |
| Provider data lost | Unable to ship with provider | Persist `data` from the shipping method |

## Verification

- Capture the exact authorized amount; assert payment and order transaction records.
- Fulfill part of an order; assert remaining quantities and one shipment.
- Retry fulfillment; assert one shipment.
- Attempt over-fulfillment; assert rejection.
- Compare order summary, transactions and payment records for a net identity.
