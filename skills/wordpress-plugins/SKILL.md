---
name: wordpress-plugins
description: "Use when writing or reviewing a WordPress plugin: structuring the main file and header, registering actions and filters, running activation, deactivation, uninstall and upgrade routines safely, adding settings with the Settings API, registering custom post types and taxonomies, defining capabilities, or exposing REST endpoints with permission callbacks. Covers the plugin lifecycle so code loads at the right time, upgrades without losing data, and does not create a security hole."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: wordpress
  category: full-stack
  kind: capability
---

# WordPress plugins

## Purpose and activation

A WordPress plugin is PHP loaded into the WordPress process: it can hook into core, add admin screens, store data, register content types and expose REST routes. The hard part is rarely the feature; it is loading at the right time, upgrading without corrupting data, cleaning up exactly once, and checking the right capability.

The outcome is a plugin that:

- has a single main file with a valid header and a unique prefix or namespace;
- subscribes to documented hooks at the right priority instead of running work at include time;
- handles activation, upgrade, deactivation and uninstall as distinct phases;
- stores data deliberately and migrates it with a version gate;
- authorizes every privileged action and REST route;
- escapes output, sanitizes input and parameterizes SQL.

Activate when the task is plugin code: creating one, adding a hook, fixing a settings page, registering a post type or taxonomy, adding a capability or REST endpoint, or reviewing lifecycle and security. For theme templates and blocks use `wordpress-themes-blocks`; for hardening a whole site use `wordpress-security`.

## When not to use

- **Theme templates, `theme.json`, blocks or patterns:** use `wordpress-themes-blocks`.
- **Site hardening, vulnerability response or incident triage:** use `wordpress-security`.
- **WP-CLI, updates, staging, backups or performance:** use `wordpress-operations`.
- **WooCommerce-specific behavior:** use `wordpress-woocommerce`, plus `ecommerce*` for invariants.
- **PHP language or runtime mechanics (types, FPM, opcache):** use `php-language` or `php-runtime`.
- **Schema design, indexes or transactions:** use `mysql` and `database*`.
- **Generic REST API design:** use `api-design-rest`; this skill owns the WordPress integration.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | WordPress core version, PHP version, plugin `Requires at least`, `Requires PHP`, `Version`. |
| Header | Main plugin file, `Plugin Name`, text domain, license, `Requires Plugins` dependencies. |
| Structure | Single file or main file plus classes; namespaces and prefixes; autoloading; build assets. |
| Hooks | Every `add_action`/`add_filter`, its callback, priority and accepted args; custom hooks the plugin fires. |
| Storage | Options, transients, post meta, term/user meta, custom tables; the version option and migration state. |
| Content types | Registered post types, taxonomies, their prefixes, rewrite slugs and capabilities. |
| Access | Capabilities and roles the plugin checks or grants; admin screens; REST routes and `permission_callback`s. |
| Lifecycle | Activation, deactivation and uninstall behavior; whether data is kept or deleted. |
| Environment | Multisite, staging, object cache, PHP error log, active plugins that may conflict. |
| Checks | PHPCS (WordPress standard), PHPUnit or wp-env, static analysis, and the current result on an unmodified tree. |
| Acceptance | The observable outcome: settings persist, a REST request returns the right status, an upgrade keeps rows, an unauthorized user is denied. |

## Workflow

1. **State the outcome and the data it touches.** "Editors can save a settings value and the front end renders it escaped", "the 1.x → 2.x upgrade keeps existing rows". Name the capability and the stored data.
2. **Discover the environment and existing code.** Complete the table. Read the main file before adding hooks.
3. **Choose the extension point.** Use core hooks where they exist; fire your own `do_action`/`apply_filters` for extensibility. Hook at the latest correct time: `init` for content types, `admin_init` for settings, `rest_api_init` for routes, `plugins_loaded` for dependency checks and upgrade checks.
4. **Design the lifecycle.** Activation runs once: create defaults, add capabilities, flush rewrite rules once. Deactivation clears temporary state. Uninstall removes permanent data only if the plugin intends to. Upgrades are version-gated because the activation hook does not run on update.
5. **Store data deliberately.** Options for small settings, post/term/user meta for content-bound data, a custom table only when query needs justify it. Prefix option and meta keys.
6. **Register content types and taxonomies.** Prefix identifiers, respect the 20-character post-type limit, set capabilities and rewrite slugs, and flush rewrites only on activation.
7. **Authorize.** Nonces for CSRF on forms and AJAX, `current_user_can()` for the action, and a real `permission_callback` on every REST route. Nonces are not authorization.
8. **Secure the data path.** Sanitize input, validate shape and type, escape by output context, and use `$wpdb->prepare()` for SQL.
9. **Verify.** Activate, exercise the feature, simulate an upgrade from the previous version, test the uninstall on a copy, and test the negative permission case.
10. **Report.** Name the hooks used, the storage and migration, the capability model, the evidence, and what was not tested.

## Correctness, security and operations

- **Load order is behavior.** Code at include time runs before `init` and before other plugins are ready. Defer work to hooks and guard dependencies.
- **Prefix or namespace everything.** Global functions, classes, constants, options and transients collide with other plugins. Do not use `wp_`, `__` or a bare common word.
- **Activation is not upgrade.** Since WordPress 3.1 the activation hook is not called on plugin update. Compare a stored version option on `plugins_loaded` (or a similar hook) and run migrations there.
- **`dbDelta()` is picky.** One field per line, two spaces after `PRIMARY KEY`, `KEY` not `INDEX`, lowercase types, uppercase SQL keywords, explicit lengths. Test on a copy with real data.
- **Uninstall is destructive and irreversible.** Guard `uninstall.php` with `defined( 'WP_UNINSTALL_PLUGIN' )`; on multisite decide per site or network-wide. Never drop tables on deactivation.
- **Do not run expensive work on every request.** Flushing rewrite rules, schema checks and remote calls belong behind a version gate or a one-time event.
- **Capabilities are the authorization unit.** Check the capability that matches the action (`manage_options`, `edit_posts`, a custom capability), not merely "is logged in". `is_admin()` is not an authorization check.
- **Escape late, by context.** `esc_html`, `esc_attr`, `esc_url`, `esc_js`, `esc_textarea`, `wp_kses_post`. Sanitize on input, escape on output.
- **Nonces mitigate CSRF, not replay or authorization.** Verify with `check_admin_referer`, `check_ajax_referer` or `wp_verify_nonce`, then still check the capability.
- **Every REST route needs `permission_callback`.** Since WordPress 5.5 a missing callback triggers a doing-it-wrong notice. Use `__return_true` only for genuinely public data.
- **Guard direct file access** in files that execute outside class/function definitions: `if ( ! defined( 'ABSPATH' ) ) { exit; }`.
- **Multisite changes scope.** Network activation, per-site tables and `current_user_can_for_site()` behave differently. Test there if the plugin claims support.
- **Treat updates as releases.** Version headers compare with `version_compare()`; keep a changelog, a rollback artifact and a tested upgrade path.

## Failure modes and recovery

| Symptom | Likely cause | Recovery |
|---|---|---|
| Fatal error after activation | Syntax error, missing dependency, or a function name collision | `php -l`, read the error log, guard with `function_exists`/`class_exists`, rename |
| Hook callback never runs | Wrong hook, too-early registration, wrong priority or args | Confirm the hook fires and the priority; register before the hook executes |
| Settings do not save | Wrong option group, missing capability, absent sanitize callback, or nonce failure | Check `register_setting` group matches `settings_fields`, and the capability |
| Custom post type 404s | Rewrite rules not flushed | Flush once on activation; visit Permalinks settings |
| Upgrade loses or corrupts data | No version gate, or `dbDelta` SQL malformed | Restore backup; add a version option and a tested migration |
| Uninstall deletes too much | Destructive cleanup in deactivation or an unguarded `uninstall.php` | Move permanent deletion to uninstall; guard with `WP_UNINSTALL_PLUGIN` |
| REST route returns 401/403 | Missing nonce, cookie auth, or a strict `permission_callback` | Authenticate the request and check the capability; relax only for public data |
| Any visitor can perform an action | Missing capability check | Add `current_user_can()`; re-test as a low-privilege user |
| SQL error or injection | Interpolated input | Use `$wpdb->prepare()` with placeholders |
| Two plugins conflict | Shared global names or the same hook | Namespace/prefix, re-prioritize, or coordinate with the other plugin |

When the environment, a dependency or a credential is missing, report the blocker with the exact command attempted. Never claim a test, upgrade or uninstall ran when it did not.

## Verification and completion criteria

Use the project's own tooling; distinguish **passed**, **failed** and **not run**.

```bash
php -l path/to/main-plugin-file.php
wp plugin list
wp plugin activate my-plugin
wp plugin deactivate my-plugin
wp eval 'var_dump( get_option( "my_plugin_settings" ) );'
# project checks, for example:
# vendor/bin/phpcs --standard=WordPress .
# vendor/bin/phpunit
```

Test scenarios:

1. Fresh activation creates defaults and the expected capabilities, and does not fatal.
2. Upgrade from the previous version keeps existing rows and settings and runs once.
3. Deactivation leaves data intact; uninstall on a copy removes exactly what was intended.
4. The settings form saves a valid value and rejects an invalid one through the sanitize callback.
5. An unauthorized user cannot perform the action or call the REST route; the authorized one can.
6. A REST request with an invalid or missing nonce is rejected, and a public route works without one.
7. Output containing HTML or quotes is escaped correctly in text, attribute and URL contexts.

Complete when the plugin loads without notices, the lifecycle phases are distinct and tested, data survives an upgrade, authorization is proven with a negative test, and every unverified item is listed. Do not claim a WordPress.org review, a security audit or a live deployment.

## Related first-party skills

- `wordpress` — parent family entry for version, hosting and cross-domain discovery.
- `wordpress-themes-blocks` — when plugin output is rendered by a theme or the plugin registers blocks/patterns.
- `wordpress-security` — site hardening, vulnerability response and incident triage.
- `wordpress-operations` — deployment, updates, staging and WP-CLI.
- `wordpress-woocommerce` and `ecommerce*` — when the plugin extends WooCommerce.
- `php`, `php-language`, `php-runtime`, `php-composer` — the PHP layer.
- `mysql`, `database*` — schema, indexes and transactions for custom tables.
- `security-web-security`, `security-secrets`, `authentication-authorization` — threat modeling, secret handling and authorization design.
- `api-design-rest` and `frontend*` — generic API and UI concerns.
- `testing`, `testing-unit`, `testing-integration` — test strategy.

Load only what the task needs; family links are advisory, not transitive.

## External recommendations

None. `catalog/external-skills.yaml` contains no verified WordPress recommendation at the check date, so no external skill is required, bundled or silently applied. The official Plugin Handbook and the WordPress function reference are the authorities.

## Sources

Checked 2026-12-09. Full register in [sources](references/sources.md).

- WordPress Developer Resources, *Plugin Basics* (last modified 2026-03-11): https://developer.wordpress.org/plugins/plugin-basics/
- WordPress Developer Resources, *Hooks* (last modified 2024-01-29): https://developer.wordpress.org/plugins/hooks/
- WordPress Developer Resources, *Activation / Deactivation Hooks* (last modified 2024-02-20): https://developer.wordpress.org/plugins/plugin-basics/activation-deactivation-hooks/
- WordPress Developer Resources, *Uninstall Methods* (last modified 2024-02-20): https://developer.wordpress.org/plugins/plugin-basics/uninstall-methods/
- WordPress Developer Resources, *Using the Settings API* (last modified 2024-02-05): https://developer.wordpress.org/plugins/settings/using-settings-api/
- WordPress Developer Resources, *Adding Custom Endpoints* (last modified 2026-10-14): https://developer.wordpress.org/rest-api/extending-the-rest-api/adding-custom-endpoints/
- WordPress Developer Resources, *Creating Tables with Plugins* (published 2024-09-12): https://developer.wordpress.org/plugins/creating-tables-with-plugins/

## Reference map

| File | Load when |
|---|---|
| [Plugin architecture](references/plugin-architecture.md) | Structuring the main file, choosing hooks and priorities, and designing the activation/upgrade/uninstall lifecycle |
| [Data and settings](references/data-and-settings.md) | Choosing storage, using the Settings API, registering post types/taxonomies, and modeling capabilities |
| [REST and security](references/rest-and-security.md) | Registering REST routes, writing permission callbacks, and applying nonce, capability, sanitization and escaping rules |
| [Sources](references/sources.md) | Checking which official page supports a claim or recording version evidence |
