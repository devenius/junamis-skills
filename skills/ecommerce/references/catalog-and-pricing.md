# Catalog and pricing

## When to load this reference

Load when modeling products, variants and options; choosing a price representation; configuring currencies, tax display or discounts; or diagnosing why a catalog change altered an existing order.

## Catalog model

| Concept | Owns | Common mistake |
|---|---|---|
| Product | Marketing identity, description, media, category | Using it as the sellable unit |
| Variant | The sellable unit: SKU, options, price, weight, tax class | Putting price on the product and losing per-variant differences |
| Option | Axis such as size or color, with values | Free-text options that cannot be filtered or deduplicated |
| Category/collection | Navigation and grouping | Using category as a pricing or tax rule source |
| Publish state | Draft, active, archived, scheduled | Deleting instead of archiving, breaking order history |
| Media | Images and documents with alt text and order | Storing binary data in the primary database |

Rules:

- A variant is the unit that carries SKU, price, tax class and inventory. Anything purchasable must resolve to exactly one variant.
- Keep a stable internal identifier separate from any provider or platform identifier.
- Archive rather than delete. Historical orders reference products that may no longer be sold.
- Localize names and descriptions separately from price and currency.
- Media belongs in object storage with a CDN; store references, dimensions, alt text and ordering.

## Money representation

- Store integer minor units plus an ISO currency code. Never store money as a float.
- Know the currency exponent: most currencies use two decimals, some use zero or three. Use the currency's own exponent, not a global constant.
- Keep unit price, line total, discount allocation, tax and shipping as separate fields with the same currency.
- Define rounding once: per line, per tax rate, or per invoice. Apply it at the same step every time and test boundaries.
- Do not convert currency at read time. If multiple currencies are offered, store the presentment currency and the rate used, and keep the merchant currency for accounting.

## Price books and tax display

| Model | Use when | Cost |
|---|---|---|
| Single price per variant | One market, one currency | Inflexible for regions and B2B |
| Price list per market/currency | Multiple regions or contracts | More data to maintain; fallback rules needed |
| Tiered or volume pricing | B2B, wholesale, quantity breaks | Calculation complexity and rounding |
| Customer-specific price | Negotiated contracts | Authorization and audit requirements |

Decide whether displayed prices include tax:

- **Tax-inclusive:** the customer-facing price is final; tax is extracted from it. Rounding must reconcile to the total.
- **Tax-exclusive:** tax is added at checkout based on the address and the tax service. The displayed price is not the final charge.

Never mix models within one cart or order unless the tax service explicitly supports it. The order must record which model applied.

## Discounts and promotions

- Model discounts as rules with eligibility, scope (order, line, shipping), value (fixed or percentage), stacking policy and priority.
- Apply discounts in a deterministic order and record the allocation per line, not only the order total.
- Cap discounts so a total cannot go negative unless store credit is a deliberate payment method.
- Make code redemption idempotent per customer and per order; decide whether codes are reusable.
- Expiry and usage limits need a single enforcement point; checking in two places produces drift.

## Tax and shipping boundaries

- Tax is calculated by the detected tax service or platform for the destination and product tax class. Record the service, its version and the response identifier.
- Shipping cost is a priced line with its own tax treatment; do not bury it in the item price.
- Store the tax and shipping snapshot on the order. A later rate change must not alter a historical invoice.
- Duties, import fees and additional fees are separate lines with their own jurisdiction and remittance owner.

## Catalog change safety

Before changing a product, price or tax class:

1. Identify whether any active cart, subscription or draft order references it.
2. Decide whether the change applies to new purchases only or also to open carts.
3. Never rewrite historical order lines; correct with a credit, refund or adjustment instead.
4. For a price change, verify the storefront, checkout, admin and provider all read the same source.
5. For deletion, verify no foreign key or order reference breaks; archive instead.

## Verification

- A product with three options and two values each exposes the expected variant combinations and each has a unique SKU.
- A price change after an order leaves the order, invoice and refund math unchanged.
- Rounding tests at half-unit boundaries reconcile line totals to the order total.
- Tax-inclusive and tax-exclusive carts produce the documented customer-facing total.
- A discount cannot reduce a total below zero or exceed its scope.
- Archived products remain readable in historical orders.

## Sources

- Shopify, *Products and variants*: https://shopify.dev/docs/apps/build/products (accessed 2026-12-08; API version 2026-10).
- Stripe, *Prices and products*: https://docs.stripe.com/products-prices/overview (accessed 2026-12-08).
- Adyen, *Amounts and currency*: https://docs.adyen.com/development-resources/currency-codes (accessed 2026-12-08).
- ISO 4217 currency codes and minor units: https://www.iso.org/iso-4217-currency-codes.html (accessed 2026-12-08).
- OWASP, *Business Logic Security Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Business_Logic_Security_Cheat_Sheet.html (accessed 2026-12-08).
