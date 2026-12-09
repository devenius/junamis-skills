# Catalog and payments

## Products

`wc_get_product( $id )` returns a `WC_Product` subclass. Use the type-specific getters rather than postmeta.

| Type | Class | Characteristics |
|---|---|---|
| Simple | `WC_Product_Simple` | One price, optional stock |
| Variable | `WC_Product_Variable` | Parent with attribute-driven variations |
| Variation | `WC_Product_Variation` | Child of a variable product |
| Grouped | `WC_Product_Grouped` | A collection of other products |
| External | `WC_Product_External` | Affiliate link, no cart |
| Custom | Your subclass | Registered through `woocommerce_product_class` and a type term |

Flags: virtual (no shipping) and downloadable (files) apply across types. Variations can have their own SKU, price, stock and image.

```php
$product = wc_get_product( $product_id );
if ( $product && $product->is_type( 'variable' ) ) {
    foreach ( $product->get_children() as $variation_id ) {
        $variation = wc_get_product( $variation_id );
        $sku       = $variation->get_sku();
        $stock     = $variation->get_stock_quantity();
    }
}
```

Never read `_price`, `_stock` or `_sku` postmeta directly: caching, lookup tables and CRUD objects can disagree with the raw rows.

## Catalog invariants

Prices, stock and variants follow the generic rules in `ecommerce-catalog`: one price representation, snapshotted order lines, one availability definition. WooCommerce provides the mechanism; the invariant is still yours to enforce.

## Payment gateway seam

```php
class My_Gateway extends WC_Payment_Gateway {
    public function __construct() {
        $this->id                 = 'my_gateway';
        $this->has_fields         = true;
        $this->method_title       = 'My Gateway';
        $this->supports           = array( 'products', 'refunds' );
        $this->init_form_fields();
        $this->init_settings();
    }

    public function process_payment( $order_id ) {
        $order = wc_get_order( $order_id );
        // create the provider payment, then redirect
        return array(
            'result'   => 'success',
            'redirect' => $redirect_url,
        );
    }
}

add_filter( 'woocommerce_payment_gateways', function ( $gateways ) {
    $gateways[] = 'My_Gateway';
    return $gateways;
} );
```

Rules:

- Complete the order only after the provider confirms payment: `$order->payment_complete( $transaction_id )` on a verified event, never on the browser return alone.
- On failure, set the order to failed and keep the customer able to retry.
- Verify provider webhooks (signature over the raw body) and make handlers idempotent.
- Refund through the provider and record it on the order; never refund more than was captured.
- Keep card data out of your server: use hosted fields or redirect flows.

The provider's API, webhook format and refund semantics belong to `payments`, `payments-providers`, `payments-webhooks` and `payments-security`.

## Where each concern lives

| Concern | Home |
|---|---|
| Gateway registration, settings, WooCommerce order handoff | `wordpress-woocommerce` |
| Provider SDK, intents, capture, refunds, webhooks, PCI | `payments*` |
| Totals, currency, tax display, order state machine | `ecommerce`, `ecommerce-orders` |
| Stock reservation and oversell | `ecommerce-cart` / `ecommerce-fulfillment` |
| Admin permissions, approvals, audit | `ecommerce-admin`, `wordpress-security` |
