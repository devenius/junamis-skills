# HPOS and orders

## Storage modes

| Mode | Authoritative tables | Notes |
|---|---|---|
| Legacy | `wp_posts` + `wp_postmeta` (`shop_order`) | Pre-HPOS default; still possible |
| HPOS | `wc_orders` + related tables | Default for new installs since WooCommerce 8.2 |
| Compatibility | One authoritative, one synced | Used during migration |

HPOS tables (with the site table prefix):

- `wc_orders` — order header: status, currency, totals, customer, dates.
- `wc_order_addresses` — billing and shipping addresses.
- `wc_order_operational_data` — operational fields.
- `wc_orders_meta` — order meta.

The option `woocommerce_custom_orders_table_enabled` selects the authoritative store. `woocommerce_custom_orders_table_data_sync_enabled` controls immediate sync, and `woocommerce_auto_flip_authoritative_table_roles` can flip roles once synchronization completes.

## The CRUD rule

```php
$order = wc_get_order( $order_id );
if ( ! $order ) { return; }

$total   = $order->get_total();
$status  = $order->get_status();          // no wc- prefix
$email   = $order->get_billing_email();
$note    = $order->get_meta( '_my_key' );

$order->update_meta_data( '_my_key', 'value' );
$order->add_order_note( 'Processed by integration.' );
$order->update_status( 'completed', 'Fulfilled.' );
$order->save();
```

Do not use `get_post_meta()`, `wp_update_post()` or raw SQL against `wp_posts` for orders. Under HPOS the order ID is not a post ID and those writes are invisible or corrupting.

Checking a type: `$order instanceof WC_Order` (or `WC_Order_Refund`, `WC_Subscription`). `$order->get_type()` returns the order type.

## Migration and sync

- Before enabling HPOS, verify every order-touching plugin declares compatibility. Incompatible plugins can disable the feature.
- Enable synchronization, let it drain, compare counts between stores, then flip the authoritative role.
- Manual sync: `wp wc cot sync`. Confirm the command in the installed version with `wp help wc cot`.
- Do not switch authoritative tables while orders are pending synchronization; WooCommerce blocks it for integrity.
- Keep a database backup before and after the switch (`wordpress-operations`).

## Statuses

Core: pending, processing, on-hold, completed, cancelled, refunded, failed, plus checkout-draft. Stored with a `wc-` prefix; read the effective list with `wc_get_order_statuses()`.

Custom status:

```php
add_action( 'init', function () {
    register_post_status( 'wc-awaiting-pickup', array(
        'label'                     => 'Awaiting pickup',
        'public'                    => true,
        'show_in_admin_status_list' => true,
    ) );
} );

add_filter( 'wc_order_statuses', function ( $statuses ) {
    $statuses['wc-awaiting-pickup'] = 'Awaiting pickup';
    return $statuses;
} );
```

Transition with `$order->update_status( 'awaiting-pickup' )`. Verify the filter name and registration pattern in the code reference for the installed version; newer releases may add helpers.

## Refunds and stock

Use `wc_create_refund()` or the order refund API; do not edit totals directly. Stock reduction on payment uses `wc_reduce_stock_levels()` and is restored on cancel/refund per store settings. Duplicate hook execution is the common cause of double stock changes: guard with order meta or an idempotency check.
