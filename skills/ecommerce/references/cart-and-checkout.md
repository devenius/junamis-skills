# Cart and checkout

## When to load this reference

Load when designing cart lines and totals, applying discounts and tax, reserving stock, merging carts, expiring carts, or making checkout and order creation idempotent.

## Cart model

| Element | Rule |
|---|---|
| Line identity | One line per variant plus its modifier set; merging must not silently change price |
| Quantity | Bounded by per-order and per-variant limits, and by availability policy |
| Price source | Re-read server-side at calculation time; never trust a client-submitted price |
| Currency | One currency per cart; switching currency recalculates, not converts in place |
| Owner | Guest token or authenticated customer; transfer on login without duplicating lines |
| Expiry | Defined lifetime; expired carts are not silently revived with old prices |
| Version | Optimistic concurrency or a version token to prevent lost updates |

A cart is not an order. It has no financial commitment and no immutable snapshot until checkout completes.

## Total calculation

Compute in a fixed order and record each step:

1. Line subtotal = unit price × quantity (integer minor units).
2. Line-level discounts, allocated deterministically.
3. Order-level discounts, allocated across lines and shipping.
4. Shipping price.
5. Tax, by the detected tax service or the documented rule, for the destination and tax class.
6. Rounding at the documented step.
7. Grand total = subtotal − discounts + shipping + tax.

Constraints:

- Every intermediate amount carries the same currency.
- The sum of line amounts must equal the order subtotal after allocation; assert it.
- Discounts cannot make the total negative unless store credit is an explicit payment method.
- Displayed savings must equal the difference between the pre-discount and post-discount totals.
- The client may render totals, but checkout recomputes them and rejects a mismatch.

## Stock reservation

Choose one model and state it:

| Model | Behavior | Risk |
|---|---|---|
| Reserve at add-to-cart | Stock held while the cart lives | Abandoned carts starve inventory |
| Reserve at checkout start | Held for a short window during payment | Expiry must be enforced reliably |
| Decrement at payment success | No hold; availability can change | Oversell unless the decrement is atomic and checked |
| Backorder | Sell beyond stock with a delivery promise | Requires explicit customer communication |

Rules:

- Availability = on hand − reserved − committed (or the platform's canonical formula). Use one formula everywhere.
- Reserve or decrement atomically. A read-then-write availability check races under concurrency.
- Reservations have an owner, a quantity, an expiry and a release path on cancel, failure and timeout.
- Release is idempotent; a double release must not create stock.
- Record why stock moved: sale, reservation, release, return, adjustment, correction.

## Checkout flow

1. Validate the cart and re-price every line from trusted sources.
2. Validate address, shipping method and tax inputs; reject unsupported destinations.
3. Create the order and its line snapshots in a transaction, with a client-supplied idempotency key.
4. Reserve or commit inventory, or record the chosen policy.
5. Create the payment intent/authorization through the provider boundary (see `payments`, planned).
6. Persist the provider reference and the order's pending state.
7. On confirmed payment, transition the order and emit side effects once.
8. On failure or timeout, release the reservation and leave a recoverable pending state.

Never hold a database transaction open across a provider network call. Persist intent, call the provider, then reconcile by reference.

## Idempotency

- Accept an idempotency key from the client for the checkout request; store it with the resulting order.
- On retry with the same key, return the same order rather than creating a second one.
- Use a unique constraint on the key, not a read-then-insert check.
- Give every money or stock mutation its own key: capture, refund, reservation, fulfillment.
- Deduplicate webhook events by provider event ID and by the state they imply.
- Prune idempotency records only after the provider's retry window has passed.

## Cart merge and login

- Merge by variant and modifier set, summing quantities within limits.
- Re-price after merge; do not carry a stale price from the guest cart.
- Resolve conflicts deterministically (keep the higher quantity or the newer cart) and show the result.
- Do not merge carts across currencies or markets without recalculating.

## Verification scenarios

| Scenario | Assertion |
|---|---|
| Quantity change | Line and order totals recalculate; rounding matches policy |
| Discount stacking | Allocation sums to the discount; total never negative |
| Tax at a boundary | Inclusive and exclusive cases produce documented totals |
| Concurrent last unit | Exactly the allowed number of checkouts succeeds |
| Reservation expiry | Stock returns once; late payment does not consume released stock silently |
| Duplicate checkout | Same idempotency key returns one order and one payment |
| Currency switch | Cart recalculates; no mixed-currency total exists |
| Guest login merge | Lines merge without duplication or price loss |

## Sources

- Stripe, *Idempotent requests*: https://docs.stripe.com/api/idempotent_requests (accessed 2026-12-08).
- Shopify, *Cart* and *Checkout* API guidance: https://shopify.dev/docs/storefronts/headless/building-with-the-storefront-api/cart (accessed 2026-12-08).
- Adyen, *Checkout API*: https://docs.adyen.com/online-payments/checkout-api/ (accessed 2026-12-08).
- OWASP, *Business Logic Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Business_Logic_Security_Cheat_Sheet.html (accessed 2026-12-08).
- PostgreSQL 19, *Transaction Isolation*: https://www.postgresql.org/docs/19/transaction-iso.html (accessed 2026-12-08).
