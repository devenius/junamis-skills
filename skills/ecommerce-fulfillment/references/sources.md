# Fulfillment sources and version notes

## When to load this reference

Load when a fulfillment claim depends on a platform's fulfillment-order model, inventory states, carrier event codes or return lifecycle. Confirm the installed platform and carrier versions first.

## Verified anchors

Checked 2026-12-08.

| Source | What it establishes | Caution |
|---|---|---|
| Shopify FulfillmentOrder | Order routing, fulfillment units, holds, cancellation requests | Admin API 2026-10 on the page; statuses evolve |
| Shopify InventoryLevel | Available, on-hand, incoming and committed quantity states | State names and query arguments are versioned |
| Shopify Return | Return statuses, reverse fulfillment and refund linkage | Return apps add process around the object |
| Shopify orders and fulfillment guide | Inventory, order management, routing and returns app types | Conceptual, not an API contract |
| Carrier APIs | Rate, label, tracking and void operations | Each carrier differs; never generalize |
| Stripe Refunds | Refund boundary for returned goods | Refund is not a return or restock |

## Version discovery

- Read the commerce platform's Admin API version and the fulfillment app's scopes.
- Read the carrier API version and the account's contracted services.
- Confirm which inventory states the platform exposes and which are writable.
- Confirm whether fulfillment orders are created automatically or by the app.
- Confirm the tracking event source and signature scheme.

## Behaviors not to assume

Do not assume that creating a fulfillment closes the order, that a partial shipment updates the remainder, that a return automatically restocks, that a refund restores stock, or that a carrier sends events in order. Each is platform- or carrier-specific and must be verified.

## Dated source register

| Date accessed | Source | Use |
|---|---|---|
| 2026-12-08 | https://shopify.dev/docs/apps/build/orders-fulfillment | Fulfillment app types and lifecycle |
| 2026-12-08 | https://shopify.dev/docs/api/admin-graphql/latest/objects/FulfillmentOrder | Fulfillment unit and status model |
| 2026-12-08 | https://shopify.dev/docs/api/admin-graphql/latest/objects/InventoryLevel | Inventory quantity states |
| 2026-12-08 | https://shopify.dev/docs/api/admin-graphql/latest/objects/Return | Return lifecycle |
| 2026-12-08 | https://docs.stripe.com/refunds | Refund boundary |
| 2026-12-08 | https://www.postgresql.org/docs/current/transaction-iso.html | Allocation concurrency |

## Sources

- Shopify, orders and fulfillment documentation, accessed 2026-12-08.
- Shopify, FulfillmentOrder, InventoryLevel and Return object references, accessed 2026-12-08.
- Stripe, Refunds, accessed 2026-12-08.
- PostgreSQL 19, Transaction Isolation, accessed 2026-12-08.
