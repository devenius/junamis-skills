# REST endpoints and security

## Registering a REST route

Register on `rest_api_init`, not at include time:

```php
add_action( 'rest_api_init', function () {
    register_rest_route(
        'myplugin/v1',
        '/books/(?P<id>\d+)',
        array(
            'methods'             => WP_REST_Server::READABLE,
            'callback'            => 'myplugin_get_book',
            'permission_callback' => function ( WP_REST_Request $request ) {
                return current_user_can( 'read_mp_book', (int) $request['id'] );
            },
            'args'                => array(
                'id' => array(
                    'required'          => true,
                    'validate_callback' => static function ( $param ) {
                        return is_numeric( $param );
                    },
                    'sanitize_callback' => 'absint',
                ),
            ),
        )
    );
} );
```

Key rules from the REST API handbook:

- **Namespace** as `vendor/v1` so two plugins cannot collide.
- **Always provide `permission_callback`.** Since WordPress 5.5 a missing callback triggers a `_doing_it_wrong()` notice. Use `__return_true` only for genuinely public data.
- The permission callback runs after authentication, so `current_user_can()` reflects the authenticated user. It receives the request and may return `true`, `false` or a `WP_Error`.
- **Validate and sanitize argument by argument** with `validate_callback` and `sanitize_callback`; then the main callback can assume clean input.
- Return data, a `WP_REST_Response` or a `WP_Error`. Do not `die()` or `wp_send_json()` inside a REST callback; the server handles serialization, headers, linking and embedding.
- Use `WP_REST_Controller` for larger route sets; it gives you the `register_routes`, `get_items`, `get_item`, `create_item`, `update_item`, `delete_item` and `*_permissions_check` conventions.
- For post types and taxonomies, `show_in_rest => true` exposes the standard routes; use `rest_route_for_post`/`rest_route_for_term` for custom mapping.

## Authentication versus authorization

- **Authentication** establishes who the caller is (cookie + nonce, application password, OAuth, etc.).
- **Authorization** decides whether that caller may perform the action.

The REST API may return `rest_forbidden` (403) when the permission callback denies the request, or an authentication error when no valid credentials were supplied. A cookie-authenticated request needs a nonce; a request without one may be treated as anonymous. Do not loosen the permission callback to make a client work; fix the client's authentication.

## Nonces

A WordPress nonce is a per-user, time-limited hash that mitigates CSRF. It is *not* a one-time token and is *not* authorization. Default lifetime is one day, but validation uses two ticks, so the effective lifetime is 12–24 hours. Nonces are unreliable once a user logs in or out asynchronously.

Create and verify:

| Context | Create | Verify |
|---|---|---|
| URL | `wp_nonce_url( $url, $action )` | `check_admin_referer( $action )` or `wp_verify_nonce()` |
| Form | `wp_nonce_field( $action )` | `check_admin_referer( $action )` |
| AJAX | `wp_create_nonce( $action )` | `check_ajax_referer( $action )` |
| REST / other | `wp_create_nonce( $action )` (often via `wp_localize_script`) | `wp_verify_nonce()` or `rest_cookie_check_errors` |
| Other | `wp_create_nonce( $action )` | `wp_verify_nonce( $nonce, $action )` |

Never rely on a nonce for access control: always call `current_user_can()` too.

## Capability checks

- `current_user_can( $cap )` for the current user, `user_can( $user, $cap, $object_id )` for a specific user.
- Check the capability that represents the action, not merely that a user is logged in.
- Re-check on every write path: form handler, AJAX handler, REST route and admin screen.
- Map object-level meta capabilities so "edit this book" is not granted by a generic capability.

## Sanitizing input

Sanitize and validate at the boundary:

- `sanitize_text_field`, `sanitize_textarea_field`, `sanitize_email`, `sanitize_url`/`esc_url_raw`, `absint`, `(int)`, `wp_kses` for allowed HTML.
- Validate shape and range (enum allow-list, numeric bounds) before storing.
- Use `$request` args in REST rather than reading `$_GET`/`$_POST` directly.
- Never `unserialize()` untrusted input; use `json_decode()`.

## Escaping output

Escape as late as possible, in the context where the value is printed:

| Context | Function |
|---|---|
| HTML text | `esc_html()` |
| HTML attribute | `esc_attr()` |
| URL in `href`/`src` | `esc_url()` |
| Inline JavaScript | `esc_js()` |
| `<textarea>` | `esc_textarea()` |
| Allowed HTML | `wp_kses_post()` or `wp_kses()` with an allow-list |
| XML | `esc_xml()` |
| JSON to JS | `wp_json_encode()` |

Combined localization helpers such as `esc_html__()` and `esc_attr_e()` escape and translate. Nonces printed into attributes must themselves be escaped.

## SQL

Use `$wpdb->prepare()` with placeholders for every untrusted value:

```php
$rows = $wpdb->get_results(
    $wpdb->prepare( "SELECT * FROM {$wpdb->prefix}mp_books WHERE author_id = %d", $author_id )
);
```

`$wpdb->insert()`, `update()` and `delete()` escape values for you when used with their array formats. Do not interpolate request data into SQL, and do not use `prepare()` with no placeholders.

## Other checks

- Guard direct file access with `ABSPATH`.
- Do not expose stack traces or secrets in errors; log detail server-side.
- Limit what appears in REST responses; do not leak private meta or user data by default.
- Rate-limit or cap expensive public routes.
- Review file uploads: validate MIME type and extension, store outside executable paths where possible, and never trust the client-provided name.
