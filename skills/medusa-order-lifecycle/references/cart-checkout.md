# Cart and checkout

## When to load this reference

Load when building or debugging cart totals, payment sessions, checkout completion or the handoff from cart to order.

## Cart shape

| Record | Holds |
|---|---|
| `Cart` | Region, sales channel, currency, customer, addresses, totals, payment collection |
| `LineItem` | Snapshot of variant details, quantity, unit price, adjustments, tax lines |
| `ShippingMethod` | Chosen shipping option, amount, tax lines and provider `data` |
| `Address` | Shipping and billing addresses |
| `PaymentCollection` | Amount and currency for the cart's payment sessions |

The cart's currency comes from its region. Since v2.21.0 a supplied `currency_code` must match the region or creation fails.

## Checkout sequence

1. Create or update the cart in a region and sales channel.
2. Add line items; the server snapshots product data and computes totals.
3. Set addresses and shipping methods from valid shipping options.
4. Create the payment collection and a payment session with an enabled provider.
5. Validate the cart (items, shipping, tax country, payment session).
6. Run `completeCartWorkflow` under a cart lock.
7. Read the result: `type: order` or `type: cart` with an error.
8. Handle `order.placed` and reservation events asynchronously.

## Payment validation at completion

`completeCartWorkflow` requires at least one payment session in a processable state:

`pending`, `requires_more`, `authorized`, `captured`, `pending_authorization`.

It does **not** compare the authorized or captured amount to the cart total. The session amount is set when the collection is created or refreshed. If the cart changed afterward, refresh the collection before completing, or the order records the old amount.

A zero-total cart covered by credit lines can complete without a session.

## Completion ordering and compensation

- The order is created first; payment authorization is the last operation.
- On failure after authorization, compensation cancels an uncaptured authorization or refunds a capture.
- If a later or concurrent attempt already placed an order for the same cart, the refund is skipped so the successful order keeps its payment.
- Because compensation happens before the workflow returns, the caller should not refund again.

## Idempotency and locks

- Completion is idempotent per cart ID: a retry returns the same order.
- It does **not** acquire the cart lock for you. Wrap it in `acquireLockStep`/`releaseLockStep`, or the equivalent in the caller.
- A wrapper workflow must make its own steps idempotent, especially link or record creation. Check for existing links before creating.
- Concurrent executions can throw `SkipExecutionError`; treat it as another execution already handling the cart.

## Hooks

The `validate` hook runs before the order is created and payment is authorized. Use it to validate, not to mutate. The workflow reads the cart once at the start; a mutation in the hook is not reflected in the order or the payment amount. If the cart must change, do it in an earlier workflow and refresh the collection.

## Cart completion checklist

- Cart has at least one line item.
- Shipping method exists when any item requires shipping, and its profile matches.
- Shipping address has a country when tax is automatic.
- Payment session is processable and its amount matches the refreshed total.
- Cart lock held for the whole completion.
- Response `type` checked, not the HTTP status alone.
- Order and reservation events observed.
- Failure path tested after authorization.

## Failure modes

| Symptom | Cause | Recovery |
|---|---|---|
| Completion rejects payment | No processable session or provider disabled in region | Create/refresh the session; enable the provider |
| Order total differs from cart | Stale payment collection or hook mutation | Refresh; move the change earlier |
| Two orders | Missing lock or non-idempotent wrapper | Lock by cart ID; dedupe links |
| Orphan authorization | Manual refund skipped compensation | Let the workflow compensate; verify provider |
| Reservation leak after failure | Compensation did not release | Release by reservation ID; audit |
