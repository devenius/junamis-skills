# Returns and refunds

## When to load this reference

Load when implementing or debugging returns, exchanges, claims, received quantities, return shipping or refunds.

## Return records

| Record | Role |
|---|---|
| `Return` | Requested return, associated order, shipping methods and `refund_amount` |
| `ReturnItem` | Item with `received_quantity` and `damaged_quantity` |
| `OrderShippingMethod` | Return shipping method, created from a shipping option with the `is_return` rule |
| `OrderTransaction` | Refund is recorded as a negative transaction referencing the Payment Module refund |
| Exchange / Claim | Order changes that also include a return |

## Returnable quantity

The Order Module calculates it as:

`returnable = fulfilled quantity - requested in other returns - received in previous returns - dismissed in previous returns`

Requesting more throws an `invalid_data` error. Do not recompute this in application code; read it from the Order Module so concurrent returns cannot oversell.

## RMA flow

1. Customer or merchant requests a return for specific items and quantities.
2. The order version increments on request.
3. A return shipping method is chosen from a valid `is_return` option.
4. Items are received; `received_quantity` and `damaged_quantity` are recorded.
5. The order version increments again on receipt.
6. Only received, non-damaged items may be restocked.
7. The refund is issued against the payment, capped by captured minus refunded.
8. Transactions reconcile the refund to the order.

## Exchanges and claims

- An exchange returns items and sends replacements; it may require additional payment.
- A claim records a problem (damaged, missing, wrong item) and may include a return, a refund or a replacement.
- Both reuse `Return` and can create additional order transactions.
- Use order versioning rather than editing historical items.

## Refund rules

| Rule | Reason |
|---|---|
| Refund at most captured minus already refunded | Prevent over-refund |
| Refund in the capture currency | Provider constraint |
| Model pending, succeeded and failed | A call is not a completed refund |
| Use an idempotency key | Retries must not double-refund |
| Refund is not a restock | Separate money from goods |
| Damaged items are not restocked | Inventory must stay honest |
| Refund `refund_amount` or itemize | Keep the order summary consistent |

## Security

- The Create Return Store API route does not require customer authentication by default. Add access rules (ownership verification, rate limiting) when guest returns are not intended.
- Verify that the order and items belong to the caller or tenant before creating a return or refund.
- Authorize manual refunds by role and amount.
- Do not trust a client-supplied `refund_amount`; compute it from received items and the order's payment state.

## Inventory interaction

Returned goods enter stock only when received. A return request alone must not increase availability. Use the received quantity minus damaged quantity for restock, at the correct location.

## Failure modes

| Failure | Symptom | Recovery |
|---|---|---|
| Return over-quantity | Order Module rejects | Respect returnable quantity |
| Wrong shipping option | Return creation rejected | Use an `is_return` option |
| Refund before receipt | Money out, goods not back | Gate refund on receipt policy |
| Refund exceeds captured | Provider or ledger negative | Cap and check transactions |
| Refund marked succeeded early | Customer told too soon | Model pending and confirm from provider |
| Restocked damaged items | Inflated stock | Track damaged quantity |
| Guest return abuse | Unauthorized returns | Add access rules |
| Duplicate refund | Retry or manual plus workflow | Idempotency and transaction check |

## Verification

- Create a return for part of a fulfilled line; assert order version increments.
- Receive fewer than requested; assert remaining returnable quantity.
- Attempt to return more than fulfilled; assert rejection.
- Refund within captured; assert negative transaction and payment refund.
- Attempt to exceed captured; assert rejection.
- Retry the refund; assert one effect.
- Mark an item damaged; assert it does not increase stock.
