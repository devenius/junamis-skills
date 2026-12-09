---
name: medusa-order-lifecycle
description: "Trace and change the transactional commerce path in Medusa 2.x: cart and line items, checkout completion, order creation and versioning, payment authorization, capture and refund, fulfillment and shipping options, inventory reservations, returns, exchanges, claims and the payment and fulfillment provider interfaces. Use when a cart will not complete, an order total or transaction is wrong, stock is reserved or released incorrectly, a return or refund must be built, or a provider must be integrated."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: medusa
  category: product-integrations
  kind: capability
---

# Medusa order lifecycle

## Purpose and activation

Outcome: a purchase path in Medusa where the cart, order, payment, fulfillment and inventory records agree at every step, every external effect is idempotent, and returns or refunds move money and stock deliberately.

Activate when:

- a cart, checkout, order creation or order edit must be built or debugged;
- payment authorization, capture, refund or webhook handling is in scope;
- fulfillment, shipment, tracking, return, exchange or claim behavior is wrong;
- inventory is reserved, released or restocked at the wrong time;
- a payment or fulfillment provider must be implemented or wired;
- order totals, transactions and payments disagree.

## When not to use

| Concern | Use instead |
|---|---|
| Product, price, region, promotion or tax configuration | `medusa-commerce` |
| Provider-specific gateway API, SDK or PCI scope | `payments-providers`, `payments-checkout`, `payments-security` |
| Platform-neutral order, cart or fulfillment invariants | `ecommerce-orders`, `ecommerce-cart`, `ecommerce-fulfillment` |
| Workflow SDK mechanics and compensation design | `medusa-workflows` |
| Storefront UI and SDK calls | `medusa-storefront` |
| Admin order screens | `medusa-admin` |
| API route, auth or RBAC implementation | `medusa-api` |
| Deployment, worker mode or Redis providers | `medusa-operations` |
| Notification or email delivery | `notifications`, `email` |

## Project discovery

| Area | Evidence to collect |
|---|---|
| Version | `@medusajs/medusa` from the lockfile; docs checked at 2.23.2 (npm) |
| Payment providers | Providers enabled per region; `pp_system` is a placeholder, not a real processor |
| Fulfillment providers | Installed providers, shipping options and profiles per stock location |
| Stock locations | Locations linked to sales channels; inventory levels per location |
| Cart | Region, sales channel, currency, line items, shipping methods, payment collection and sessions |
| Order | `OrderSummary` totals, transactions with `reference`/`reference_id`, version history |
| Returns | Return policy, return shipping option with `is_return`, refund rules, RMA flow |
| Checkout entry | `completeCartWorkflow` or a wrapper, its hooks and locks |
| Async infrastructure | Event provider, workflow engine, webhook endpoints, worker mode |
| Acceptance | The cart completion response, order state, transactions and reservations that prove success |

Version-dependent: payment session states, return rules and provider interfaces change between minors. Read the installed types and the matching docs.

## Workflow

1. **Draw the path before changing it.** Cart → payment collection/session → checkout completion → order → payment transaction → fulfillment → shipment → return/claim/exchange → refund. Name the module that owns each record.
2. **Keep the cart server-authoritative.** Line items snapshot product data, totals come from Medusa's calculation, and the cart is scoped to a region and sales channel. Never accept client totals.
3. **Prepare payment before completion.** A payment collection and at least one payment session must exist in a processable state. If the cart changed after the collection was created, refresh it so the session amount matches the new total.
4. **Complete the cart under a lock.** Run `completeCartWorkflow` inside `acquireLockStep`/`releaseLockStep` on the cart ID. The workflow is idempotent per cart ID, but concurrent callers still need the lock.
5. **Respect the completion order.** The order is created before the payment is authorized as the last operation. On failure, compensation cancels an uncaptured authorization or refunds a capture, unless a concurrent attempt already placed the order. Do not issue a second refund yourself.
6. **Never mutate the cart in a completion hook.** The workflow reads the cart once at the start and builds the order from that snapshot; a hook mutation is not reflected in the order or the payment amount. Change the cart in an earlier step instead.
7. **Read the completion result correctly.** The Store API response has a `type`: `order` means the order was placed, `cart` means completion failed with an `error`. A client redirect is not proof of payment.
8. **Reconcile money through transactions.** The order summary total minus the sum of transactions is the outstanding amount: positive means the customer owes, negative means a refund is owed. Refund transactions are negative and reference the Payment Module refund.
9. **Manage payment state through the Payment Module.** Authorization creates the payment; each capture and refund creates its own record. Use provider `data` for the third-party reference and verify webhooks before changing state.
10. **Fulfill through the Fulfillment Module.** Shipping options come from fulfillment sets, service zones, shipping profiles and rules; fulfill specific item quantities, then create shipments and tracking. Partial fulfillment is normal.
11. **Treat reservations as a lifecycle, not a number.** Order placement creates reservation items at the location tied to the sales channel; fulfillment consumes them; cancellation, failure and expiry release them. Custom reservations (for example event tickets) need explicit cleanup.
12. **Handle returns, exchanges and claims through the Order Module.** Request the return, calculate returnable quantity, use a return shipping option, receive items, then refund the `refund_amount`. Exchanges and claims also carry returns and may require additional payment.
13. **Implement provider interfaces deliberately.** A payment provider extends `AbstractPaymentProvider`; a fulfillment provider supplies options and fulfills shipments. Round-trip the provider's opaque data and make every call idempotent.
14. **Verify the whole path.** Test completion success, completion failure after authorization, duplicate completion, partial fulfillment, return with refund and provider rejection.

### Stage ownership

| Stage | Owner module | Key records |
|---|---|---|
| Cart and totals | Cart | Cart, LineItem, ShippingMethod, Address |
| Payment session and payment | Payment | PaymentCollection, PaymentSession, Payment, Capture, Refund |
| Order state and money trail | Order | Order, OrderItem, OrderSummary, OrderTransaction, Return |
| Goods and shipping | Fulfillment | Fulfillment, Shipment, ShippingOption, ShippingProfile, ServiceZone |
| Stock | Inventory + Stock Location | InventoryItem, InventoryLevel, ReservationItem, StockLocation |

### Completion and payment facts

| Fact | Consequence |
|---|---|
| Processable session states | `pending`, `requires_more`, `authorized`, `captured`, `pending_authorization` |
| Completion does not compare amounts | Refresh the payment collection when the cart total changed |
| Order is created before authorization | Failure compensation reverts payment |
| Completion is idempotent by cart ID | Repeated calls return the same order |
| Lock is not implicit for wrappers | Acquire and release it around the nested workflow |
| Zero-total cart covered by credit lines | Can complete without a payment session |
| Authorization is not capture | Capture and refund are separate records |
| Webhooks are asynchronous | Verify, dedupe and fetch the current provider object |

### Inventory states

| Record | Meaning |
|---|---|
| `stocked_quantity` | On-hand stock at a location |
| `reserved_quantity` | Portion of stocked stock unavailable to new orders |
| `incoming_quantity` | Expected stock; does not change availability |
| `ReservationItem` | A hold for an order or custom purpose at a location |

## Correctness, security and operations

**Correctness.** Completion, capture, refund, fulfillment and return are separate operations with separate records; never infer one from another. A return is not a refund and a refund is not a restock. Use order versioning for edits, returns and claims rather than mutating history. Read returnable quantity from the Order Module rather than recomputing it. Keep every money mutation idempotent and keyed by the provider reference.

**Security.** Returns can be requested from the Store API without customer authentication by default, so add access rules when returns are opened to the public. Verify webhook signatures over the raw body and reject unsigned or stale events. Authorize capture, refund, cancel and manual fulfillment by role and amount. Never log payment payloads, secrets or personal data.

**Performance and operations.** Do not hold a database transaction across a provider call. Queue webhook processing and return `2xx` after verification. Monitor stuck carts, failed completions, reservation leaks, refund failures, webhook lag and order-versus-payment drift. Run reconciliation against the provider's settlement report rather than the order total alone. Use the Redis workflow engine in production so long-running and retryable steps survive restarts.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Mutated cart in a completion hook | Order differs from the cart the customer saw | Move the change before completion; refresh the collection |
| Stale payment collection | Authorized amount differs from the cart total | Refresh the collection, then complete |
| Duplicate completion | Two orders or two charges | Lock the cart; rely on idempotency; reconcile |
| Orphaned authorization | Failure left a hold | Let compensation cancel it; verify with the provider |
| Double refund | Manual refund plus compensation | Check for a placed order before refunding; reconcile |
| Reservation leak | Stock held by a cancelled or abandoned order | Release on cancel/failure/expiry; audit reservations |
| Reservation over-release | Stock available twice | Release once, keyed by reservation ID |
| Return over-quantity | Order Module rejects the request | Respect fulfilled minus requested, received and dismissed |
| Return shipping option wrong | Return creation rejected | Use an option with the `is_return` rule |
| Refund reported success early | Customer told money returned prematurely | Model pending, succeeded and failed |
| Unverified webhook | Forged event changes payment state | Verify signature, dedupe, fetch current object |
| Direct order-total edit | Summary and transactions disagree | Change through workflows; reconcile |

Recovery: freeze the money and stock mutation, preserve the cart ID, order ID, transaction ID, reservation IDs and provider references, determine what actually moved, and repair with an idempotent workflow. Report `blocked` when provider access or settlement data is unavailable. Never claim a payment, refund, fulfillment or return ran unless the record or a test shows it.

## Verification and completion criteria

- **Checkout success:** cart with a test payment provider completes; response `type` is `order`; an order and transactions exist.
- **Checkout failure:** fail a step after authorization; assert the authorization is cancelled or the capture refunded, and no orphan remains.
- **Duplicate completion:** run completion twice and concurrently; assert one order.
- **Reservation lifecycle:** placing an order creates reservations; cancel releases them; fulfillment consumes them; a failed completion does not leak.
- **Partial fulfillment:** fulfill part of the order, ship it, and assert per-item fulfilled quantities.
- **Return and refund:** create a return with a valid return shipping option, receive items, refund within captured minus refunded, and assert the negative transaction.
- **Provider rejection:** simulate a declined capture or refund; assert the stored state is failed and no success is reported.
- **Webhook:** replay a signed event; assert one effect and no regression.
- **Evidence:** record the version, command, test name, IDs and observed states. Do not claim production money moved.

Complete when the path is exercised end to end in a test environment, reservations and transactions reconcile, duplicate and failure paths are proven safe, and every unverified provider behavior is listed.

## Related first-party skills

- `medusa` — family entry for architecture and version discovery.
- `medusa-commerce` — catalog, pricing, promotion and tax that feed cart totals.
- `medusa-workflows` — step, compensation, lock and retry mechanics used by the flows here.
- `medusa-api` / `medusa-storefront` / `medusa-admin` — where the path is exposed or operated.
- `medusa-operations` — providers, worker mode, Redis and deployment.
- `ecommerce`, `ecommerce-cart`, `ecommerce-orders`, `ecommerce-fulfillment` — platform-neutral invariants.
- `payments`, `payments-providers`, `payments-webhooks`, `payments-security` — money model and provider boundary.
- `database-transactions` — atomicity and concurrency for stock and money.
- `authentication-authorization` / `security` — access control for returns, refunds and admin actions.
- `observability` / `reliability` — reconciliation metrics and incident response.

## External recommendations

None apply from `catalog/external-skills.yaml`. The official `medusajs/medusa-agent-skills` repository declares no license and is link-only research; do not copy it. Use the official Medusa documentation and the provider's own reference.

## Sources

Checked 2026-12-09 against `@medusajs/medusa` 2.23.2 (npm latest); the docs update page lagged at 2.23.1. Official Medusa documentation:

- Cart Module and concepts: https://docs.medusajs.com/resources/commerce-modules/cart , https://docs.medusajs.com/resources/commerce-modules/cart/concepts
- Order Module and concepts: https://docs.medusajs.com/resources/commerce-modules/order , https://docs.medusajs.com/resources/commerce-modules/order/concepts
- Order transactions: https://docs.medusajs.com/resources/commerce-modules/order/transactions
- Order return: https://docs.medusajs.com/resources/commerce-modules/order/return
- Payment Module and payment records: https://docs.medusajs.com/resources/commerce-modules/payment , https://docs.medusajs.com/resources/commerce-modules/payment/payment
- Payment providers: https://docs.medusajs.com/resources/commerce-modules/payment/payment-provider
- Fulfillment Module and concepts: https://docs.medusajs.com/resources/commerce-modules/fulfillment , https://docs.medusajs.com/resources/commerce-modules/fulfillment/concepts
- Inventory Module and concepts: https://docs.medusajs.com/resources/commerce-modules/inventory , https://docs.medusajs.com/resources/commerce-modules/inventory/concepts
- Stock Location Module: https://docs.medusajs.com/resources/commerce-modules/stock-location
- `completeCartWorkflow` reference: https://docs.medusajs.com/resources/references/medusa-workflows/completeCartWorkflow
- Store API: https://docs.medusajs.com/api/store
- Admin API: https://docs.medusajs.com/api/admin

## Reference map

| File | Load when |
|---|---|
| [Cart and checkout](references/cart-checkout.md) | Building or debugging cart totals, payment sessions and cart completion. |
| [Orders and fulfillment](references/orders-fulfillment.md) | Order creation, transactions, payment capture, fulfillment and shipment. |
| [Returns and refunds](references/returns-refunds.md) | Designing returns, exchanges, claims, received quantities and refunds. |
| [Inventory and providers](references/inventory-and-providers.md) | Reservation/release behavior and payment or fulfillment provider interfaces. |
| [Sources](references/sources.md) | Confirming a version, state name or documented behavior. |
