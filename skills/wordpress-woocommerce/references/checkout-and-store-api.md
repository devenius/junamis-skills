# Checkout and Store API

## Two checkout paths

| Path | Rendering | Data | Typical customization |
|---|---|---|---|
| Classic | PHP templates, `[woocommerce_checkout]`, `WC()->checkout()` | `WC()->cart`, checkout fields, AJAX | Template overrides, field filters, gateway PHP |
| Blocks | React Cart/Checkout blocks | Store API (`wc/store/v1`) | Blocks integration classes, Store API extension |

A store may run one or both. Confirm which pages contain which shortcode or block before changing checkout behavior.

## Store API essentials

- Base: `/wp-json/wc/store/v1/`; resources such as `/cart`, `/checkout`, `/products`, `/order/:id`.
- Unauthenticated but customer-scoped: it reads the current session, not arbitrary customers or orders.
- Session comes from cookies; `Nonce` and `Cart-Token` headers matter. Writes (for example updating the cart) need a nonce.
- It cannot write store settings or read other customers' data. Use the authenticated WC REST API for that.
- WC REST API keys do not authenticate Store API requests; as of 11.3.1 a request sending one is not executed as that key's user.
- Extend it through the `ExtendSchema` interface rather than injecting arbitrary response data; it is intentionally more constrained than classic filters.
- Outside Store API routes, WooCommerce does not load the cart for REST requests: call `wc_load_cart()`, then `WC()->cart->get_cart()` and `calculate_totals()` if your own route needs it.

## Cart and totals

- Always recalculate server-side; never trust client-supplied prices or totals.
- Cart item keys identify lines; merge and quantity rules can replace rather than add. The generic invariants live in `ecommerce-cart`.
- Coupons, shipping selection and tax display are part of the cart response; verify changes against an actual cart.
- Personal data must not be cached: cart and checkout responses are per customer.

## Blocks payment integration

A gateway that supports blocks needs a blocks integration class (extending the payment method type base) registered on the blocks payment registry action, in addition to the classic `WC_Payment_Gateway`. Without it, the gateway may work in classic checkout and be absent in blocks. Check the installed WooCommerce Blocks documentation and the current class names; this area changes frequently.

## Testing checkout

1. Add a product, change quantity, apply a coupon, select shipping.
2. Reach checkout with a test payment method.
3. Submit; confirm the order exists through `wc_get_order()` with expected items, totals and status.
4. Confirm the confirmation page and email, if enabled.
5. Repeat on the other checkout path if both exist.
6. Confirm no duplicate order or duplicate stock change on retry.
