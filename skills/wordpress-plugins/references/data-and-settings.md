# Data, settings, content types and capabilities

## Choosing where data lives

| Need | Use | Notes |
|---|---|---|
| Small configuration values | Options API (`register_setting`, `get_option`, `update_option`) | Autoloaded options are loaded on every request; do not autoload large data. |
| Short-lived cached values | Transients | Expire and invalidate deliberately; an external object cache changes behavior. |
| Data attached to a post/term/user | Post, term or user meta | Preferred over a custom table for content-bound data; use `register_post_meta` for typed, REST-aware meta. |
| Queryable domain records | Custom table | Only when you need indexes, joins or volume that meta cannot serve; you own migrations and cleanup. |
| Uploaded files | `wp_upload_dir()` | Never write into the plugin directory; it may be read-only and is wiped on update. |

Rules:

- Prefix every option, transient and meta key.
- Never store secrets (API keys, tokens) in plain options without saying so; WordPress options are not a secrets vault.
- Decide whether data survives uninstall and document it.
- Version your schema and data shape; migrate on upgrade, not on every request.

## The Settings API

The Settings API (since WordPress 2.7) handles form submission, nonces and sanitization for admin settings pages. Register on `admin_init`:

```php
function myplugin_settings_init() {
    register_setting(
        'myplugin_settings_group',
        'myplugin_settings',
        array(
            'type'              => 'array',
            'sanitize_callback' => 'myplugin_sanitize_settings',
            'default'           => array(),
        )
    );
    add_settings_section(
        'myplugin_main',
        'Main settings',
        'myplugin_section_intro',
        'myplugin'
    );
    add_settings_field(
        'myplugin_api_url',
        'API URL',
        'myplugin_api_url_field',
        'myplugin',
        'myplugin_main'
    );
}
add_action( 'admin_init', 'myplugin_settings_init' );
```

Render the form on the settings page with:

```php
settings_fields( 'myplugin_settings_group' ); // nonce + option group
do_settings_sections( 'myplugin' );
submit_button();
```

Key points:

- The option group passed to `settings_fields()` must match the first argument of `register_setting()`.
- The form posts to `wp-admin/options.php`, which enforces the `manage_options` capability (and super-admin on multisite).
- Always provide a `sanitize_callback`; it receives the raw value and returns the value to store. Validate types, allow-list enums, and reject unexpected keys.
- Escape the field value on render (`esc_attr`, `esc_url`, `esc_textarea`), even though it came from your own option.
- `add_settings_error()` + `settings_errors()` surface validation messages.

## Custom post types

Register on `init` (after `after_setup_theme`, before `admin_init`) with `register_post_type()`:

```php
function myplugin_register_book() {
    register_post_type(
        'mp_book',
        array(
            'labels'       => array( 'name' => __( 'Books', 'my-plugin' ) ),
            'public'       => true,
            'has_archive'  => true,
            'show_in_rest' => true,
            'rewrite'      => array( 'slug' => 'books' ),
            'supports'     => array( 'title', 'editor', 'thumbnail' ),
        )
    );
}
add_action( 'init', 'myplugin_register_book' );
```

Rules from the handbook:

- Prefix the identifier and keep it **20 characters or fewer** (the `post_type` column is a `VARCHAR(20)`).
- Do not use `wp_`.
- A generic identifier such as `product` can collide with another plugin; two plugins cannot both own the same post type without disabling one.
- Put content types in a plugin, not a theme, so content survives a theme change.
- Use a specific rewrite slug; a generic slug collides too.
- Flush rewrite rules on activation, not on every load.

## Custom taxonomies

Register on `init` with `register_taxonomy( $taxonomy, $object_types, $args )`. Choose `hierarchical => true` for category-like behavior and `false` for tag-like behavior. Set `show_admin_column`, `rewrite`, and `show_in_rest` deliberately. Prefix the taxonomy name and the terms it stores.

## Roles and capabilities

Roles are stored in the `user_roles` option; a role is a named set of capabilities. Default roles include Administrator, Editor, Author, Contributor, Subscriber (and Super Admin on multisite).

- `add_role( $key, $name, $caps )` creates a role once; later calls do nothing, including capability changes.
- `get_role( $key )->add_cap( $cap, $grant )` adjusts an existing role.
- `remove_role()` and `remove_cap()` reverse them.
- `current_user_can( $cap )` checks the current user; `user_can( $user, $cap, $object_id )` checks a specific user and optional object.
- `current_user_can_for_site( $site_id, $cap )` checks a specific site on multisite.

Design advice:

- Use the narrowest capability that matches the action, not `manage_options` by default.
- Map custom post type capabilities (`capability_type`, `capabilities`) so editing permissions are meaningful.
- Map meta capabilities with `map_meta_cap` when an action depends on the object (for example "can edit this specific book").
- Add and remove custom capabilities on activation and uninstall; do not run role mutation on every request.
- `is_admin()` means "admin context", not "administrator user". Never use it as an authorization check.

## Multisite

- Network activation changes which sites run the plugin.
- Per-site options differ from `get_site_option()`/`update_site_option()`.
- A custom table may need one per site or one shared table; decide explicitly.
- Test activation, upgrade and uninstall on a network, not just a single site.
