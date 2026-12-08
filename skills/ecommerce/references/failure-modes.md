# Commerce failure modes

## When to load this reference

Load when totals drift, stock oversells, an order is stuck, a charge or refund duplicates, or reconciliation reports a difference. It assumes the commerce invariants in the parent skill and focuses on diagnosis and recovery.

## Triage order

1. **Stop the bleeding.** Disable the affected mutation path (checkout, refund, fulfillment) rather than editing rows.
2. **Determine scope.** Which orders, SKUs, amounts, time window and customers.
3. **Find the authoritative record.** The provider for money, the stock ledger for inventory, the order event log for state.
4. **Reconcile before repairing.** Compute the difference from records, not from memory.
5. **Repair through the domain path.** Every correction is an audited entry with a reason.
6. **Prevent replay.** Add the idempotency or constraint that let it happen.
7. **Disclose.** Money or stock errors may require customer, finance or regulatory communication.

## Money failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| Total differs by one cent | Float arithmetic or rounding applied twice | Move to integer minor units; recompute with the documented steps; adjust with an audited entry |
| Cart total differs from order total | Recalculation used different inputs | Recompute from the same resolver; snapshot at order creation |
| Discount exceeds total | Missing cap or stacking bug | Cap at total; reverse the excess; fix allocation |
| Duplicate charge | Retry without idempotency | Refund the duplicate, add a key, reconcile the provider |
| Duplicate refund | Retry or double click | Stop retries, verify provider state, refund only the remainder |
| Refund exceeds capture | No ledger cap | Reject at the constraint; correct the ledger, not the order field |
| Currency mismatch | Cart or order mixed currencies | Void and recreate in one currency; never convert silently |

## Inventory failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| Negative stock | Non-atomic decrement or backorder not modeled | Stop sales for the SKU, reconcile counts, honour or compensate orders |
| Last unit sold twice | Read-then-write availability | Add atomic reservation or a constraint; define oversell policy |
| Stock held forever | Reservation without expiry or release | Expire and release; audit the job |
| Stock released twice | Non-idempotent release | Guard by reservation ID; reconcile the ledger |
| Return not restocked | Missing movement | Add the movement with disposition; do not edit the balance |
| Sync drift with ERP | Two writers, no reconciliation | Elect one owner or reconcile on a schedule; alert on difference |

## Order and state failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| Order stuck in pending | Provider timeout, webhook lost | Query the provider by reference; reconcile; expire or complete |
| State regressed | Out-of-order or duplicate webhook | Add monotonic guards; replay the correct event |
| Fulfilled with unshipped lines | Status derived from the wrong field | Recompute from per-line quantities; correct the state |
| Cancel after shipment | No side-effect check | Stop the cancellation; handle as a return |
| Admin edited status directly | Missing transition enforcement | Revert with an audit entry; route all changes through the service |
| Order edited after payment | Mutable line data | Immutably snapshot; issue an adjustment instead |

## Fulfillment failures

- **Over-shipment:** shipping more than ordered. Reject at the service; recover the excess or invoice it explicitly.
- **Wrong location:** allocation from a warehouse that cannot serve the address. Reallocate before shipping; record the movement.
- **Lost tracking events:** carrier outage or webhook gap. Poll on a schedule and reconcile; do not mark delivered without evidence.
- **Return without receipt:** refund issued before inspection. Decide policy explicitly; record the risk.
- **Exchange modeled as an edit:** history becomes ambiguous. Create a replacement order or line.

## Provider and webhook failures

| Failure | Response |
|---|---|
| Invalid signature | Reject, alert, investigate the source; never process the payload |
| Replayed event | Deduplicate by event ID; return success without side effects |
| Out-of-order event | Guard with state monotonicity; reconcile from the provider's current object |
| Provider timeout | Persist intent, retry with the same idempotency key, reconcile later |
| Rate limit | Back off with jitter, queue, and bound concurrency |
| Provider outage | Degrade checkout with a clear message; keep pending orders recoverable |

## Reconciliation mismatch

1. Identify the layer: order internal sums, order to payments, provider to ledger, inventory, fulfillment.
2. Pull the provider's authoritative objects for the window.
3. Match by reference, not by amount alone; equal amounts are not proof of the same transaction.
4. Classify each difference: timing, duplicate, missing, amount, currency, fee.
5. Resolve timing differences by waiting for settlement; resolve real differences with an audited correction.
6. Record the root cause and add a check so the class is detected earlier.

## Safety rules

- Do not print card data, tokens, full customer records or provider secrets in logs, tickets or reports.
- Do not test fixes against live payment credentials or production orders.
- Do not adjust a balance without an audit entry; unexplained edits destroy trust in the ledger.
- Do not claim a refund, capture or fulfillment succeeded without observing the provider or test result.
- Escalate suspected fraud or account takeover to `security` and `reliability-incident-response`.

## Reporting

State the affected window and scope, the authoritative records used, the difference found, the action taken, the evidence, and the residual risk. Mark unverified provider behavior `unverified` with the API version and the check required.

## Sources

- Stripe, *Refunds* and *Idempotent requests*: https://docs.stripe.com/refunds (accessed 2026-12-08).
- Shopify, *Order* and *Fulfillment*: https://shopify.dev/docs/api/admin-graphql/latest/objects/Order (accessed 2026-12-08).
- Adyen, *Payment troubleshooting*: https://docs.adyen.com/development-resources/troubleshooting/ (accessed 2026-12-08).
- OWASP, *Business Logic Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Business_Logic_Security_Cheat_Sheet.html (accessed 2026-12-08).
- Google SRE Book, *Managing Incidents*: https://sre.google/sre-book/managing-incidents/ (accessed 2026-12-08).
