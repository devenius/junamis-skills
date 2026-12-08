---
name: ecommerce-orders
description: "Use when an order must move through a defined lifecycle without duplicating or losing money: modelling order states and transitions, freezing cart and price snapshots, creating orders idempotently, coordinating authorization, capture and reconciliation, issuing partial or full refunds, and keeping an audit trail. Covers invariants between order total, authorized, captured, refunded and settled amounts, plus discovery of the payment provider and its API version."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ecommerce
  category: product-integrations
  kind: capability
---

# Ecommerce orders

## Purpose and activation

Deliver an order that has one authoritative state, an immutable snapshot of what was bought and owed, a durable idempotency key at creation, and a money trail in which authorized, captured, refunded and settled amounts can be reconciled against the provider.

Activate when:

- an order state machine or transition table needs to be defined;
- a cart becomes an order and must not duplicate on retry;
- order lines must keep the price and product context from purchase time;
- payment authorization, capture, partial capture or void must be coordinated;
- a provider webhook or settlement report must reconcile against local orders;
- a refund, partial refund or cancellation must reverse money and stock;
- an operator needs to know why an order is in its current state.

The task belongs here when the question is **what state the order is in and how much money moved**. It does not belong here when the question is cart pricing, catalog modeling or warehouse allocation.

## When not to use

| Concern | Use instead |
|---|---|
| Cart totals, discounts and stock reservation | `ecommerce-cart`; the order freezes its result |
| Product, variant and price data | `ecommerce-catalog` |
| Warehouse allocation, shipment and returns receipt | `ecommerce-fulfillment` |
| Provider SDK, payment method rendering and 3DS | `payments` (planned) |
| Back-office permissions, approvals and bulk order actions | `ecommerce-admin` |
| Tax calculation and filing | Detected tax service |
| Ledger accounting and revenue recognition | The finance system; this skill emits reconciled facts |
| Transaction isolation and deadlock retry mechanics | `database-transactions` |

## Project discovery

| Area | Evidence to collect |
|---|---|
| Platform | Shopify, Medusa, Saleor, custom or another order system; name it and its version. |
| Order model | State field, status history, line snapshots, totals, currency, customer and addresses. |
| Payment provider | Stripe, Adyen, Shopify Payments, Paystack or another; API version and SDK. |
| Payment model | Payment intent or charge, authorization and capture mode, supported methods, expiry window. |
| Webhooks | Event types, signature scheme, retry policy, ordering guarantees, replay tooling. |
| Idempotency | Key source, scope, storage, replay response and expiry at both app and provider. |
| Refunds | Partial refund support, fee handling, refund states, failure reasons, destination rules. |
| Reconciliation | Settlement or payout report, provider balance transactions, local ledger. |
| Fulfillment link | How order lines map to shipments and how capture relates to shipment. |
| Audit | Who changed state, when, from what, with which reason and correlation ID. |
| Acceptance | The transition table, money identity and reconciliation query that prove completion. |

Version gate: authorization windows, capture semantics, refund states and webhook event names are provider- and version-specific. Read the pinned provider reference. This skill does not invent provider behavior, fees or defaults.

## Workflow

1. **Write the state machine before code.** List states and allowed transitions. Every transition has a guard, an actor, a side effect and an audit event. Reject unknown transitions.
2. **Freeze the order snapshot.** Copy line variant ID, SKU, title, options, unit price, quantity, discount share, tax, shipping and currency. The order must render without the live catalog.
3. **Define the money identity.** `order_total = sum(line totals) + tax + shipping - discounts`, and `captured <= authorized`, `refunded <= captured`, `settled` reconciles to captured minus refunded minus fees per the provider's report.
4. **Create idempotently.** Accept a client or server operation key; store a durable record with a request fingerprint; on duplicate return the original order or a defined conflict. One accepted checkout key creates at most one order.
5. **Authorize before promising.** Create or confirm the payment intent, record the provider reference and authorized amount, and keep the order in a pending state until authorization is confirmed. Never mark paid from a client redirect alone.
6. **Capture deliberately.** Choose capture-on-order or capture-on-fulfillment. Capture the exact amount, support partial capture only where the provider does, and record the capture reference. An expired authorization is a new payment attempt, not a silent recapture.
7. **Reconcile asynchronously.** Consume signed webhooks idempotently by event ID, fetch the current provider object when the event is thin or out of order, and compare amounts and status to the local order. Log mismatches; do not overwrite a local state from an unverified payload.
8. **Refund with a reason and a cap.** Validate refundable amount against captured minus already refunded, choose full or partial, call the provider with an idempotency key, and record pending, succeeded or failed. A failed refund is not a completed refund.
9. **Reverse stock and fulfillment explicitly.** A cancellation or refund does not automatically restock. Emit an intent that `ecommerce-fulfillment` consumes after the return is received or the policy allows.
10. **Audit every transition.** Append actor, timestamp, previous and next state, amount delta, provider reference, reason code and correlation ID in the same transaction as the state change.
11. **Verify with a transition matrix and money identity.** Exercise success, decline, duplicate, partial capture, partial refund, refund failure and webhook replay on test credentials.

### State model

| State | Meaning | Allowed next |
|---|---|---|
| draft | Order assembled, not submitted | pending_payment, cancelled |
| pending_payment | Awaiting authorization confirmation | authorized, failed, cancelled |
| authorized | Funds held, not captured | paid, cancelled, expired |
| paid | Captured or otherwise settled | fulfilling, refunded, partially_refunded |
| fulfilling | Shipment in progress | fulfilled, partially_refunded |
| fulfilled | All lines shipped | completed, partially_refunded, refunded |
| completed | Terminal success | refunded |
| cancelled | Terminal, no capture or voided | refunded (if a capture slipped) |
| refunded | Fully reversed | terminal |
| partially_refunded | Some amount returned | refunded, completed |

Adapt names to the detected platform, but keep the guards and the money meaning. Do not add a state that has no transition or no owner.

### Payment and refund rules

| Decision | Safe default |
|---|---|
| Authority | Server confirms status with the provider, not the browser redirect |
| Capture timing | On fulfillment unless the business explicitly captures earlier |
| Partial capture | Only when the provider supports it; release the remainder |
| Authorization expiry | Store the provider's expiry; attempt a new authorization before it lapses |
| Webhook trust | Verify signature on the raw body; deduplicate by event ID |
| Out-of-order events | Fetch the current object; never assume delivery order |
| Refund cap | `sum(refunds) <= captured`; currency and amount basis preserved |
| Refund failure | Keep `failed`; never report success; offer an alternative path |
| Fees | Read from the provider's report; never invent or hard-code a fee |
| Currency | Refund in the original capture currency |

Financial invariants: one order per accepted idempotency key; `authorized >= captured`; `captured + adjustments = settled + fees` per the provider's report; `refunded <= captured`; no state transition increases captured or refunded without a provider reference; every amount change has an audit event in the same commit.

## Correctness, security, performance and operations

### Correctness

- The state machine is enforced in one place, preferably a transition function backed by a conditional update on the current state.
- Provider references and amounts are stored as returned; do not reformat or recompute them from the order.
- A webhook handler is idempotent by event ID and by business effect.
- Capture and refund calls carry idempotency keys and are safe to retry after a timeout.
- A late or duplicate event cannot move a terminal state backward.
- Reconciliation compares local and provider amounts and records a discrepancy rather than silently choosing one.

### Security

- Verify webhook signatures against the raw body and reject unsigned or stale requests; never trust an event because it reached the endpoint.
- Authorize refunds and state overrides by role and amount threshold; require a second approver for high-value or manual refunds.
- Never log full payment payloads, card data, secrets or personal data. Log provider IDs and safe amounts.
- Treat the provider secret and webhook secret as secrets with rotation; do not place them in code or the repository.
- Validate that the refunded order belongs to the tenant and that the amount is within the captured total.
- Rate-limit order lookup and refund endpoints; enumerate only by opaque IDs.

### Performance and operations

- Index orders by customer, state, created time and provider reference; reconciliation scans by time window and status.
- Keep the state transition transaction short; do not call the provider inside an open transaction. Use intent, provider call, then a second transaction that applies the result.
- Handle webhook bursts with a queue and a bounded worker pool; return `2xx` quickly after verification.
- Monitor authorization expiry, capture failures, refund failures, webhook lag, duplicate events and reconciliation discrepancies.
- Retain order and audit records per policy; do not purge records still needed for disputes or tax.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Duplicate order | Retry creates a second order | Durable idempotency record and unique key; reconcile duplicates |
| Paid on redirect | Client shows success before provider confirms | Server-side status fetch; gate state on webhook or verified read |
| Double capture | Two workers capture the same intent | Idempotency key; conditional state transition; provider check |
| Capture after expiry | Funds released, order appears paid | Detect expiry, create a new authorization, notify customer |
| Refund over captured | Refund exceeds money received | Compute refundable from captured minus refunded; reject |
| Refund reported as success when pending | Customer told money returned early | Model pending, succeeded and failed; show the real state |
| Webhook replay | Same event applied twice | Event ID dedupe and idempotent effect |
| Out-of-order events | Old state overwrites new | Monotonic version or fetch-current-then-apply |
| Amount mismatch | Local total differs from provider | Stop, preserve evidence, reconcile by provider report |
| Silent restock | Inventory changes without a return | Separate refund from restock intent; fulfillment owns receipt |

Recovery: freeze the affected transition, preserve local and provider evidence, determine whether money moved, reconcile by provider ID, repair with a reviewed and idempotent script, then re-run the transition matrix. Report `blocked` when provider access or settlement data is unavailable. Never claim a payment, capture or refund ran unless the provider confirmed it.

## Verification and completion criteria

- **Transition matrix:** every allowed transition succeeds; every disallowed transition is rejected with a stable error.
- **Idempotency:** same key and payload twice yields one order and an identical response; same key with a different payload yields a conflict.
- **Authorization and capture:** authorize, capture the exact amount, and assert local and provider amounts match. Test partial capture where supported.
- **Duplicate and concurrent submit:** fire two creates at once; assert one order.
- **Webhook:** replay a signed event; assert one effect. Send an out-of-order event; assert state does not regress.
- **Refund:** partial refund, full refund, refund exceeding captured, and a provider-declined refund; assert the stored state and amount.
- **Audit:** every transition has an actor, reason, previous and next state, amount delta and correlation ID.
- **Reconciliation:** compare a day of orders to the provider report and list every discrepancy with a cause.
- **Evidence:** record provider and API version, test mode, commands and observed IDs. Do not claim production money moved.

Complete when the state machine, snapshot, idempotency, provider references, refund caps and audit are implemented and the transition, duplicate, webhook and refund tests pass on test credentials.

## Related first-party skills

Load only what the task needs. `payments` is planned; use the first-party fallback and record the gap.

| Skill | Load when | Boundary |
|---|---|---|
| `ecommerce` | The task spans cart, order and fulfillment | Family entry point |
| `ecommerce-cart` | Cart total and reservation feed the order | Cart pricing and stock hold |
| `ecommerce-fulfillment` | Capture timing, shipment and returns interact | Allocation and receipt |
| `ecommerce-admin` | Manual refunds, overrides and approvals | Back-office controls |
| `payments` (planned) | Provider SDK, methods or 3DS dominate | Provider integration |
| `api-design-webhooks` | Webhook contract, signature and retry design | Webhook surface |
| `backend-business-logic` | Idempotency, outbox and transaction boundary | Use-case correctness |
| `database-transactions` | Conditional transitions and serialization retry | Isolation and locking |
| `security` | Secret handling, webhook trust and fraud controls | Security review |
| `observability` | Payment, webhook and reconciliation signals | Telemetry |

## External recommendations

None. Order and refund logic is first-party; the payment provider is an integration boundary documented by its own reference. No external skill is bundled or required.

## Sources

- Stripe, *Payment Intents lifecycle*, accessed 2026-12-08: https://docs.stripe.com/payments/paymentintents/lifecycle
- Stripe, *Place a hold on a payment method* (authorization and capture), accessed 2026-12-08: https://docs.stripe.com/payments/place-a-hold-on-a-payment-method
- Stripe, *Refunds and cancellations*, accessed 2026-12-08: https://docs.stripe.com/refunds
- Stripe, *Idempotent requests*, accessed 2026-12-08: https://docs.stripe.com/api/idempotent_requests
- Stripe, *Webhooks and event ordering*, accessed 2026-12-08: https://docs.stripe.com/webhooks
- Shopify, *Order and FulfillmentOrder* object references, accessed 2026-12-08: https://shopify.dev/docs/api/admin-graphql/latest/objects/FulfillmentOrder
- Adyen, *Online payments* and *Capture/Refund* documentation, accessed 2026-12-08: https://docs.adyen.com/online-payments/
- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-08: https://www.postgresql.org/docs/current/transaction-iso.html

## Reference map

| File | Load when |
|---|---|
| [Order state machine](references/order-state-machine.md) | Defining states, transitions, guards and terminal behavior |
| [Idempotency and payments](references/idempotency-and-payments.md) | Creating orders, authorizing, capturing and handling webhooks |
| [Refunds and reconciliation](references/refunds-and-reconciliation.md) | Issuing refunds, reversing stock and reconciling settlement |
| [Failure modes](references/failure-modes.md) | A duplicate, capture or refund defect needs a cause and recovery |
| [Sources](references/sources.md) | Confirming a provider version, event name or authorization window |
