# Pricing and tax boundaries

## When to load this reference

Load when a catalog price must vary by market, currency, channel or customer group, when a price change must not affect existing orders, or when deciding which layer computes tax. Load it before adding a price field or a tax call.

## Ownership boundary

| Question | Owner | Not this skill |
|---|---|---|
| What is the list price of variant X in market M at time T? | `ecommerce-catalog` | Cart discounts |
| What does this cart line cost after promotion? | `ecommerce-cart` | Catalog base price |
| What tax applies to this cart at this address? | Detected tax service or `ecommerce-cart` | Tax rate tables invented locally |
| What was the order line price when the order was placed? | `ecommerce-orders` snapshot | Live catalog price |
| What amount is authorized, captured or refunded? | `ecommerce-orders` and `payments` (planned) | Catalog |

## Price record shape

| Field | Rule |
|---|---|
| Variant ID | Immutable foreign key |
| Currency | ISO 4217, uppercase |
| Amount | Integer minor units; never float |
| Price list / market | Explicit scope; no implicit global fallback without a rule |
| Compare-at | Presentation only; excluded from totals |
| Effective window | Nullable bounds; non-overlapping per scope |
| Tax inclusive flag | Explicit; do not infer from currency |

## Resolution order

1. Resolve the market from the request or the customer's established context, not from a client-supplied price.
2. Select the price list for that market and channel.
3. Select the record whose effective window contains the pricing instant.
4. If none exists, apply the documented fallback or return unavailable. Do not silently use another currency.
5. Freeze the resolved amount into the cart line; a later catalog change must not move it.

## Tax

Tax calculation depends on jurisdiction, product tax code, customer location, seller registration and the tax service's version. This skill does not encode rates.

- Store a product tax code and any tax category the detected service requires.
- Send the service the ship-to address, line amounts and tax codes; persist the returned calculation and its reference.
- Recalculate when the address or lines change, and record which calculation the order used.
- Tax-inclusive pricing changes how displayed and charged amounts relate; state the convention once.
- Never copy a rate from a blog, a competitor or a previous year and call it current.

## Multi-currency checklist

- [ ] Every sellable variant has a price in each enabled currency or a documented conversion rule.
- [ ] Rounding happens once, at a defined layer, with an explicit rule.
- [ ] Display formatting uses the currency's minor-unit exponent.
- [ ] The checkout currency matches the authorized currency.
- [ ] Refunds use the original capture currency and amount basis.
- [ ] Reports do not sum different currencies without a stated conversion.

## Price change safety

Version or effective-date prices. When a price changes, verify that new carts use the new record and existing carts keep their frozen line price. Existing orders must re-render from the snapshot, not from the catalog. If a bulk price update is required, rehearse on a copy, bound the batch, and keep a before/after report keyed by variant.

## Sources

- ISO 4217 currency codes and minor units, accessed 2026-12-08: https://www.iso.org/iso-4217-currency-codes.html
- Stripe, *Stripe Tax* and *Tax codes*, accessed 2026-12-08: https://docs.stripe.com/tax
- Shopify, *Contextual pricing* and market pricing fields, accessed 2026-12-08.
- Avalara and Vertex are examples of tax services; read the selected provider's current documentation rather than this reference for rates.
