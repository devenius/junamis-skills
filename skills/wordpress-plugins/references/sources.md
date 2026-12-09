# WordPress plugins sources

## When to load this reference

Load this when you need to check which official page supports a plugin claim, record version evidence, or date a version-dependent statement.

## Version anchors

Checked 2026-12-09.

| Item | Value | Source |
|---|---|---|
| Current WordPress release | 7.2 "Vince", released 2026-12-08 | WordPress.org Version 7.2 documentation |
| Recommended PHP | 8.3 or greater | WordPress.org Requirements |
| Recommended database | MariaDB 10.11+ or MySQL 8.4+ | WordPress.org Requirements |
| Core license | GPLv2 or later | WordPress.org License |

Plugin APIs evolve with core. Confirm the installed WordPress version before relying on a hook, function signature or default.

## Claim-to-source map

| Claim | Primary source |
|---|---|
| A plugin is a PHP file with a header; only one file in a plugin should have the header | Plugin Basics |
| Header fields include `Requires at least`, `Requires PHP`, `Requires Plugins`, `Update URI`, `Text Domain` | Header Requirements |
| Version numbers are compared with `version_compare()` | Header Requirements |
| Actions do something; filters modify and return a value | Hooks |
| `register_activation_hook` / `register_deactivation_hook` run on activation/deactivation | Activation / Deactivation Hooks |
| Deactivation is not uninstall; uninstall deletes permanent data | Activation / Deactivation Hooks; Uninstall Methods |
| `uninstall.php` must check `WP_UNINSTALL_PLUGIN` | Uninstall Methods |
| Since 3.1 the activation hook is not called on plugin update; check the version on another hook | Creating Tables with Plugins |
| `dbDelta()` has strict formatting rules | Creating Tables with Plugins |
| Settings are registered on `admin_init` with `register_setting`, sections and fields | Using Settings API |
| `settings_fields()` must match the registered option group | Using Settings API |
| The options form posts to `wp-admin/options.php` and requires `manage_options` | Settings API |
| Register post types on `init`; prefix names; keep the identifier ≤ 20 characters | Registering Custom Post Types |
| Register taxonomies on `init` with `register_taxonomy` | Working with Custom Taxonomies |
| Roles grant capabilities; `add_role` is a no-op after the first call | Roles and Capabilities |
| Check capabilities before privileged actions; `is_admin()` is not authorization | Checking User Capabilities; Best Practices |
| Nonces mitigate CSRF but are not authentication or authorization | Nonces |
| Escape late and by context (`esc_html`, `esc_attr`, `esc_url`, `esc_js`, `wp_kses`) | Escaping Data |
| REST routes register on `rest_api_init` with a namespace and a required `permission_callback` | Adding Custom Endpoints |
| REST callbacks return data, `WP_REST_Response` or `WP_Error`, not `die()`/`wp_send_json()` | Adding Custom Endpoints |
| Prefix global symbols and avoid `wp_`, `__` and common words | Best Practices |
| Use `plugins_url()`, `plugin_dir_path()` and friends instead of hard-coded paths | Determining Plugin and Content Directories |

## Verification dates

All pages listed below were opened and checked on 2026-12-09. The Plugin Handbook pages carry their own "last modified" dates in the source list; the API can change with core releases.

## What not to cite

- A hook or function name remembered from training rather than checked in the function reference.
- A default value (priority, capability, option) asserted without a source.
- A plugin directory listing as proof of security or quality.
- A tutorial's code as official behavior.
- A test or upgrade as passed when it was not run.

## Sources

- WordPress Developer Resources, *Plugin Basics* (last modified 2026-03-11). https://developer.wordpress.org/plugins/plugin-basics/
- WordPress Developer Resources, *Header Requirements* (last modified 2026-03-11). https://developer.wordpress.org/plugins/plugin-basics/header-requirements/
- WordPress Developer Resources, *Hooks* (last modified 2024-01-29). https://developer.wordpress.org/plugins/hooks/
- WordPress Developer Resources, *Activation / Deactivation Hooks* (last modified 2024-02-20). https://developer.wordpress.org/plugins/plugin-basics/activation-deactivation-hooks/
- WordPress Developer Resources, *Uninstall Methods* (last modified 2024-02-20). https://developer.wordpress.org/plugins/plugin-basics/uninstall-methods/
- WordPress Developer Resources, *Best Practices* (last modified 2026-11-20). https://developer.wordpress.org/plugins/plugin-basics/best-practices/
- WordPress Developer Resources, *Determining Plugin and Content Directories* (last modified 2024-02-20). https://developer.wordpress.org/plugins/plugin-basics/determining-plugin-and-content-directories/
- WordPress Developer Resources, *Settings API* (last modified 2020-08-29). https://developer.wordpress.org/plugins/settings/settings-api/
- WordPress Developer Resources, *Using the Settings API* (last modified 2024-02-05). https://developer.wordpress.org/plugins/settings/using-settings-api/
- WordPress Developer Resources, *Registering Custom Post Types* (last modified 2022-11-17). https://developer.wordpress.org/plugins/post-types/registering-custom-post-types/
- WordPress Developer Resources, *Working with Custom Taxonomies* (last modified 2022-11-17). https://developer.wordpress.org/plugins/taxonomies/working-with-custom-taxonomies/
- WordPress Developer Resources, *Roles and Capabilities* (last modified 2026-11-20). https://developer.wordpress.org/plugins/users/roles-and-capabilities/
- WordPress Developer Resources, *Checking User Capabilities* (last modified 2022-11-17). https://developer.wordpress.org/plugins/security/checking-user-capabilities/
- WordPress Developer Resources, *Nonces* (last modified 2026-07-23). https://developer.wordpress.org/apis/security/nonces/
- WordPress Developer Resources, *Escaping Data* (last modified 2025-05-22). https://developer.wordpress.org/apis/security/escaping/
- WordPress Developer Resources, *Adding Custom Endpoints* (last modified 2026-10-14). https://developer.wordpress.org/rest-api/extending-the-rest-api/adding-custom-endpoints/
- WordPress Developer Resources, *Creating Tables with Plugins* (published 2024-09-12). https://developer.wordpress.org/plugins/creating-tables-with-plugins/
- WordPress.org, *Requirements* (last modified 2026-05-07). https://wordpress.org/about/requirements/
- WordPress.org, *Version 7.2* (published 2026-12-08). https://wordpress.org/documentation/wordpress-version/version-7-2/
- WordPress.org, *License* (last modified 2023-07-11). https://wordpress.org/about/license/
- WP-CLI, *wp plugin list* (docs regenerated 2026-12-09). https://developer.wordpress.org/cli/commands/plugin/list/
- WP-CLI, *wp core version* (docs regenerated 2026-12-09). https://developer.wordpress.org/cli/commands/core/version/
