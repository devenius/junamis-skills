# Returns and partial fulfillment

## When to load this reference

Load when an order ships in parts, when a line remains open after shipment, or when a customer return must be authorized, received and restocked. Load it before connecting refunds to inventory.

## Partial fulfillment

| Situation | Behavior |
|---|---|
| One line fully shipped from one location | Fulfill that line; keep other lines open |
| One line split across locations | Create one fulfillment unit per location with quantities |
| Some quantity unavailable | Ship available, record backorder with a date |
| Preorder not released | Do not allocate or ship before the release date |
| Remaining line cancelled | Record cancellation reason; release allocation |
| All lines shipped or cancelled | Order may transition to fulfilled |

The order completion guard must check every line, not just the presence of one shipment. A partial shipment that silently completes the order hides unshipped goods.

## Return lifecycle

| Stage | Record | Owner |
|---|---|---|
| Request | Return authorization, reason, lines, quantities | Customer service or customer |
| Approve or decline | Decision, actor, timestamp | Support policy |
| In transit | Reverse shipment, carrier, tracking | Logistics |
| Received | Receipt, received quantities, condition | Warehouse |
| Inspect and disposition | Restock, refurbish, write off, quarantine | Warehouse |
| Refund | Amount and provider reference | Orders and payments |
| Close | Final quantities and notes | Support |

Each stage is separate. A refund is not a receipt; a receipt is not a restock; a restock is not a refund.

## Return quantity invariants

- `returned <= fulfilled` per line.
- `received <= authorized` per return line.
- `restocked <= received` per line.
- `refunded_for_return <= paid_for_those_units`.
- A unit cannot be restocked twice for the same return line.

## Disposition rules

| Condition | Disposition | Inventory effect |
|---|---|---|
| Unopened, resellable | Restock | Increase available |
| Opened, complete | Restock or refurbish per policy | Increase available or quarantine |
| Damaged | Write off | No increase; record loss |
| Wrong item | Quarantine and investigate | No increase until resolved |
| Hygiene or regulated | Write off per policy | No increase |
| High-value | Inspect before refund | Refund gated on receipt |

## Refund boundary

Emit a refund intent with the order, return line and amount. `ecommerce-orders` validates the cap against captured minus refunded and calls the provider. Fulfillment must not call the payment provider directly, and must not mark a refund as complete based on a local intent.

Refund the amount actually paid for the returned units, including allocated discount and tax share, not the current catalog price.

## Return fraud and abuse

- Enforce a return window and a per-customer limit.
- Require proof of purchase or order lookup.
- Do not refund to a different destination than the original payment method.
- Flag serial returners per policy and local law; do not build shadow bans without review.
- Record condition evidence for high-value items.

## Reconciliation

- Returns authorized but never received: follow up or close per policy.
- Received but never refunded: support queue.
- Restocked but inventory unchanged: movement bug.
- Refunded but not received: risk exposure; review the policy.

## Sources

- Shopify, *Return* object and return lifecycle, accessed 2026-12-08.
- Shopify, *Returns apps* and reverse fulfillment, accessed 2026-12-08.
- Stripe, *Refunds*, accessed 2026-12-08.
