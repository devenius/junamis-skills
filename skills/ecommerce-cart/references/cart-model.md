# Cart model

## When to load this reference

Load when defining cart ownership, line shape, lifecycle or guest-to-customer merge. Load it before adding a line field that checkout or orders will depend on.

## Cart and line fields

| Cart field | Purpose | Rule |
|---|---|---|
| `id` | Public reference | Opaque, not sequential |
| `owner` | Guest token or customer ID | Exactly one owner; never both |
| `status` | active, converted, abandoned, expired | Converted carts are immutable |
| `currency` | ISO 4217 | One per cart |
| `market` | Price and tax context | Resolved server-side |
| `version` | Optimistic concurrency | Increment on every priced mutation |
| `totals` | Cached components | Recomputed from lines and rules |
| `expires_at` | Abandonment boundary | Indexed for cleanup |

| Line field | Purpose | Rule |
|---|---|---|
| `variant_id` | Purchasable unit | Must be active and available |
| `quantity` | Units | Positive integer, bounded |
| `unit_amount_minor` | Frozen price | Integer, same currency as cart |
| `product_snapshot` | Title, SKU, options, tax code | Immutable after add |
| `discount_total_minor` | Allocated discount | Never exceeds line subtotal |
| `tax_amount_minor` | Estimated or final tax | Recalculable until checkout |
| `metadata` | Personalization | Not used for pricing |

## Ownership and access

- A guest cart is addressed by a high-entropy token stored in an HttpOnly, Secure, SameSite cookie. The token is the credential; the numeric cart ID is not.
- A customer cart is addressed by the authenticated customer ID. The server derives the owner; the body never supplies it.
- A shared cart or B2B cart needs an explicit membership table and role, not a shared token.
- Test one owner reading another owner's cart by ID. The expected result is not-found or forbidden, not the cart.

## Lifecycle

| State | Entry | Exit |
|---|---|---|
| active | First add | Checkout, explicit clear or expiry |
| converted | Order created | Terminal |
| abandoned | No activity past threshold | Cleanup job |
| expired | Reservation or cart TTL passed | Cleanup job |

Keep the converted cart or a snapshot for support. Do not mutate it after conversion; the order is the source of truth from then on.

## Merge on login

1. Read the guest cart and the customer's active cart.
2. Choose one target cart; do not create a third silently.
3. Merge lines by variant and personalization key.
4. Apply the documented quantity rule (sum with cap, max, or replace).
5. Re-resolve price and eligibility for the merged state.
6. Reprice, persist, and mark the guest cart consumed in the same transaction.
7. Make the operation idempotent by guest token and customer ID.

Never sum cached totals. Never keep two active carts for one customer after a successful merge.

## Line snapshot

Freeze the fields checkout and order rendering need: variant ID, SKU, title, selected options, unit price, currency, tax code and image reference. A later catalog rename, reprice or archive must not change the cart line or the order line. Keep the variant ID as a link for support, not as the rendering source.

## Sources

- Shopify, *Cart* object, Storefront API, accessed 2026-12-08.
- Medusa, *Cart* module documentation, accessed 2026-12-08.
- OWASP, *Session Management Cheat Sheet*, accessed 2026-12-08.
