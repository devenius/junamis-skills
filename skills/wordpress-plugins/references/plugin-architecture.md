# Plugin architecture and lifecycle

## The main file and header

A plugin is a PHP file with a header comment, usually inside its own directory under `wp-content/plugins/`. Only one file in the plugin should carry the header. The official header fields include:

- `Plugin Name` (required), `Plugin URI`, `Description`, `Version`
- `Requires at least` (WordPress), `Requires PHP`
- `Author`, `Author URI`, `License`, `License URI`
- `Text Domain`, `Domain Path`
- `Network` (network-only activation)
- `Update URI` (prevents the WordPress.org directory from overwriting a same-named plugin)
- `Requires Plugins` (comma-separated WordPress.org slugs of dependencies)

Version numbers are compared with `version_compare()`, so `1.02` is greater than `1.1`. Use a monotonically increasing scheme.

## Loading order

WordPress loads must-use plugins, then network-activated plugins, then active plugins, then pluggable functions, then the theme's `functions.php`. Your main file runs during plugin loading, before `init`. Work done at include time cannot rely on other plugins or on post types being registered.

Practical timing:

| Need | Hook |
|---|---|
| Check a dependency or run an upgrade check | `plugins_loaded` |
| Register post types, taxonomies, shortcodes, blocks | `init` |
| Register settings, sections and fields | `admin_init` |
| Register REST routes | `rest_api_init` |
| Enqueue admin or front-end assets | `admin_enqueue_scripts`, `wp_enqueue_scripts` |
| React after the environment is fully set up | `wp_loaded` |

Use a priority argument when you must run before or after another callback, and accepted-args when the hook passes more than one parameter.

## Prefixing and namespacing

Everything global is a collision risk: functions, classes, interfaces, traits, constants, global variables, option and transient names, meta keys, post types and taxonomies. Use a unique 4–5+ letter prefix or a PHP namespace. Avoid `wp_`, `__`, `_` and common words. Inside a namespace, still prefix stored keys because those live in a shared database.

## Hooks: actions and filters

- An **action** is a point where you do something; callbacks return nothing.
- A **filter** passes a value through callbacks; each must accept, modify and return the value.
- Register with `add_action( $hook, $callback, $priority = 10, $accepted_args = 1 )` or `add_filter(...)`.
- Remove with `remove_action`/`remove_filter` using the same callback and priority that was added.
- Fire your own extension points with `do_action()` and `apply_filters()` so other code can extend you.
- Document custom hooks (`@param`, `@since`) like core does.

Filters should be isolated and free of side effects. A callback that echoes inside a filter corrupts the value.

## Lifecycle phases

These are four different things and should not be mixed.

### Activation

`register_activation_hook( __FILE__, 'callback' )` runs once when the plugin is activated. Use it to:

- create default options with `add_option()` (which does nothing if the option already exists);
- create custom tables with `dbDelta()`;
- add capabilities to roles;
- flush rewrite rules after registering post types.

It runs in a sandboxed request (`wp_installing()`), so do not assume the full front-end environment. On network activation it runs once for the network, not once per site; handle per-site setup explicitly.

### Upgrade

Since WordPress 3.1 the activation hook is **not** called on update. Store a version option and compare it on `plugins_loaded`:

```php
function myplugin_maybe_upgrade() {
    if ( get_option( 'myplugin_version' ) !== MYPLUGIN_VERSION ) {
        myplugin_install_or_upgrade();
        update_option( 'myplugin_version', MYPLUGIN_VERSION );
    }
}
add_action( 'plugins_loaded', 'myplugin_maybe_upgrade' );
```

Make migrations idempotent, back up data, and test both a fresh install and an upgrade from the previous release with real rows.

### Deactivation

`register_deactivation_hook()` runs when the plugin is turned off but not deleted. Clear temporary data, unschedule cron events, and flush rewrite rules if you added them. Do **not** delete user data here; deactivation is reversible.

### Uninstall

Runs only when the plugin is deleted. Two methods:

- `register_uninstall_hook( __FILE__, 'callback' )` (the callback must be a static method or plain function);
- an `uninstall.php` file in the plugin root.

`uninstall.php` executes in isolation; guard it with:

```php
if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
    die;
}
```

Delete options, meta and tables only if that is the documented behavior. On multisite, decide whether to clean every site or the network, and consider that looping all sites can be expensive.

## Database tables and `dbDelta`

Load `wp-admin/includes/upgrade.php` before calling `dbDelta()`. It compares the desired `CREATE TABLE` statement with the current table and adds or alters columns.

`dbDelta` formatting rules from the handbook:

- one field per line;
- two spaces between `PRIMARY KEY` and the key definition;
- `KEY`, not `INDEX`, and at least one key;
- `KEY` followed by a single space, key name, space, then `(field)`;
- no apostrophes or backticks around field names;
- lowercase field types, uppercase SQL keywords;
- explicit lengths for length-bearing types.

Use `$wpdb->get_charset_collate()` for the table charset. Prefer post meta over a custom table unless query patterns justify one.

## Direct file access

Files that run code outside class or function definitions should start with:

```php
if ( ! defined( 'ABSPATH' ) ) {
    exit;
}
```

## Architecture patterns

The handbook describes three broad shapes: a single file of functions; a single file with a class, an instantiated object and optionally functions; or a main file plus one or more class files. Small plugins do not need heavy structure; large ones benefit from classes and a clear separation of admin, public and shared code. Conditional loading (`is_admin()`) reduces work but is not a security check.
