# Orders and payments

## When to load this reference

Load when designing the order state machine, order snapshots, payment authorization and capture, refunds, reconciliation, or the boundary between commerce and the payment provider. Provider integration mechanics belong to `payments` (planned); the invariants here are the contract it must satisfy.

## Order record

An order is a contract, not a live view of the catalog.

| Field group | Contents | Rule |
|---|---|---|
| Identity | Internal order ID, customer-facing number, idempotency key | Stable and unique; never reused |
| Lines | Variant reference, name, SKU, unit price, quantity, discount allocation, tax | Snapshot at purchase; immutable after confirmation |
| Totals | Subtotal, discounts, shipping, tax, grand total, currency | Sum must reconcile exactly |
| Money state | Authorized, captured, refunded, net | Derived from the ledger, not typed by hand |
| Fulfillment state | Unfulfilled, partially fulfilled, fulfilled, returned | Per line quantity |
| Addresses | Billing and shipping snapshot | Keep the address used, not a live customer reference |
| Events | Created, paid, fulfilled, refunded, cancelled, with actor and time | Append-only |
| Provider refs | Payment intent, charge, refund, payout identifiers | Store opaque IDs; never store card data |

## State machine

Define states and allowed transitions explicitly. A typical commerce model:

| State | Meaning | Allowed next |
|---|---|---|
| `pending` | Created, payment not confirmed | `paid`, `cancelled`, `expired` |
| `paid` | Payment captured or authorized as configured | `fulfilling`, `refunded`, `cancelled` |
| `fulfilling` | Some or all lines allocated or shipped | `fulfilled`, `partially_returned`, `cancelled` |
| `fulfilled` | All lines shipped or delivered per policy | `partially_returned`, `returned`, `closed` |
| `cancelled` | No further fulfillment | `refunded` if money moved |
| `refunded` | Money returned per policy | Terminal, or `partially_refunded` if partial |
| `closed` | All money and fulfillment complete | Terminal |

Rules:

- Enforce transitions in one function or service; reject the rest with a clear error.
- Separate money state from fulfillment state. An order can be paid and unfulfilled, or fulfilled and partially refunded.
- Webhooks and retries may arrive out of order. Guard with a monotonic rule: never move backward, and treat duplicate events as no-ops.
- Cancellation is a decision with side effects: release stock, void or refund payment, notify the customer, record the reason.
- Never delete an order. Cancel or archive.

## Payment lifecycle

| Step | Commerce responsibility | Provider responsibility |
|---|---|---|
| Authorization | Create a payment request with the exact amount and currency; store the reference | Reserve funds, return status |
| Capture | Request capture of the intended amount; record it | Move funds, return status |
| Partial capture | Track captured vs ordered; release or void the remainder | Support partial capture where offered |
| Refund | Cap by captured minus refunded; record each refund | Return funds, report status and failures |
| Dispute | Freeze the order state, collect evidence | Manage the chargeback process |
| Payout reconciliation | Match settlements to captured minus refunded and fees | Report payouts and fees |

Principles:

- The order's money state is derived from an append-only ledger of authorization, capture, refund and adjustment entries. The balance is a sum, not a mutable field edited by hand.
- Refunds never exceed captured. Enforce with a constraint or a serialized check.
- A refund is idempotent per request; retries must not double-refund.
- Partial capture changes what can be refunded; record the captured amount, not the ordered amount.
- Fees, currency conversion and provider adjustments are recorded separately from the customer-facing total.
- Do not assume a refund is final when the provider returns "pending" or "requires action"; treat it as a state with a later outcome.

Provider behavior differs: refund windows, pending refunds, failed-refund reasons, cancellation rules and partial-capture support are provider- and method-specific. Read the detected provider's documentation and record the API version.

## Reconciliation

Run a scheduled comparison, not an ad-hoc script:

1. **Order internal:** sum line snapshots + shipping + tax − discounts = grand total.
2. **Order to payments:** captured − refunded = net paid; compare to the order's expected amount.
3. **Provider to ledger:** provider balance transactions match local captures and refunds, by reference.
4. **Inventory:** fulfilled + reserved + on hand matches the stock ledger.
5. **Fulfillment:** shipped quantities never exceed ordered, and returns never exceed shipped.

Alert on any unexplained difference, with the order ID and amount. Investigate before adjusting; an adjustment is itself an audited entry.

## Webhooks

- Verify the signature with the provider's documented method and the current secret.
- Reject unsigned, stale or replayed events.
- Deduplicate by event ID and by the state transition the event implies.
- Fetch the authoritative object from the provider when the payload is ambiguous.
- Process asynchronously with retries; keep the handler idempotent.
- Record the raw event reference (not sensitive payloads) for audit.

## Admin and support actions

Refunds, cancellations, edits and manual captures are privileged:

- Per-action permission, not a generic "admin" role.
- Approval threshold for high-value refunds or discounts.
- Reason code and free-text note required.
- Before/after values and actor recorded.
- No direct database edits to money fields; use the same service path as the storefront.

## Verification

| Test | Expected |
|---|---|
| Replay capture webhook | One capture entry, state unchanged after the first |
| Out-of-order events | State never regresses; later event reconciles |
| Refund full then partial | Second refund rejected; ledger net is correct |
| Refund retry | One refund, same response |
| Cancel after payment | Refund or void recorded; stock released; audit entry |
| Reconciliation job | Zero unexplained difference on a seeded dataset |

## Sources

- Stripe, *Payment Intents* and *Refunds*: https://docs.stripe.com/payments/payment-intents (accessed 2026-12-08).
- Stripe, *Refund and cancel payments*: https://docs.stripe.com/refunds (accessed 2026-12-08).
- Shopify, *Order* object and financial/fulfillment status, API 2026-10: https://shopify.dev/docs/api/admin-graphql/latest/objects/Order (accessed 2026-12-08).
- Adyen, *Payments* and *Refunds*: https://docs.adyen.com/online-payments/ (accessed 2026-12-08).
- OWASP, *Business Logic Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Business_Logic_Security_Cheat_Sheet.html (accessed 2026-12-08).
