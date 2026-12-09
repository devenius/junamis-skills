---
name: ecommerce
description: "Build and review commerce systems with consistent business rules: catalog and variants, pricing and currency, cart totals, inventory consistency, order state machines, payments and refunds, fulfillment, returns and admin controls. Use when a commerce task spans several areas, the child skill is not yet chosen, or totals, stock, order state or money movement must be made consistent. Discovers the commerce platform and payment provider before advising."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ecommerce
  category: product-integrations
  kind: domain
---

# Ecommerce

## Purpose and activation

Outcome: a commerce flow whose numbers reconcile and whose states are honest. The family frames the problem, selects the smallest set of commerce capabilities, and states the invariants every child must preserve: money is exact, prices are snapshotted at purchase, stock cannot be sold twice, order state changes are explicit and auditable, and refunds never exceed what was captured.

Activate when:

- The task spans catalog, cart, checkout, orders, payments, fulfillment or admin and the specific child is not yet chosen.
- Totals disagree between cart, order, payment provider and ledger.
- Inventory oversells, reservations leak, or availability is computed differently in different places.
- An order can reach an impossible state, or a refund/fulfillment replays and duplicates.
- A commerce feature must be added without breaking existing orders or historical prices.
- A commerce system needs a consistency, idempotency or audit review before launch or peak season.

Deactivate once the task resolves to one area; load that child directly.

## When not to use

- **Payment-provider integration, SDK calls, webhooks or PCI scope.** Use `payments` for provider mechanics; this family defines the commerce contract the provider must satisfy.
- **Authentication, sessions or customer identity.** Use `authentication-*`; commerce permissions build on them.
- **Application authorization policy or admin RBAC design.** Use `authentication-authorization`; this family names the commerce actions that need it.
- **Tax calculation rules or jurisdictional law.** Use the detected tax service and `security-privacy`; this family defines the boundary and the snapshot.
- **Shipping-carrier integration, label APIs or rate shopping.** Use the detected carrier or logistics integration; this family owns the fulfillment state.
- **Storefront UI, design system or accessibility.** Use `frontend-*`.
- **Database schema, transactions or isolation mechanics.** Use `database-modeling` and `database-transactions`; this family states the invariants they must enforce.
- **A live payment outage or fraud incident.** Use `reliability-incident-response` and `security` first.

## Project discovery

Record what you actually observe. Never assume a provider, currency, tax model or state machine.

| Area | Evidence to collect |
|---|---|
| Platform | Custom build, Shopify, WooCommerce, Medusa, Saleor, commercetools or other; version and hosting model. |
| Payment provider | Stripe, Adyen, PayPal, Paystack, Flutterwave or other; API version, SDK version, account mode (test/live). |
| Catalog model | Products, variants, options, SKUs, categories, collections, media, publish state and localization. |
| Pricing | Currency set, tax-inclusive or exclusive, price books, discounts, promotions, rounding and historical prices. |
| Cart | Persistence (cookie, session, server), line identity, quantity rules, merge behavior, expiry. |
| Inventory | Locations, on-hand, reserved, committed, backorder policy, reservation expiry and sync source. |
| Orders | State fields, transitions, who may change them, snapshots, cancellation and edit rules. |
| Payments | Authorization/capture model, partial capture, refunds, disputes, payout reconciliation. |
| Fulfillment | Warehouses, partial shipments, tracking, returns, exchanges, restock policy. |
| Admin | Roles, approval thresholds, audit log, bulk operations, support tooling and impersonation. |
| Constraints | Currencies, tax registrations, residency, peak volume, provider rate limits and SLA. |

Version note: provider APIs and commerce platforms change continuously. Record the API version from the request or SDK, not from memory.

## Workflow

1. **State the commerce outcome and the invariant at risk.** "Correct order total after a partial refund", "no oversell during a flash sale", "historical orders keep their price". Write the acceptance check as a number or a state transition.
2. **Discover the platform and providers.** Complete the table above. Separate observed configuration from documentation and from assumption.
3. **Select the narrowest child set.** Use the table below. A pricing question does not need fulfillment; a refund bug does not need catalog work.
4. **Model the money path end to end.** Cart line to order line to payment authorization to capture to refund to payout. Identify every place an amount is computed, stored, copied or rounded.
5. **Define the state machines.** Cart, order, payment, fulfillment and return each get explicit states, allowed transitions, side effects and terminal states. Illegal transitions must fail loudly.
6. **Fix inventory semantics.** Choose one definition of availability, one reservation lifetime, and one oversell policy. Enforce it in a transaction or an atomic operation, not a read-then-write sequence.
7. **Make every money and stock mutation idempotent.** Checkout, capture, refund, fulfillment and webhook handlers must tolerate retry and duplicate delivery.
8. **Verify with reconciliation.** Sum order lines against order total, captured against order, refunds against captured, fulfilled quantities against ordered, and provider balance against ledger.
9. **Bound and hand off.** Name what this family does not own, record the provider integration gap, and state the evidence and residual risk.

### Child selection

| Child | Select when | Typical deliverable |
|---|---|---|
| `ecommerce-catalog` | Products, variants, options, categories, media, publish state, search attributes or catalog lifecycle. | Catalog model and lifecycle rules. |
| `ecommerce-cart` | Cart lines, totals, discounts, tax display, stock reservation, cart merge or expiry. | Cart model and a reconciled total. |
| `ecommerce-orders` | Order state machine, snapshots, authorization/capture, reconciliation, refunds, audit. | Order states, transitions and money invariants. |
| `ecommerce-fulfillment` | Allocation, partial shipment, tracking, returns, exchanges, restock. | Fulfillment and return state with inventory effects. |
| `ecommerce-admin` | Back-office permissions, approvals, bulk edits, support tooling, audit. | Admin action model and audit trail. |

Children are independently selectable; never require the whole family. Load `payments` only when provider integration is actually in scope, and record the gap if it is unavailable.

### Commerce invariants

| Invariant | Why it fails | Enforcement |
|---|---|---|
| Money is exact | Floating point and mixed currencies | Integer minor units plus currency code; one rounding policy |
| Purchase price is snapshotted | Catalog edits rewrite history | Copy name, SKU, unit price, tax and discount into the order line |
| Totals reconcile | Cart, tax, discount and shipping computed in different places | One server-side calculator; client totals are display only |
| Stock is not oversold | Read-then-write availability under concurrency | Atomic decrement or reservation with a constraint; explicit oversell policy |
| Refunds never exceed capture | Retries and partial refunds | Refund ledger with a sum constraint; idempotency key per refund |
| State transitions are legal | Ad-hoc status writes from admin or webhook | Transition function with allowed edges; reject the rest |
| Side effects happen once | Duplicate webhooks and retried jobs | Idempotency key, event dedupe, outbox or processed-event table |
| History is auditable | Mutable order and price rows | Append-only events plus actor, reason and timestamp |

## Correctness, security and operations

**Correctness.** Money is an integer count of minor units with an explicit currency; never a float. Choose one rounding policy and apply it at defined steps, because tax, discount allocation and currency conversion each introduce rounding. Prices, names, tax lines and discount allocations are snapshotted into the order at purchase; later catalog edits must not change history. Cart totals are recomputed server-side from trusted data, never accepted from the client. Inventory availability has exactly one definition, and reservation, decrement and release run atomically or under a constraint that makes double-sell impossible. Order, payment and fulfillment states are explicit; a webhook may arrive late, twice or out of order, so handlers must be idempotent and tolerate a state that is already ahead.

**Security.** Commerce handles personal data and money, so treat both as sensitive: minimize stored customer data, never store raw card data, and keep the provider's tokenization boundary. Verify webhook signatures and reject unsigned or replayed events. Admin actions that change price, refund, cancel or fulfill need per-action authorization, an approval threshold for high values, and an audit record of actor, reason and before/after values. Never let a support tool bypass the same invariants the storefront follows. Do not read or print payment credentials, and do not use production data or live payment keys in tests.

**Performance and operations.** Peak traffic concentrates on checkout and stock: measure cart recalculation, reservation contention and provider latency before a sale. Provider rate limits and timeouts are part of the design; a slow provider must not hold a database transaction open. Reconciliation is an operational job, not a one-off script: compare provider settlements, order totals, refunds and inventory daily, and alert on drift. Keep an append-only event trail for orders and money movement so disputes and incidents can be reconstructed. Version-dependent: provider API versions, webhook payload shapes, tax-inclusive pricing rules and platform state names differ; discover them before quoting.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Float money | Cent drift, totals that differ by rounding | Migrate to integer minor units with a one-time reconciliation |
| Client-supplied totals | Discount or price tampering | Recompute server-side; reject mismatches; audit the attempt |
| Catalog edit rewrites orders | Historical invoices change | Snapshot lines; render from the snapshot, not the live catalog |
| Oversell | Negative stock, cancelled lines after payment | Atomic reservation, constraint, explicit oversell policy, customer remedy |
| Reservation leak | Stock held forever by abandoned carts | Expiry job with audit; release on cancel and on timeout |
| Duplicate charge or refund | Retry creates a second operation | Idempotency key, dedupe table, provider lookup before retry |
| Duplicate or out-of-order webhook | Order regresses or double-fulfills | Signature verification, event dedupe, monotonic state guard |
| Refund exceeds capture | Negative net or provider rejection | Ledger sum constraint; cap by captured minus refunded |
| Partial fulfillment confusion | Order closes with unshipped lines | Track per-line ordered/fulfilled/returned quantities |
| Admin bypass | Status or price edited directly | Route through the transition function; require reason and audit |
| Provider outage | Checkout fails or orders stay pending | Bounded timeout, retry with idempotency, queue for reconciliation, status page |

Recovery principle: stop money and stock mutations first, reconcile from the authoritative ledger, then repair derived state. Never "fix" a total by editing rows without an audit record.

## Verification and completion criteria

Use the project's own tests and a non-production environment. Verify, with observed output:

1. **Money:** property or table tests for totals across quantities, discounts, tax-inclusive and tax-exclusive cases, zero-value lines, and multiple currencies. Assert integer arithmetic and the documented rounding.
2. **Snapshot:** change a product price and name after an order; the order, invoice and refund calculations still use the snapshot.
3. **Inventory:** concurrent checkout attempts for the last unit; exactly the allowed number succeeds, and the rest receive a defined failure. Reservation expiry releases stock once.
4. **Idempotency:** replay checkout, capture, refund and webhook delivery; assert one effect and the same response.
5. **State machine:** attempt every illegal transition; each is rejected and none mutates money or stock.
6. **Reconciliation:** sum lines to order total, captured to order, refunded to captured, fulfilled to ordered; assert zero unexplained difference.
7. **Admin:** an unauthorized role cannot change price, refund or fulfill; an authorized high-value action requires approval and produces an audit record.
8. **Provider boundary:** webhook signature verification rejects a forged payload, and a provider timeout leaves a recoverable, idempotent state.

Complete when the invariants above are enforced by code or constraints, the reconciliation queries return no unexplained difference, illegal transitions and duplicate events are proven rejected, and every unverified provider behavior is listed with the evidence needed. Do not claim a payment, refund or fulfillment ran unless it was observed in a test or sandbox.

## Related first-party skills

- `ecommerce-catalog`, `ecommerce-cart`, `ecommerce-orders`, `ecommerce-fulfillment`, `ecommerce-admin` — the family children; select the narrowest.
- `payments` — provider integration, SDK calls, webhooks and PCI scope. If unavailable, use the provider's official docs and state the gap.
- `backend`, `backend-validation`, `backend-business-logic` — service structure, input validation and domain rules.
- `database`, `database-modeling`, `database-transactions` — keys, constraints, atomicity and concurrency for stock and money.
- `authentication`, `authentication-authorization` — customer identity, sessions and permission checks for admin actions.
- `security`, `security-secrets` — card-data boundary, webhook secrets and key handling.
- `observability` — reconciliation metrics, order-state telemetry and alerting.
- `reliability` — peak-load behavior, degradation and incident response for checkout.
- `frontend-*` — storefront presentation; keep pricing and availability server-authoritative.
- `shopify` — Shopify platform mechanics (Storefront and Admin APIs, apps, Functions, Oxygen). Load it alongside this family when the store is hosted on Shopify; the commerce invariants stay here.
- `wordpress-woocommerce` — WooCommerce behavior on WordPress (HPOS, hooks, Store API, block checkout). Load it when the store runs WooCommerce; keep WordPress and WooCommerce mechanics there and the generic invariants here.
- Saleor and Vendure have no first-party family yet. Use their official documentation as the platform reference and keep their specific mechanics out of this generic family.

## External recommendations

None. Commerce behavior depends on the detected platform, payment provider, API version and tax/shipping services, and no external skill can supply those semantics. Use the official provider documentation for the detected provider and record its API version. Provider SDKs and sample apps are dependencies to pin and review, not bundled guidance.

## Sources

- Stripe, *Idempotent requests*: https://docs.stripe.com/api/idempotent_requests (accessed 2026-12-08; API v1 and v2 behavior differs).
- Stripe, *Refund and cancel payments*: https://docs.stripe.com/refunds (accessed 2026-12-08).
- Shopify, *Order* object, Admin GraphQL API version 2026-10: https://shopify.dev/docs/api/admin-graphql/latest/objects/Order (accessed 2026-12-08).
- Shopify, *Order and fulfillment* app guidance: https://shopify.dev/docs/apps/build/orders-fulfillment (accessed 2026-12-08).
- Adyen, *Payments* and *Refunds* documentation: https://docs.adyen.com/online-payments/ (accessed 2026-12-08; verify the API version in use).
- OWASP, *Business Logic Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Business_Logic_Security_Cheat_Sheet.html (accessed 2026-12-08).
- W3C, *Payment Request API*: https://www.w3.org/TR/payment-request/ (accessed 2026-12-08; browser support varies).
- Martin Fowler, *Event Sourcing* and *CQRS* patterns for audit and reconciliation: https://martinfowler.com/eaaDev/EventSourcing.html (accessed 2026-12-08).

Provider state names, refund windows, fee treatment and webhook payloads change by API version. Confirm the detected version before asserting behavior.

## Reference map

| File | Load when |
|---|---|
| [Catalog and pricing](references/catalog-and-pricing.md) | Modeling products, variants, currencies, price books, discounts or tax display. |
| [Cart and checkout](references/cart-and-checkout.md) | Computing totals, applying promotions, reserving stock or making checkout idempotent. |
| [Orders and payments](references/orders-and-payments.md) | Designing order states, snapshots, capture, refunds, reconciliation or the provider boundary. |
| [Fulfillment and admin](references/fulfillment-and-admin.md) | Partial shipment, returns, inventory effects, admin permissions, approvals and audit. |
| [Failure modes](references/failure-modes.md) | Diagnosing oversell, total drift, duplicate charge, stuck order or reconciliation mismatch. |
