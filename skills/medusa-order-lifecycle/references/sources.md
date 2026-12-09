# Order lifecycle sources and version notes

## When to load this reference

Load when a claim depends on a Medusa version, a payment session state, a return rule or a documented workflow behavior.

## Verified anchors

Checked 2026-12-09. `@medusajs/medusa` was 2.23.2 on npm; the documentation update page stated 2.23.1. Documentation is a snapshot, not proof of a project's configuration or provider behavior.

| Source | What it establishes | Version note |
|---|---|---|
| Cart Module / concepts | Cart, line items, addresses, shipping methods; currency from region; mismatch rejected since 2.21.0 | 2.21.0 behavior |
| Order Module / concepts | Order, items, shipping methods, `OrderSummary`, transactions | Checked 2026-12-09 |
| Order transactions | Outstanding amount formula; refund transaction negative and referenced | Checked 2026-12-09 |
| Order return | Return, ReturnItem, received/damaged quantity, returnable calculation, `is_return`, version increments | Checked 2026-12-09 |
| Payment Module | Payment collection, session, payment, capture and refund records; provider data | Checked 2026-12-09 |
| Payment provider | `AbstractPaymentProvider`; `pp_system`; per-region enablement; provider ID format | Checked 2026-12-09 |
| Fulfillment Module / concepts | Fulfillment set, service zone, geo zone, shipping profile, shipping option | Checked 2026-12-09 |
| Inventory Module / concepts | Inventory item, level, reservation item; stocked/reserved/incoming; location link | Checked 2026-12-09 |
| Stock Location Module | Locations linked to sales channels | Checked 2026-12-09 |
| `completeCartWorkflow` reference | Processable session states; no amount validation; order before authorization; compensation; idempotency; lock requirement; hook mutation warning; `order.placed`; `reservation-item.created` since 2.18.0 | Version-dependent |

## Version facts

- npm latest `@medusajs/medusa`: **2.23.2**, engines **node >=22.22.0**, MIT.
- Docs update page at check time: **2.23.1**.
- Cart/region currency enforcement: **v2.21.0**.
- `reservation-item.created` event: **v2.18.0**.
- Multiple shipping methods in one request: **v2.16.0**.
- `line_item_metadata`: **v2.16.0**.
- Cart and order locale: **v2.12.3**.
- completeCart validation and compensation behavior is documented for the current minor; re-verify after upgrades.

## Behaviors that require discovery

- Which payment providers are enabled in each region, and whether a test provider is used.
- Which fulfillment providers and shipping options exist per location.
- Whether stock locations are linked to the sales channels in use.
- Whether returns require authentication in this project.
- The project's capture timing and refund policy.
- Whether the workflow engine and event module are Redis-backed in production.
- The cart completion wrapper, its hooks and its lock handling.

## Dated source register

- https://docs.medusajs.com/resources/commerce-modules/cart
- https://docs.medusajs.com/resources/commerce-modules/cart/concepts
- https://docs.medusajs.com/resources/commerce-modules/order
- https://docs.medusajs.com/resources/commerce-modules/order/concepts
- https://docs.medusajs.com/resources/commerce-modules/order/transactions
- https://docs.medusajs.com/resources/commerce-modules/order/return
- https://docs.medusajs.com/resources/commerce-modules/payment
- https://docs.medusajs.com/resources/commerce-modules/payment/payment
- https://docs.medusajs.com/resources/commerce-modules/payment/payment-provider
- https://docs.medusajs.com/resources/commerce-modules/fulfillment
- https://docs.medusajs.com/resources/commerce-modules/fulfillment/concepts
- https://docs.medusajs.com/resources/commerce-modules/inventory
- https://docs.medusajs.com/resources/commerce-modules/inventory/concepts
- https://docs.medusajs.com/resources/commerce-modules/stock-location
- https://docs.medusajs.com/resources/references/medusa-workflows/completeCartWorkflow
- https://docs.medusajs.com/api/store
- https://docs.medusajs.com/api/admin
- https://docs.medusajs.com/learn/update
- https://registry.npmjs.org/@medusajs/medusa/latest

All accessed 2026-12-09.
