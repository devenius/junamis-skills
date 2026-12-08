# Allocation and inventory

## When to load this reference

Load when allocating a paid order, splitting it across locations, handling backorder or preorder, or reconciling inventory after shipment. Load it before introducing a new inventory state.

## Quantity ledger

Model inventory as an append-only movement ledger plus a current projection. Movement types:

| Movement | Effect on on-hand | Effect on available |
|---|---|---|
| Receive | Increase | Increase |
| Reserve | None | Decrease |
| Release reservation | None | Increase |
| Ship | Decrease | Decrease (committed consumed) |
| Return received | Increase | Increase or hold |
| Damage or write-off | Decrease | Decrease |
| Adjustment | Increase or decrease | Same, with reason |

Never update a single `stock` integer without a movement that explains it.

## Allocation policy

| Policy | Use when | Note |
|---|---|---|
| Single location | One site can fill the order | Simplest and cheapest |
| Proximity | Customer location matters | Needs geodata and rate lookup |
| Priority | Contractual or cost-based | Document the priority order |
| Split shipment | No single site can fill | More labels; communicate per parcel |
| Backorder | Sell beyond available with a date | Separate pool; do not count as available |
| Preorder | Release date before stock | Separate pool; do not allocate early |

## Allocation algorithm

1. Read order lines and required quantities.
2. Select candidate locations by policy, excluding inactive or blocked sites.
3. For each line, reserve up to the required quantity from each candidate, respecting the available quantity.
4. Record an allocation intent before committing inventory if the platform requires an external call.
5. Commit reservations in one transaction per location or one serializable transaction.
6. If quantity remains, create a backorder or split remainder and record the reason.
7. Emit fulfillment units grouped by location and delivery method.

Use conditional updates or row locks. A read-then-write allocation races under concurrent orders.

## Fulfillment units

A fulfillment unit is the work to be done at one location for one delivery method. It carries line quantities, not the whole order. An order may have several units; each unit has its own status, shipment and tracking.

| Unit state | Meaning |
|---|---|
| open | Allocated, not started |
| in_progress | Picking or packing |
| shipped | Handed to carrier with tracking |
| delivered | Carrier confirms delivery |
| cancelled | Work stopped; stock released or reassigned |
| returned | Goods came back |

## Reconciliation

Compare per variant and location:

- ledger-derived on-hand versus physical count;
- open reservations versus allocated unfulfilled quantity;
- shipped quantity versus orders marked fulfilled;
- return receipts versus restocked quantity;
- damage/write-off versus reported shrinkage.

Investigate differences before adjusting. A manual adjustment without a reason destroys the audit trail.

## Sources

- Shopify, *InventoryLevel* and inventory quantity states, accessed 2026-12-08.
- Shopify, *FulfillmentOrder* routing and lifecycle, accessed 2026-12-08.
- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-08.
