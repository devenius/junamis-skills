---
name: ecommerce-fulfillment
description: "Use when paid orders must become shipments: allocating inventory across locations, splitting an order into fulfillment units, buying or recording shipping, publishing tracking, handling partial shipments and backorders, and receiving returns with restock or write-off. Covers quantity invariants, idempotent carrier and tracking updates, webhook-driven delivery states and discovery of the commerce platform, warehouse and carrier APIs."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ecommerce
  category: product-integrations
  kind: capability
---

# Ecommerce fulfillment

## Purpose and activation

Deliver fulfillment as a quantity-accurate, auditable process: every paid line is allocated, shipped, tracked and either completed or returned, with no unit fulfilled twice and no stock restocked before it is received.

Activate when:

- a paid order must be allocated to one or more locations;
- an order must split into partial shipments, backorders or preorders;
- shipping rates, labels or carrier accounts must be selected or recorded;
- tracking numbers and delivery status must reach the customer;
- a return must be authorized, received, inspected and restocked or written off;
- fulfillment status disagrees with order status or inventory.

The task belongs here when the question is **where the goods are and how many moved**. It does not belong here when the question is what the order cost or whether payment was captured.

## When not to use

| Concern | Use instead |
|---|---|
| Order states, capture and refunds | `ecommerce-orders`; fulfillment consumes a paid order |
| Cart reservation and totals | `ecommerce-cart` |
| Product and variant modeling | `ecommerce-catalog` |
| Warehouse roles, bulk actions and audit policy | `ecommerce-admin` |
| Carrier SDK details for a detected provider | The carrier's official documentation; this skill owns the workflow |
| Payment provider refunds | `ecommerce-orders` and `payments` (planned) |
| Inventory database schema and isolation | `database` and `database-transactions` |
| Shipping-label UI and accessibility | `frontend-*` |

## Project discovery

| Area | Evidence to collect |
|---|---|
| Platform | Shopify, Medusa, Saleor, custom OMS or WMS; name it and its version. |
| Order source | How paid orders arrive, their line IDs and quantities, and the fulfillment state field. |
| Locations | Warehouses, stores, 3PLs, dropship suppliers and their inventory pools. |
| Inventory states | On hand, available, committed, incoming, damaged, reserved; which the platform exposes. |
| Allocation policy | Single-location, split shipment, proximity, priority, backorder and preorder rules. |
| Shipping | Carrier accounts, service levels, rate source, label purchase, packaging and dimensional weight. |
| Tracking | Carrier, tracking number, URL, status events, webhook or poll, delivery confirmation. |
| Returns | Return authorization, reason codes, receipt, inspection, disposition, restock and write-off. |
| Idempotency | Key or natural key for fulfillment creation, label purchase, tracking update and receipt. |
| Notifications | Transactional email or SMS boundary; delivery is not guaranteed at commit. |
| Acceptance | The shipped, partial, returned and reconciled scenario that proves completion. |

Version gate: fulfillment order models, inventory states, carrier APIs and tracking event names differ by platform, carrier and API version. Shopify's FulfillmentOrder, a WMS shipment and a carrier label API are not interchangeable. Read the pinned version.

## Workflow

1. **State the fulfillment contract.** For each order line: ordered quantity, allocated quantity, fulfilled quantity, returned quantity and restocked quantity, with the identity `fulfilled <= ordered` and `restocked <= returned`.
2. **Receive the paid order.** Fulfill only an order whose payment state permits it. Do not fulfill an authorization that has not been captured unless the business explicitly accepts the risk.
3. **Allocate inventory.** Choose locations by policy, reserve or commit quantity, and record the allocation. Allocation is not shipment; keep the facts separate.
4. **Create fulfillment units.** Group allocated lines by location, delivery method and ship-from. One order can have several fulfillment units, and each unit has its own lines and quantities.
5. **Select shipping.** Resolve service level and rate from the carrier or rate provider for the actual package. Store the quoted rate, the purchased label reference and the carrier account used.
6. **Ship and record.** Create the shipment with line quantities and the label or tracking reference. Decrement on-hand and committed together only once, in one transaction with the fulfillment record.
7. **Publish tracking.** Store carrier, tracking number, tracking URL and the event source. Update status from signed webhooks or a bounded poll; deduplicate by event ID.
8. **Handle partial and backorder.** Ship what is available, leave the remainder open, and record the reason. Do not mark the order fulfilled until every line is shipped or explicitly cancelled.
9. **Process returns.** Authorize the return, receive the units, inspect and choose disposition (restock, refurbish, write off). Restock only after receipt. Emit a refund intent to `ecommerce-orders`; do not refund silently here.
10. **Reconcile.** Compare ordered, fulfilled, returned and restocked quantities, and carrier shipments against local records. Investigate every mismatch.
11. **Verify with a partial-shipment and return scenario.** Ship one line, track it, return part of it, restock, and assert every quantity and state.

### Allocation and fulfillment decisions

| Decision | Safe default | Cost or caveat |
|---|---|---|
| Allocation timing | At payment confirmation | Early allocation ties stock to unpaid orders |
| Split shipment | Only when no single location can fill the order | More labels and higher shipping cost |
| Partial shipment | Allowed with an explicit remainder state | Customer communication must be clear |
| Backorder | Separate pool with a promised date | Reporting must not count it as available |
| Preorder | Separate pool and release date | Do not allocate before release |
| Label purchase | At pack time with an idempotency key | Reprinting can duplicate cost |
| Tracking source | Signed carrier webhook, poll as fallback | Polling has latency and rate limits |
| Restock | After receipt and inspection | Refunding early can lose goods |
| Write-off | Explicit disposition with reason | Silent shrinkage hides loss |

Financial and quantity invariants: `sum(fulfilled) <= ordered` per line; `sum(allocated) <= available` per location; a unit is never fulfilled twice; a unit is never restocked twice; `restocked <= received <= returned <= fulfilled`; a refund emitted for a return never exceeds the amount paid for those units.

## Correctness, security, performance and operations

### Correctness

- Fulfillment creation is idempotent by order, location and line set, or by a client key. A retry returns the existing shipment.
- Quantity updates use conditional writes or a version so two packers cannot ship the same unit.
- The order becomes `fulfilled` only when every line is fully shipped or cancelled with a recorded reason.
- Tracking events are applied monotonically; a late "in transit" event must not overwrite "delivered".
- Returns keep authorization, receipt, disposition and refund as separate records.
- Inventory movements are append-only; a correction is a new movement with a reason.

### Security

- Authorize fulfillment and return actions by role and location. A warehouse user at one site must not ship another site's stock.
- Verify carrier and platform webhook signatures on the raw body; reject unsigned or stale events.
- Carrier credentials and label files are secrets or sensitive documents; never log them or expose them through public URLs.
- Validate addresses and quantities server-side; do not trust a client-supplied line set.
- Rate-limit label purchase and return authorization; duplicate labels cost money.
- Redact customer addresses and phone numbers from logs and error messages.

### Performance and operations

- Index fulfillment units by order, location, status and created time; index inventory movements by variant and location.
- Keep label purchase outside the database transaction; persist an intent, call the carrier, then apply the result idempotently.
- Process tracking webhooks through a queue with a bounded pool; return `2xx` after verification.
- Monitor open fulfillments by age, label failures, tracking lag, return backlog, restock discrepancies and carrier error rates.
- Retain shipment and return records for dispute and tax windows; do not purge early.
- Version-dependent advice: inventory state names, fulfillment order statuses, carrier event codes and label formats vary. Verify them.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Double shipment | Two labels for one unit | Idempotent creation; cancel the duplicate label; reconcile cost |
| Overship | Fulfilled quantity exceeds ordered | Conditional quantity check; stop the pack line; recover or refund |
| Order marked fulfilled early | Unshipped lines disappear from the queue | Require all lines shipped or cancelled; add a completion guard |
| Tracking regression | Delivered changes back to in transit | Apply monotonic status; ignore stale events |
| Lost label | Paid label with no shipment record | Reconcile carrier billing against local shipments |
| Restock before receipt | Stock returns before goods arrive | Separate receipt from refund; add a receipt gate |
| Double restock | Same return received twice | Idempotent receipt by return line and quantity |
| Return without refund | Customer refunded but no record | Emit refund intent; reconcile returns to refunds |
| Split shipment confusion | Customer sees one tracking number for two parcels | Publish per-shipment tracking |
| Address invalid | Carrier rejects label | Validate at checkout and again at pack time |

Recovery: stop the pack or return path, preserve shipment and movement records, determine physical reality before changing digital state, repair with a reviewed and idempotent script, then re-run quantity reconciliation. Report `blocked` when carrier, warehouse or platform access is unavailable.

## Verification and completion criteria

- **Quantity identity:** for a multi-line order, assert ordered, allocated, fulfilled, returned and restocked quantities per line.
- **Partial shipment:** ship one line, assert the order remains partially fulfilled and the remainder stays open.
- **Idempotency:** repeat fulfillment creation and tracking update; assert one shipment and one status effect.
- **Tracking:** replay and reorder carrier events; assert monotonic status and no duplicate notification.
- **Return:** authorize, receive, inspect, restock and emit a refund intent; assert each record and quantity.
- **Authorization:** attempt to fulfill from a location or tenant the actor does not own; assert denial.
- **Reconciliation:** compare a day of shipments and returns to carrier and inventory records; list discrepancies.
- **Evidence:** record platform, carrier and API versions, test credentials and observed IDs. Do not claim a label was purchased or a parcel shipped unless the provider confirmed it.

Complete when allocation, fulfillment units, shipment quantities, tracking, partial and return flows are implemented with idempotent writes and monotonic status, and the quantity reconciliation holds.

## Related first-party skills

Load only what the task needs. `payments` is planned; `email` is ready. Use the first-party fallback for planned skills and record the gap.

| Skill | Load when | Boundary |
|---|---|---|
| `ecommerce` | The task spans order, fulfillment and returns | Family entry point |
| `ecommerce-orders` | Capture timing, refund and order state interact | Money and order lifecycle |
| `ecommerce-cart` | Reservation must become allocation | Stock hold semantics |
| `ecommerce-admin` | Warehouse roles, bulk ship and audit | Back-office controls |
| `ecommerce-catalog` | Variant dimensions or SKU identity is wrong | Product model |
| `database-transactions` | Inventory movement and shipment must commit together | Isolation and retry |
| `backend-business-logic` | Idempotency and side-effect placement | Use-case contract |
| `api-design-webhooks` | Carrier or platform webhook contract | Webhook surface |
| `email` | Shipment notification delivery | Notification channel |
| `observability` | Shipment, label and tracking signals | Telemetry |

## External recommendations

None. Fulfillment is first-party workflow logic; carrier and platform APIs are integration boundaries documented by their own references.

## Sources

- Shopify, *FulfillmentOrder* lifecycle and inventory states, accessed 2026-12-08: https://shopify.dev/docs/api/admin-graphql/latest/objects/FulfillmentOrder
- Shopify, *InventoryLevel* and quantity states, accessed 2026-12-08: https://shopify.dev/docs/api/admin-graphql/latest/objects/InventoryLevel
- Shopify, *Return* object and return lifecycle, accessed 2026-12-08: https://shopify.dev/docs/api/admin-graphql/latest/objects/Return
- Shopify, *Apps in orders and fulfillment*, accessed 2026-12-08: https://shopify.dev/docs/apps/build/orders-fulfillment
- Stripe, *Refunds* (for the refund boundary), accessed 2026-12-08: https://docs.stripe.com/refunds
- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-08: https://www.postgresql.org/docs/current/transaction-iso.html

## Reference map

| File | Load when |
|---|---|
| [Allocation and inventory](references/allocation-and-inventory.md) | Allocating across locations, splitting orders and reconciling stock |
| [Shipping and tracking](references/shipping-and-tracking.md) | Choosing rates, buying labels, publishing and updating tracking |
| [Returns and partial fulfillment](references/returns-and-partial-fulfillment.md) | Partial shipment, backorder, return receipt, disposition and restock |
| [Failure modes](references/failure-modes.md) | A shipment, tracking or return defect needs a cause and recovery |
| [Sources](references/sources.md) | Confirming a platform, carrier or inventory-state detail |
