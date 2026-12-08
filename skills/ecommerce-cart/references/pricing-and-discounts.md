# Pricing and discounts

## When to load this reference

Load when implementing promotion eligibility, stacking, allocation, rounding, tax estimation or shipping estimates. Load it before changing how a total is computed.

## Calculation order

1. Resolve each line's unit price and currency from the catalog.
2. Compute line subtotal = unit amount × quantity, in minor units.
3. Apply eligible line-level discounts.
4. Apply eligible cart-level discounts, allocated across lines.
5. Apply shipping discount to the shipping estimate.
6. Compute tax on the discounted amounts using the tax service.
7. Sum components into the grand total.

Document this order. Reordering steps changes the result and must be treated as a behavior change.

## Promotion rules

| Attribute | Meaning | Required |
|---|---|---|
| Code or automatic | How the promotion is triggered | Yes |
| Eligibility | Products, categories, customer group, channel, market | Yes |
| Conditions | Minimum spend, quantity, first order, date window | Yes |
| Benefit | Percentage, fixed amount, free shipping, gift | Yes |
| Exclusivity | Cannot combine with other promotions | Yes |
| Priority | Order among stackable promotions | Yes |
| Usage limit | Per customer, per cart, global | Yes |
| Allocation | Line, cart or shipping | Yes |
| Version | Immutable rule version | Yes |

Validate eligibility server-side from current data. A client may send a code, never a computed discount.

## Stacking and precedence

- Define whether promotions are exclusive, stackable or best-of.
- Apply a deterministic priority. Equal priority needs a tie-breaker such as promotion ID.
- Stop applying a promotion when its conditions no longer hold after earlier discounts.
- Cap the total discount at the eligible subtotal and record any unapplied remainder.
- A free-shipping promotion affects shipping, not the merchandise subtotal.

## Allocation and rounding

Allocate a cart-level discount proportionally to line subtotals. Compute each share as an integer, then distribute the remainder deterministically, for example by largest fractional part and then line ID. Assert that allocated shares sum exactly to the discount total.

Use the same rule for tax allocation when the tax service returns a cart-level amount. Do not round per line and then sum; round once at the defined layer.

## Tax estimation

| Decision | Safe default |
|---|---|
| When to calculate | After address is known enough for jurisdiction; recalculate on address or line change |
| What to send | Ship-to address, line amounts after discount, tax codes, currency |
| What to store | Provider reference, amount, timestamp, address basis |
| What to display | Labelled estimate until checkout confirms |
| Inclusive pricing | Explicit flag; do not infer from locale |
| Failure | Show unavailable or block checkout; never guess a rate |

## Shipping estimate

Shipping depends on destination, weight and dimensions, service level and carrier rules. Treat pre-address estimates as ranges. Persist the selected rate reference; re-quote at checkout. A free-shipping threshold is evaluated on the merchandise subtotal after eligible discounts, unless the business rule says otherwise.

## Worked invariant checks

- `sum(line.discount_allocated) == cart.discount_total`
- `sum(line.subtotal_after_discount) + tax + shipping == grand_total`
- `grand_total >= 0`
- `cart.currency == every line.currency == tax.currency == shipping.currency`
- `checkout.amount == grand_total` for the same frozen inputs

## Sources

- Shopify, *Discounts* and *Cart* API concepts, accessed 2026-12-08.
- Medusa, *Promotions* module documentation, accessed 2026-12-08.
- Stripe, *Stripe Tax* calculation concepts, accessed 2026-12-08.
- ISO 4217, currency minor units, accessed 2026-12-08.
