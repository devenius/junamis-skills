# Hooks and extensions

## Hook model

WooCommerce is WordPress: it uses `add_action` / `do_action` and `add_filter` / `apply_filters`. Names use `woocommerce_` or `wc_` prefixes. The hook list is large and changes; always confirm a hook in the installed source or the code reference before depending on it.

Representative, long-standing hooks:

| Hook | Type | When |
|---|---|---|
| `woocommerce_checkout_create_order` | action | Order object created at checkout; modify before saving |
| `woocommerce_new_order` | action | New order created |
| `woocommerce_order_status_changed` | action | Status transition; receives order ID, from, to, order |
| `woocommerce_payment_complete` | action | Payment completed |
| `woocommerce_add_to_cart` | action | Item added to cart |
| `woocommerce_available_payment_gateways` | filter | Gateways offered at checkout |
| `woocommerce_payment_gateways` | filter | Register gateway classes |
| `wc_order_statuses` | filter | Effective order status list |
| `woocommerce_order_data_store` | filter | Order data store selection (HPOS) |

Arguments, order and timing differ by version and by checkout path. A hook that fires in classic checkout may not fire in blocks.

## Extension structure

A WooCommerce extension is a WordPress plugin:

- Header in the main PHP file, `Requires Plugins: woocommerce` where supported.
- Guard against WooCommerce being inactive (`class_exists( 'WooCommerce' )`).
- Declare HPOS and cart/checkout blocks compatibility during `before_woocommerce_init`.
- Use `WC_` classes and the order CRUD API, not post APIs.
- Register settings through the gateway or settings API, not bespoke option pages that bypass capability checks.
- Namespace and prefix everything to avoid collisions with WooCommerce and other plugins.

## Idempotency

Hooks can run twice after retries, duplicate webhooks or manual reprocessing. Guard side effects:

```php
add_action( 'woocommerce_payment_complete', function ( $order_id ) {
    $order = wc_get_order( $order_id );
    if ( ! $order || $order->get_meta( '_my_fulfilment_sent' ) ) {
        return;
    }
    // send fulfilment once
    $order->update_meta_data( '_my_fulfilment_sent', current_time( 'mysql' ) );
    $order->save();
} );
```

A stored marker, an idempotency key or a unique constraint is better than a read-then-write check under concurrency.

## Background jobs

WooCommerce uses Action Scheduler for async work (emails, webhooks, subscription renewals). A failed or stuck queue silently stops these. Inspect it with the WooCommerce admin Scheduled Actions screen or the `wp action-scheduler` commands when available; fix the cause before bulk-retrying.

## Debugging

- Enable logging in WooCommerce settings and read the logs under `wp-content/uploads/wc-logs/`.
- Use a staging store, a test payment gateway and test products.
- Disable extensions by halves on staging to find a conflict.
- Query Monitor shows hooks, queries and HTTP calls for a request.
- Never debug by editing production order rows.
