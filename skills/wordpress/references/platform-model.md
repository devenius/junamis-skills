# Platform model

## What WordPress is

WordPress is an open-source (GPLv2 or later) PHP content management system backed by MySQL or MariaDB. It is *self-hostable*: the wordpress.org distribution is software you run on a server you control, or that a managed host runs for you. This is different from a fully hosted service such as WordPress.com, where the platform is operated for you, and from a hosted SaaS platform such as Shopify. Establish which model applies before discussing upgrades, filesystem access or responsibility for an outage.

WordPress runs on ordinary LAMP/LEMP-style infrastructure: a web server (Apache, Nginx or another), PHP, and a MySQL-compatible database. The `wordpress` family covers the platform; the PHP, database, frontend, security and devops layers belong to their own families.

## Recommended requirements

As checked 2026-12-09 against the official requirements page:

| Component | Recommended | Notes |
|---|---|---|
| PHP | 8.3 or greater | Legacy environments still run PHP 7.4+, but those versions are end-of-life and may expose the site to known vulnerabilities. |
| Database | MariaDB 10.11+ or MySQL 8.4+ | Legacy MySQL 5.5.5+ still works but is unsupported and insecure. |
| Transport | HTTPS | Strongly recommended for admin and login. |
| Web server | Apache or Nginx | Any server that supports PHP and MySQL works. |

These are *recommendations*, not a promise about a specific installation. Always read the real versions from the server: `php -v`, `mysql --version`, `wp core version`.

## Filesystem shape

A typical installation has:

- the web root (`ABSPATH`) containing `index.php`, `wp-config.php`, `wp-load.php`, `wp-settings.php`, `wp-blog-header.php`;
- `wp-admin/` and `wp-includes/` — core code, never edited;
- `wp-content/` — the extension and data area: `plugins/`, `themes/`, `uploads/`, `mu-plugins/`, and optional `object-cache.php` and advanced-cache drop-ins.

`wp-content` can be renamed or relocated. Do not hard-code it; use `WP_CONTENT_DIR`, `content_url()`, `plugins_url()`, `plugin_dir_path()` and `wp_upload_dir()`.

`wp-config.php` holds database credentials, salts and debug constants. It can live one level above the web root, which reduces exposure. It is never committed to source control with real secrets, printed in logs or pasted into a chat.

## Database shape

WordPress stores almost everything in a small set of tables prefixed by `$table_prefix` (default `wp_`, but never assume it):

- `wp_posts` and `wp_postmeta` — posts, pages, custom post types, revisions, attachments;
- `wp_terms`, `wp_term_taxonomy`, `wp_term_relationships` — categories, tags and custom taxonomies;
- `wp_options` — settings, active plugins and theme, rewrite rules, transients, cron events;
- `wp_users` and `wp_usermeta` — users, roles and capabilities;
- `wp_comments` and `wp_commentmeta` — comments.

Plugins may add their own tables. The schema version lives in the `db_version` option. For WordPress 7.2 the documented database version is `61833`; treat that as a fact to verify, not a constant to hard-code.

## Core concepts

- **Hooks.** Actions and filters are the extension mechanism. Core, plugins and themes all fire and subscribe to them.
- **The Loop and the main query.** `WP_Query` resolves the request into posts; templates iterate the main query. Secondary queries must be reset (`wp_reset_postdata()`).
- **Template hierarchy.** A request maps to a query type, then to an ordered list of candidate template files; the first match wins, with `index.php`/`index.html` as the final fallback.
- **Roles and capabilities.** Users have roles; roles grant capabilities; code checks capabilities with `current_user_can()`.
- **Nonces.** Per-user, time-limited tokens that mitigate CSRF. They are not authorization.
- **Multisite.** One codebase serving a network of sites with shared core tables and per-site tables. Behavior differs from a single site.

## Versioning and support

WordPress uses a major.minor.point scheme. Minor branches receive security and maintenance releases; older branches stop receiving updates. The `db_version` option and `$wp_version` are the local truth, and `wp core version --extra` reports both version and database revision. Because releases move quickly, re-check the current version rather than trusting memory.

## License and ecosystem

Core is GPLv2 or later. Themes and plugins are expected to be GPL-compatible, though not every third-party extension is. The official directory and the commercial marketplaces are large and uneven in quality: every extension is code with full privileges, so review and pin what you install.
