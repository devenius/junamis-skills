# Escaping and security in theme templates

## When to load this reference

Load when auditing a theme's templates, choosing an escaping function, handling forms or nonces in theme code, or reviewing a theme for the XSS, CSRF, SQL injection and file-access classes described in the WordPress security documentation.

## Principle

WordPress's stated principles: never trust user input; escape as late as possible; escape everything from untrusted sources, including the database and third parties; never assume; validation or rejection is better than sanitization. A theme's main job is output, so escaping is its main security responsibility.

Sanitize and validate on input, escape on output. They are not interchangeable: sanitizing makes data safe to store and process; escaping makes it safe to render in a specific context. Storing an escaped value breaks other contexts and causes double-encoding.

## Escaping by context

| Context | Function | Notes |
|---|---|---|
| HTML text | `esc_html()` | Removes HTML. Use for titles, terms, options, user data. |
| HTML attribute | `esc_attr()` | Escape the whole attribute value, not fragments. |
| URL (`href`, `src`, `action`) | `esc_url()` | Rejects unsafe schemes; use `esc_url_raw()` for storage. |
| Textarea | `esc_textarea()` | |
| Inline JavaScript | `esc_js()` | Better: pass data with `wp_localize_script()` or `wp_add_inline_script()` and `wp_json_encode()`. |
| JSON in an attribute | `wp_json_encode()` then `esc_attr()` | Never interpolate raw JSON into an attribute. |
| Allowed HTML | `wp_kses( $html, $allowed )` | Explicit tag/attribute allowlist. |
| Post content HTML | `wp_kses_post()` | Only when post HTML is intended. |
| Numeric | `(int)`, `absint()`, `(float)` | Cast at the sink. |
| Translation | `esc_html__()`, `esc_html_e()`, `esc_attr__()`, `esc_attr_e()` | Translate and escape in one call. |
| XML | `esc_xml()` | For feeds and XML output. |

Escape at the point of output, not when assigning a variable:

```php
// Correct: each sink gets its own escaping.
echo '<a href="' . esc_url( $url ) . '">' . esc_html( $title ) . '</a>';
```

```php
// Wrong: one escaped value reused in several contexts.
$title = esc_html( $title );
echo '<a title="' . $title . '">' . $title . '</a>';
```

## Common theme defects

- `echo $post->post_title;` instead of `esc_html( get_the_title() )`.
- `the_content()` on untrusted content without a deliberate decision; it applies `the_content` filters and can output rich HTML.
- URL attributes escaped with `esc_attr()` instead of `esc_url()`.
- Alt text built from user data without `esc_attr()`.
- Inline script built by concatenation instead of `wp_json_encode()`.
- `$_GET`, `$_POST` or `$_SERVER` echoed directly.
- Custom fields rendered without escaping because "only editors can enter them". Editors are users too.
- `echo get_theme_mod( 'x' )` without escaping; the Customizer value is stored data.

## Forms, nonces and capabilities

If a theme includes a form or a state-changing link:

```php
<form method="post">
  <?php wp_nonce_field( 'my_theme_action', 'my_theme_nonce' ); ?>
  <input type="text" name="my_value" />
  <?php submit_button(); ?>
</form>
```

On handling:

```php
if ( ! isset( $_POST['my_theme_nonce'] )
  || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['my_theme_nonce'] ) ), 'my_theme_action' ) ) {
    wp_die( esc_html__( 'Invalid request.', 'my-theme' ) );
}
if ( ! current_user_can( 'edit_theme_options' ) ) {
    wp_die( esc_html__( 'You are not allowed to do this.', 'my-theme' ) );
}
```

Facts from the nonce documentation:

- A nonce is a "number used once" with a limited lifetime; the same nonce is reused for a user and action within that lifetime.
- Nonces help against CSRF but do not prevent replay.
- **Nonces must never be relied on for authentication, authorization or access control.** Use `current_user_can()` and always assume a nonce can be compromised.
- Admin-context verification uses `check_admin_referer()`; AJAX uses `check_ajax_referer()`; other contexts use `wp_verify_nonce()`.
- Nonces are pluggable, so unslash and sanitize before verifying.
- Logged-out users share user ID 0 by default; for critical guest actions, a session ID can be substituted via the `nonce_user_logged_out` filter.

Use `wp_nonce_url()` for URLs and `wp_create_nonce()` for other transports. Make the action string specific.

## SQL

Prefer WordPress APIs (`WP_Query`, `get_posts`, metadata functions) over raw SQL. When a direct query is necessary, use `$wpdb->prepare()`:

```php
$rows = $wpdb->get_results(
    $wpdb->prepare(
        "SELECT id, title FROM {$wpdb->prefix}my_table WHERE status = %s AND id = %d",
        $status,
        $id
    )
);
```

Placeholders (`%s`, `%d`, `%f`) must match the value type. Table and column names cannot be prepared; allowlist them. Do not concatenate user input into SQL even after sanitizing.

## File and request handling

- Do not trust files in the theme directory as executable input; a compromised theme file is code execution.
- Avoid reading arbitrary paths from request input. Canonicalize, resolve and check a base-directory prefix.
- Do not use `eval`, `extract()` on request data, or variable functions driven by input.
- Templates should not be reachable directly where they assume WordPress context; many themes guard with a check, and plugins/themes should avoid exposing internals.

## Version-dependent core issues

Themes inherit core vulnerabilities. The page-template path-traversal advisory GHSA-7hp8-65ch-5whp (published 2026-09-22) affected `get_page_template()` resolution when a theme has a top-level `page-*` directory, and could lead to conditional RCE with additional server preconditions. It was fixed in WordPress 7.1.2 and backported. Check the core version before concluding a theme is clean.

## Verification

- Grep changed templates for `echo`, `_e(`, `printf`, `<?=`. For each hit, name the escaping function and the context.
- Submit stored and reflected payloads such as `"><script>alert(1)</script>` through every user-editable field the template renders; inspect the DOM, not only the visual result.
- Test the allowed path: apostrophes, ampersands, Unicode names and query strings must still render correctly.
- Confirm state-changing forms reject a request with a missing or wrong nonce and with an unauthorized user.
- State exactly what was tested and what was not. Never claim an exploit or scan ran when it did not.
