# Fulfillment, returns and admin

## When to load this reference

Load when allocating and shipping inventory, supporting partial fulfillment, handling returns and exchanges, or designing back-office permissions, approvals and audit for commerce operations.

## Fulfillment model

| Concept | Meaning | Data to keep |
|---|---|---|
| Fulfillment order | A group of lines assigned to a location or service | Lines, quantities, location, status |
| Allocation | Which stock will satisfy which line | Location, quantity, reservation reference |
| Shipment | A physical package handed to a carrier | Carrier, service, tracking, shipped-at |
| Line quantities | Ordered, allocated, shipped, delivered, returned | Per line, never only per order |
| Status | Unfulfilled, partially fulfilled, fulfilled, on hold | Derived from quantities and shipments |

Rules:

- Track quantities per line. An order is fulfilled only when every line's shipped quantity reaches its ordered quantity, or the remainder is cancelled with a reason.
- Partial shipments are normal; the order state must not claim "fulfilled" while lines remain.
- Allocation is a stock movement with an audit entry. Allocating the same unit twice is an oversell in disguise.
- Shipping labels and carrier calls are provider integrations; this reference owns the state and the evidence (tracking number, carrier, timestamp).
- Delivery confirmation may come from the carrier; treat it as an event, not a status typed by support.

## Returns and exchanges

1. Customer requests a return with a reason and the affected lines and quantities.
2. Authorize the return against what was shipped and what was already returned.
3. Receive and inspect; record condition and disposition.
4. Decide restock, scrap, repair or exchange.
5. Refund or credit through the order's money path, capped by captured minus refunded.
6. Close the return with an audit record.

Constraints:

- Returned quantity never exceeds shipped quantity for that line.
- Restock is a stock movement, not a silent quantity edit; it may be blocked for damaged goods.
- A refund for a return and a goodwill refund are different reasons; record which.
- Exchanges create a new order or a replacement line with its own fulfillment state; do not mutate the original line into a different product.
- Return windows and restocking fees are policy decisions; encode them once and show them to the customer.

## Inventory consistency

One stock ledger, one set of movements:

| Movement | Effect | Trigger |
|---|---|---|
| Receipt | On hand increases | Purchase order or adjustment |
| Reservation | Available decreases, reserved increases | Cart/checkout with reservation |
| Release | Reserved decreases, available increases | Expiry, cancel, failure |
| Sale commit | Reserved decreases, committed increases, on hand unchanged | Payment confirmed |
| Ship | Committed decreases, on hand decreases | Fulfillment record |
| Return restock | On hand increases | Inspected return |
| Adjustment | On hand changes with a reason | Count, damage, correction |

- Every movement has an actor, reason, timestamp and reference.
- Balances are derived from movements, or maintained transactionally with a check that they match.
- Inventory sync with an external platform or ERP is a reconciliation problem; expect drift and detect it.
- Multi-location stock cannot be summed blindly; availability depends on the location that can serve the order.

## Admin permissions

| Action | Minimum control |
|---|---|
| View orders and customer data | Role-based access; mask sensitive fields where not needed |
| Change price or catalog | Separate permission; audit before/after |
| Refund | Per-action permission, value threshold, reason, approval |
| Cancel order | Permission, reason, stock and payment side effects |
| Fulfill or edit lines | Permission, quantity checks, shipment reference |
| Bulk operations | Preview, count, dry run, approval, reversible where possible |
| Impersonate customer | Explicit permission, consent policy, session recorded |
| Export data | Permission, purpose, encryption, expiry, audit |

- Do not create a single "admin" role that can do everything; separate catalog, support, finance and operations.
- High-value or irreversible actions need a second approver or a step-up check.
- Administrators must use the same domain service as the storefront so invariants hold.
- Impersonation and break-glass access are logged and reviewed.

## Audit trail

Record for every privileged commerce action:

- Actor (human or service), role used, tenant or store.
- Action, target type and target ID.
- Before and after values for price, status, quantity and money fields.
- Reason code and note.
- Timestamp, request or correlation ID, outcome.
- Approval reference when a second approver was required.

Keep the trail append-only and readable by an audit role, not by the role being audited. Exclude card data and unnecessary personal data.

## Admin UI and API safety

- Server-side authorization on every action; hiding a button is not a control.
- Recompute totals and permissions on the server; do not trust hidden fields or client state.
- Bulk edits need a bounded batch, a preview count and an abort path.
- Destructive or money-moving actions require confirmation with the target spelled out, not a generic "Are you sure?".
- Rate-limit and alert on unusual refund or price-change volume.

## Verification

| Scenario | Assertion |
|---|---|
| Partial shipment | Order shows partially fulfilled; remaining lines stay fulfillable |
| Over-ship | Shipping more than ordered is rejected |
| Return exceeding shipped | Rejected; audit shows the attempt |
| Restock vs scrap | Stock changes match disposition |
| Unauthorized refund | Denied by the server, not only hidden in UI |
| High-value refund | Requires approval and records the approver |
| EXTERNAL sync drift | Reconciliation reports the difference instead of overwriting silently |

## Sources

- Shopify, *Fulfillment orders* and *Returns*: https://shopify.dev/docs/apps/build/orders-fulfillment (accessed 2026-12-08; API version 2026-10).
- Stripe, *Refunds*: https://docs.stripe.com/refunds (accessed 2026-12-08).
- Adyen, *Refunds* and *Partial captures*: https://docs.adyen.com/online-payments/refund/ (accessed 2026-12-08).
- OWASP, *Authorization Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html (accessed 2026-12-08).
- OWASP, *Logging Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html (accessed 2026-12-08).
