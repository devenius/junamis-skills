# Order state machine

## When to load this reference

Load when defining or reviewing order states, transitions, guards or terminal behavior, or when an operator asks why an order is stuck. Load it before adding a status value.

## Transition table shape

Every row needs a from-state, to-state, guard, actor, side effect and audit requirement.

| From | To | Guard | Side effect |
|---|---|---|---|
| draft | pending_payment | Lines priced, stock reserved, customer confirmed | Create payment intent |
| pending_payment | authorized | Provider confirms authorization | Record provider reference and authorized amount |
| pending_payment | failed | Provider declines or expires | Release reservation |
| authorized | paid | Capture succeeds or settlement confirmed | Record capture; emit order-paid event |
| authorized | cancelled | Before capture; void succeeds | Void authorization; release reservation |
| authorized | expired | Authorization window passed | Mark expired; request new payment |
| paid | fulfilling | Fulfillment allocation started | Emit pick/pack intent |
| fulfilling | fulfilled | All lines shipped | Record shipment completion |
| fulfilled | completed | Delivery or policy window passed | Close order |
| paid / fulfilling / fulfilled | partially_refunded | Refund less than captured | Record refund; emit return intent if restock |
| partially_refunded | refunded | Cumulative refund equals captured | Close financial side |
| any non-terminal | cancelled | Policy allows and no shipment conflict | Reverse or compensate |

Names may differ by platform. The guards and money meaning must not.

## Guards

- A transition is applied with a conditional update on the current state and a version, so two workers cannot both win.
- The provider reference and amount must exist before entering a paid state.
- A terminal state cannot be left except by an explicit, audited correction path.
- A cancellation after capture is a refund, not a cancellation.
- A refund does not imply a return was received; keep those facts separate.

## State history

Append a row for every transition: order ID, from, to, actor type and ID, reason code, amount delta, provider reference, correlation ID and timestamp. Write it in the same transaction as the order update. History is append-only; corrections are new rows.

## Terminal behavior

| State | Can still change? | What remains possible |
|---|---|---|
| completed | No | Refund within policy |
| cancelled | No | Refund only if a capture slipped through |
| refunded | No | Support notes and disputes |
| failed | No | A new order with a new key |

## Common modeling mistakes

- A single `status` string with values that mix payment, fulfillment and return concerns. Split into order, payment and fulfillment states if the platform does.
- Treating `paid` as `fulfilled`. Money and goods are different facts.
- Allowing any transition from any state through an admin endpoint.
- Storing only the latest state with no history.
- Using a boolean `refunded` that cannot represent partial refunds.

## Sources

- Shopify, *Order* and *FulfillmentOrder* lifecycle, accessed 2026-12-08.
- Stripe, *Payment Intents lifecycle*, accessed 2026-12-08.
- Adyen, *Online payments* capture, cancel and refund, accessed 2026-12-08.
