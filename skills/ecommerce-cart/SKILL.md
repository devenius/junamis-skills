---
name: ecommerce-cart
description: "Use when a cart must produce a trustworthy total: modelling carts and line items, applying promotions and discount allocation, estimating tax and shipping, freezing prices, reserving stock and handling concurrent edits. Covers server-side repricing, rounding and currency rules, reservation expiry, optimistic and conditional concurrency, and the invariants that keep cart, checkout and order amounts aligned."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ecommerce
  category: product-integrations
  kind: capability
---

# Ecommerce cart

## Purpose and activation

Deliver a cart whose lines, discounts, tax, shipping estimate and total are computed on the server from authoritative catalog and rule data, can be reproduced at checkout, and survive concurrent edits and retries without overselling or double-discounting.

Activate when:

- a cart or basket model needs to be designed or reviewed;
- line items must freeze price, currency, tax code or product snapshot;
- promotions, coupons or automatic discounts need ordering and allocation rules;
- tax or shipping must be estimated before checkout;
- stock must be reserved, released or expired;
- two tabs, devices or requests edit the same cart;
- cart totals disagree with checkout or the created order.

The task belongs here when the question is **what a cart line costs and whether it can be bought now**. It does not belong here when the question is the catalog model, the order state machine or the payment capture.

## When not to use

| Concern | Use instead |
|---|---|
| Product, variant, option and price storage | `ecommerce-catalog`; this skill consumes its prices |
| Order lifecycle, payment intent, capture and refund | `ecommerce-orders` |
| Inventory allocation, shipment and returns | `ecommerce-fulfillment` |
| Promotion campaign authoring, approvals and audit | `ecommerce-admin` |
| Tax rate determination and filing | Detected tax service, or `ecommerce-cart` only for the integration boundary |
| Payment method collection and provider SDK | `payments` (planned) |
| Transaction isolation and retry mechanics | `database-transactions` |
| Session identity and authorization policy | `authentication-authorization` |

## Project discovery

Record the evidence that changes the design.

| Area | Evidence to collect |
|---|---|
| Platform | Shopify, Medusa, Saleor, custom or another cart implementation; name it and its version. |
| Identity | Guest cart token, customer ID, merge-on-login rule, cookie or header, expiry. |
| Line model | Variant reference, quantity, frozen unit price, currency, tax code, discount allocation, metadata. |
| Pricing | Price source, price list, currency, rounding rule, compare-at handling. |
| Discounts | Coupon, automatic promotion, stacking, exclusivity, priority, allocation across lines, refund behavior. |
| Tax | Tax service, calculation trigger, address requirement, inclusive or exclusive convention, persistence. |
| Shipping | Rate source, estimation vs final rate, free-shipping threshold, address dependency. |
| Inventory | Reservation model, expiry, oversell policy, backorder and preorder rules. |
| Concurrency | Version column, conditional updates, row locks, idempotency keys, cart merge behavior. |
| Totals | Stored total versus recomputed total, tax rounding, display formatting, audit of changes. |
| Acceptance | The cart scenario, concurrency count and amount parity check that prove completion. |

Version gate: cart APIs and discount engines differ by platform and version. Shopify checkout, Medusa promotions and a custom engine do not share discount stacking semantics or tax behavior. Read the pinned version.

## Workflow

1. **State the financial contract.** Write the total identity: `sum(line subtotals) - discount total + tax + shipping = grand total`, in one currency, in minor units, with an explicit rounding rule.
2. **Model the cart and lines.** A cart belongs to a guest token or customer and has a status, currency, market and version. A line references a variant and carries quantity plus a frozen price and product snapshot.
3. **Reprice on the server.** Recompute from catalog price and rules on every mutation and before checkout. Ignore client-supplied prices, totals or discount amounts.
4. **Resolve price and currency once.** Resolve market, price list and effective price; freeze the unit amount and currency into the line. A later catalog change must not move an existing line.
5. **Apply discounts in a defined order.** Validate eligibility, choose exclusivity and stacking, compute the discount, allocate it across lines in integer minor units, and record the rule and version that produced it.
6. **Estimate tax and shipping as estimates.** Persist the calculation reference, address basis and timestamp; label them estimates until checkout confirms them. Recalculate when the address or lines change.
7. **Reserve stock with an explicit lifetime.** Use a conditional decrement or reservation row with an expiry. Release on removal, expiry, cancellation and failed payment. Decide the oversell policy and state it.
8. **Guard concurrency.** Use a cart version or conditional update for edits, a unique constraint for one active cart per owner, and an idempotency key for checkout creation. Handle zero-row updates as a conflict.
9. **Handle merge and login.** Define what happens to a guest cart on login: merge by variant, keep the higher quantity or replace. Make the merge idempotent and preserve price provenance.
10. **Verify amount parity.** Assert that the checkout amount equals the cart total for the same inputs, and that the created order total equals the authorized amount before capture.

### Total and discount rules

| Rule | Safe default | Why |
|---|---|---|
| Price authority | Server reads catalog price; client sends only variant and quantity | Client prices are attacker-controlled |
| Money type | Integer minor units plus ISO currency | Floats lose cents |
| Discount order | Line discounts, then cart discounts, then shipping discount | Order changes the result; document it |
| Stacking | Explicit allowlist with priority and exclusivity | Unlimited stacking gives away margin |
| Allocation | Proportional in minor units with remainder assigned deterministically | Per-line rounding can break the total |
| Tax basis | Discounted line amount, after allocation | Tax on undiscounted amount overcharges |
| Rounding | One documented rule at one layer | Two rounding points disagree |
| Negative total | Reject the cart or checkout with a domain error; model any credit as an explicit credit line | A negative total must never become a silent zero-charge order |
| Currency | One currency per cart; no cross-currency line | Mixing currencies has no valid total |
| Estimate | Persist provider reference and timestamp | Final tax may differ |

Financial invariants: no line has a negative quantity or a negative unit price; the discount total never exceeds the eligible subtotal; the grand total equals the sum of its components in the same currency; a reserved quantity is released exactly once; the checkout amount equals the cart total recomputed from the same frozen inputs.

## Correctness, security, performance and operations

### Correctness

- Reprice before every read that can lead to checkout; never trust a stored total without checking its inputs and version.
- Store the discount rule ID and version on the line or cart so a later rule change is explainable.
- Allocate rounding remainders deterministically, for example to the largest line and then by line ID.
- Keep quantity changes and reservation changes in one transaction so a failed update does not leak stock.
- Treat cart merge as a new priced state; reprice after merge rather than summing old totals.
- Expire reservations with a job and also check expiry on read; a late job must not allow oversell.

### Security

- Bind the cart to its owner or guest token; a cart ID alone is not authorization. Test ID substitution across tenants.
- Never expose another customer's cart, email, address or payment metadata through a shared cache.
- Apply coupon abuse controls: per-account and per-IP limits, single-use enforcement, expiry and minimum-spend checks on the server.
- Do not log full cart payloads with personal data; log cart ID, version, rule IDs and amounts.
- Validate quantity bounds and variant availability; reject unknown or archived variants.
- Use an idempotency key on checkout creation so a retry does not create two orders or double-reserve stock.

### Performance and operations

- Keep repricing O(lines), not O(catalog); batch variant and price lookups.
- Cache promotion definitions, not per-cart totals. Invalidate on rule change.
- Index active carts by owner and expiry; clean abandoned carts in bounded batches.
- Reservation rows need an index on expiry and variant; a scan per request will not scale.
- Set statement and lock timeouts so a stuck cart edit does not exhaust the pool.
- Version-dependent advice: discount stacking, tax-inclusive behavior and reservation APIs differ by platform and version. Verify them.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Client price trusted | Order total below catalog price | Recompute server-side; reject mismatched totals; add a negative test |
| Float money | One-cent drift after discount | Move to minor units; re-derive totals; compare to ledger |
| Discount stacking bug | Total below cost or below zero | Disable the rule, reject or repair affected carts to a valid non-negative total with an audited adjustment, add exclusivity tests |
| Rounding mismatch | Cart total differs from checkout total | Use one rounding layer and deterministic allocation; assert parity |
| Stale price | Cart shows yesterday's price | Freeze price at add time and reprice on explicit refresh, not silently |
| Oversell | Two carts buy the last unit | Conditional decrement or reservation with expiry; add a concurrent test |
| Leaked reservation | Stock unavailable after abandonment | Expire reservations; reconcile reserved versus on-hand |
| Cart merge duplicates | Same variant appears twice | Merge by variant key; reprice; make merge idempotent |
| Coupon replay | Same coupon used repeatedly | Single-use record scoped to account and cart; unique constraint |
| Tax estimate treated as final | Order undercollects tax | Label estimate, recalculate at checkout, persist the final calculation |

Recovery: freeze the affected promotion or reservation path, capture cart versions and rule IDs, determine whether the defect is pricing, allocation, concurrency or provider data, repair with a bounded script, then re-run amount-parity and concurrent-purchase checks. Report `blocked` when the platform version, tax service or inventory access is unavailable.

## Verification and completion criteria

- **Total identity:** for a cart with a line discount, a cart discount and tax, assert each component and the grand total in minor units.
- **Parity:** assert the checkout amount equals the cart total for the same frozen inputs, and the order total equals the authorized amount.
- **Discount:** test eligible, ineligible, expired, single-use and stacked coupons; assert the expected total and a recorded rule ID.
- **Rounding:** use amounts that produce remainders; assert the sum of allocated discounts equals the discount total.
- **Concurrency:** add the last unit from two carts at once; assert one reservation and one sold-out result, not two.
- **Expiry:** abandon a cart; assert the reservation releases once and the stock is purchasable again.
- **Authorization:** request another customer's cart by ID; assert denial and no data leakage.
- **Evidence:** record platform version, commands, row counts and observed amounts. Never claim a checkout or payment flow ran unless it did.

Complete when the total identity is enforced in one server-side path, prices and discounts are frozen with provenance, tax and shipping are labelled estimates, stock reservation has an expiry and a concurrency guard, and parity and authorization tests pass.

## Related first-party skills

Load only what the task needs. `payments` is planned; use the first-party fallback and record the gap.

| Skill | Load when | Boundary |
|---|---|---|
| `ecommerce` | The task spans cart, catalog and orders | Family entry point |
| `ecommerce-catalog` | Variant, price or availability data is missing | Catalog model and price records |
| `ecommerce-orders` | Cart becomes an order and must stay amount-aligned | Order and payment state |
| `ecommerce-admin` | Promotion authoring needs approval and audit | Back-office controls |
| `ecommerce-fulfillment` | Reservation becomes allocation and shipment | Inventory allocation |
| `database-transactions` | Reservation and total writes need one atomic boundary | Isolation and retry |
| `backend-business-logic` | Idempotency, conflict handling and side effects | Use-case contract |
| `backend-validation` | Quantity, coupon or address input is untrusted | Boundary validation |
| `authentication-authorization` | Guest-to-customer cart ownership | Authorization policy |
| `payments` (planned) | Payment method or provider behavior dominates | Provider integration |

## External recommendations

None. Cart pricing and reservation are first-party domain logic; tax and payment providers are integration boundaries, not bundled skills.

## Sources

- Shopify, *Cart* (Storefront API, page version 2026-10), accessed 2026-12-08: https://shopify.dev/docs/api/storefront/latest/objects/Cart
- Medusa, *Promotions* and *Cart* module documentation, accessed 2026-12-08: https://docs.medusajs.com/
- Stripe, *Idempotent requests*, accessed 2026-12-08: https://docs.stripe.com/api/idempotent_requests
- Stripe, *Stripe Tax* calculation concepts, accessed 2026-12-08: https://docs.stripe.com/tax
- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-08: https://www.postgresql.org/docs/current/transaction-iso.html
- ISO 4217 currency codes and minor units, accessed 2026-12-08: https://www.iso.org/iso-4217-currency-codes.html

## Reference map

| File | Load when |
|---|---|
| [Cart model](references/cart-model.md) | Designing cart, line, ownership, merge and lifecycle |
| [Pricing and discounts](references/pricing-and-discounts.md) | Applying promotions, allocation, rounding and tax estimation |
| [Stock and concurrency](references/stock-and-concurrency.md) | Reserving inventory, expiring it and handling concurrent edits |
| [Failure modes](references/failure-modes.md) | A total, reservation or coupon defect needs a cause and recovery |
| [Sources](references/sources.md) | Confirming a platform or provider version before citing behavior |
