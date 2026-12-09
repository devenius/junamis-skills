# Sources

Checked 2026-12-09. WooCommerce ships frequently; re-verify before citing.

## WooCommerce

- WooCommerce, *Releases*: https://developer.woocommerce.com/releases/ — 11.3.1 stable, released 2026-11-19; only the latest version is considered fully secure.
- WooCommerce, *High Performance Order Storage*: https://developer.woocommerce.com/docs/features/high-performance-order-storage/ — order tables, authoritative/backup roles, synchronization, `wp wc cot sync`, default for new installations since 8.2 (October 2023).
- WooCommerce, *Store API*: https://developer.woocommerce.com/docs/apis/store-api/ — `wc/store/v1`, session cookies, nonce and Cart-Token, `ExtendSchema`, 11.3.1 API-key behavior.
- WooCommerce, *REST API v3 products*: https://developer.woocommerce.com/docs/apis/rest-api/v3/products — product types `simple`, `grouped`, `external`, `variable`.
- WooCommerce plugin page: https://wordpress.org/plugins/woocommerce .
- WooCommerce license: https://github.com/woocommerce/woocommerce/blob/trunk/license.txt — GPL-2.0-or-later.
- WooCommerce code reference: https://woocommerce.github.io/code-reference/ .

## WordPress

- WordPress, *Download*: https://wordpress.org/download/ — WordPress 7.2 current at the check date.
- WordPress, *License*: https://wordpress.org/about/license .
- WordPress Plugin Handbook, *Cron*: https://developer.wordpress.org/plugins/cron/ .

## Note

Hook names, gateway integration classes, order statuses and Store API details are version-specific. Treat this file as a pointer to the official documentation and confirm against the installed WooCommerce version.
