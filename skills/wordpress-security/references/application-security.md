# Application security in WordPress code

## When to load this reference

Load when reviewing or writing a theme, plugin or mu-plugin that handles input or performs privileged actions: capability checks, nonces, sanitization, escaping, SQL, REST routes, AJAX, file operations and output of stored data.

## The control chain

For every request handler, answer four questions in order:

1. **Who is allowed?** A capability check that matches the action.
2. **Did they intend it?** A nonce for state-changing requests.
3. **Is the input valid?** Validation and sanitization at the boundary.
4. **Is the output safe?** Escaping at each sink.

A missing link is a defect even when the others are present.

## Capabilities

```php
if ( ! current_user_can( 'edit_post', $post_id ) ) {
    wp_die( esc_html__( 'Not allowed.', 'my-plugin' ) );
}
```

- Check capabilities, never role names. Roles are editable bundles.
- Prefer the meta capability with the object ID (`edit_post`, `delete_post`, `manage_options`, `upload_files`) so `map_meta_cap` can apply ownership and status rules.
- `is_admin()` is a request-context check, not an authorization check.
- `is_super_admin()` is for multisite network authority; do not use it as a general admin test in single site.
- Enforce in every entry point: `admin_init`/admin pages, `admin_post_*`, `wp_ajax_*`/`wp_ajax_nopriv_*`, REST `permission_callback`, cron events and front-end handlers.
- Hiding a button is not a check. The request can be sent directly.

```php
// REST route.
register_rest_route( 'my-plugin/v1', '/items/(?P<id>\d+)', array(
    'methods'             => 'POST',
    'callback'            => 'my_plugin_update_item',
    'permission_callback' => function ( $request ) {
        return current_user_can( 'edit_post', (int) $request['id'] );
    },
    'args'                => array(
        'id' => array( 'sanitize_callback' => 'absint', 'validate_callback' => 'is_numeric' ),
    ),
) );
```

Never use `__return_true` as `permission_callback` for a route that reads or writes non-public data.

## Nonces

| Transport | Create | Verify |
|---|---|---|
| Admin form | `wp_nonce_field( $action, $name )` | `check_admin_referer( $action, $name )` |
| URL | `wp_nonce_url( $url, $action )` | `check_admin_referer()` or `wp_verify_nonce()` |
| AJAX | `wp_create_nonce( $action )` | `check_ajax_referer( $action )` |
| Other | `wp_create_nonce( $action )` | `wp_verify_nonce( $nonce, $action )` |

Rules:

- A nonce prevents CSRF; it does not authenticate or authorize. Always pair it with a capability check.
- Nonces have a limited lifetime and are reusable within it; they do not stop replay.
- They are pluggable, so unslash and sanitize the value before verification:
  `wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['nonce'] ) ), 'action' )`.
- Make the action specific to the object and operation.
- For guests, all requests share user ID 0; the `nonce_user_logged_out` filter can substitute a session ID for critical actions.
- Do not pass a nonce through a cache that serves it to other users.

## Input: validate then sanitize

Validation rejects; sanitization cleans. WordPress's guidance is that validation/rejection is better where possible.

```php
$sort = isset( $_GET['sort'] ) ? sanitize_key( wp_unslash( $_GET['sort'] ) ) : 'date';
if ( ! in_array( $sort, array( 'date', 'title', 'menu_order' ), true ) ) {
    $sort = 'date'; // reject or fall back
}
$id = isset( $_POST['id'] ) ? absint( $_POST['id'] ) : 0;
```

- Unslash request data (`wp_unslash`) before sanitizing; WordPress adds slashes to superglobals.
- Use strict comparison (`===`, `in_array(..., true)`) for allowlists.
- Never trust `$_SERVER`, headers, cookies or hidden fields.
- Sanitize for the destination type, not with one generic function.

## Output: escape by context

| Context | Function |
|---|---|
| HTML text | `esc_html()` |
| Attribute | `esc_attr()` |
| URL | `esc_url()` / `esc_url_raw()` when storing |
| Textarea | `esc_textarea()` |
| JS inline | `esc_js()`; prefer `wp_json_encode()` |
| JSON attribute | `wp_json_encode()` then `esc_attr()` |
| Allowed HTML | `wp_kses( $html, $allowed )`; `wp_kses_post()` only for post content |
| Translation | `esc_html__()`, `esc_html_e()`, `esc_attr__()`, `esc_attr_e()` |

Escape at the sink, even for data that was sanitized on input and even for data from the database. Admin users are users too.

## SQL

Use the API: `WP_Query`, `get_posts`, `get_post_meta`, `update_option`, etc. For direct queries, prepare:

```php
global $wpdb;
$rows = $wpdb->get_results(
    $wpdb->prepare(
        "SELECT id, title FROM {$wpdb->prefix}my_table WHERE status = %s AND id = %d",
        $status,
        $id
    )
);
```

- Placeholders must match types (`%s`, `%d`, `%f`).
- Table and column names cannot be prepared; allowlist them.
- Never concatenate request data into SQL after "sanitizing".
- `$wpdb->prepare()` requires a placeholder in the query; do not use it as a generic quoter.

## File handling

- Validate uploads with `wp_check_filetype_and_ext()` and the real MIME type; store media through `media_handle_upload()` where possible.
- Deny PHP execution in uploads.
- Canonicalize a path, resolve it, and confirm it stays inside an allowed base before reading or writing.
- Do not use request data to choose an executable or a file to include.
- Avoid `eval`, `extract()` on request data, and variable functions driven by input.

## Serialization and rich text

- Prefer `wp_json_encode()` over `serialize()` for data exchange.
- `maybe_unserialize()` on untrusted input is an object-injection risk; restrict allowed classes or use JSON.
- Rich HTML from untrusted authors needs `wp_kses` with an explicit allowlist that excludes event handlers and unsafe URL schemes.
- Shortcodes can execute code; treat them as a sink.

## Multisite notes

- `is_super_admin()` and network capabilities differ from site capabilities. Check the capability for the site being acted on.
- Network-activated plugins run everywhere; a defect there has network blast radius.
- User tables are shared; a compromise in one site can affect identity across the network.

## Verification

- For each handler, record: capability, nonce, sanitization, escaping, and the test that proves it.
- Send requests without a nonce, with a wrong nonce, as a lower-privileged user and as a logged-out user; all should be rejected.
- Submit quotes, angle brackets, JSON-breaking characters and Unicode through every field; inspect the DOM.
- Try object IDs belonging to another user or site.
- Confirm allowed content still renders and legitimate users still succeed.
