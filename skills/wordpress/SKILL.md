---
name: wordpress
description: "Use when a WordPress task is broad or mixed, or when it is unclear whether a symptom belongs to WordPress core, a plugin, a theme, PHP, MySQL, the web server or the hosting model: for example a site that white-screens after an update, a page that renders the wrong template, or a decision about self-hosted versus managed hosting. Family entry point that discovers the installation, applies cross-cutting WordPress rules, and selects the narrowest wordpress-* child or the right cross-domain skill."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: wordpress
  category: full-stack
  kind: domain
---

# WordPress

## Purpose and activation

WordPress is a self-hostable PHP content management system: a small core, a MySQL/MariaDB database, and an extension surface made of plugins, themes and blocks. Most real problems cross those layers, so this family records the installation facts first and then routes to the skill that owns the concern.

Activate when:

- the task names WordPress but not a specific concern ("review this site", "why is it slow");
- several concerns interact (a fatal error only after a plugin update, a page using the wrong template, mixed content behind a proxy);
- a new WordPress project, hosting model or deployment target must be assessed;
- the same symptom could be core, a plugin, a theme, PHP, the database or hosting;
- a review must separate a WordPress responsibility from an infrastructure responsibility.

Deactivate once the task resolves to one concern; load that child directly.

## When not to use

- **Plugin code, hooks, settings, custom post types, capabilities or REST endpoints:** use `wordpress-plugins`.
- **Classic or block themes, template files, `theme.json`, blocks or patterns:** use `wordpress-themes-blocks`.
- **Hardening, vulnerability response or incident triage:** use `wordpress-security`.
- **WP-CLI, updates, staging, backups, cache, cron, multisite operations or performance:** use `wordpress-operations`.
- **WooCommerce behavior (HPOS, Store API, checkout, orders, gateways):** use `wordpress-woocommerce`; generic commerce invariants stay in `ecommerce*`.
- **PHP language, runtime, FPM or Composer:** use `php`, `php-language`, `php-runtime` or `php-composer`.
- **Schema, indexes, query plans or transactions:** use `mysql` and `database*`.
- **Theme or storefront presentation, CSS or accessibility:** use `frontend-*`, `html-css` and the accessibility skills.
- **Web-server, TLS, container, CI/CD or release mechanics:** use `reverse-proxy*` and `devops*`.
- **Secret handling, authorization design or threat modeling:** use `security-secrets`, `authentication-authorization` or `security-threat-modeling`.
- **Content modeling, editorial workflow, localization or migration as such:** use the matching `content-management*` skill.

## Project discovery

Record evidence before recommending anything. An unknown stays an unknown.

| Area | Evidence to collect |
|---|---|
| Core version | `wp core version` (and `wp core version --extra` for the database revision), or `$wp_version` in `wp-includes/version.php`. |
| Hosting model | Self-hosted server, managed WordPress host, or a hosted service such as WordPress.com. Who owns core/PHP/database updates, backups, TLS, WAF and the filesystem? |
| Stack | `php -v`, `php --ini`, `php -m`, `mysql --version` or `mariadb --version`, web server, object-cache drop-in (`wp-content/object-cache.php`), page cache or CDN. |
| Filesystem | `ABSPATH`, `WP_CONTENT_DIR`, custom content directory, `wp-config.php` location, file ownership and permissions. |
| Site shape | Single site or multisite (`wp site list`); active plugins and themes (`wp plugin list`, `wp theme list`); parent or child theme. |
| Configuration | `WP_DEBUG` and log settings, `DISALLOW_FILE_EDIT`, salts, table prefix, `WP_HOME`/`WP_SITEURL`. Never print salts or database credentials. |
| Theme model | Classic theme or block theme; `theme.json`; which template file actually renders the request. |
| Access | Admin roles, SSH or application passwords, WP-CLI availability, and whether staging exists. |
| Acceptance | The observable check: a page returns 200, a 404 is correct, the expected template loads, a plugin activates cleanly, a test passes. |

Version note (checked 2026-12-09): WordPress 7.2 "Vince" was released 2026-12-08. The requirements page recommends PHP 8.3+, MariaDB 10.11+ or MySQL 8.4+, and HTTPS; legacy PHP 7.4+/MySQL 5.5.5+ still runs but is end-of-life. Re-check before quoting a version.

## Workflow

1. **Restate the outcome.** One or two sentences about what must be true and how it will be observed: "the product archive renders with the theme's archive template", "the site returns 200 after the update".
2. **Discover.** Complete the table above. Capture a baseline (page status, error log, active plugins) before changing anything.
3. **Classify the concern.** Is it core behavior, a plugin, a theme/block, security, operations, commerce, or a cross-domain layer (PHP, MySQL, frontend, devops)?
4. **Select the narrowest owner.** Load one child or one cross-domain skill unless the evidence genuinely spans two. Do not load every `wordpress-*` child because the site is WordPress.
5. **Bound the change.** Never edit core. Prefer a child theme, a small custom plugin or an mu-plugin for site-wide behavior. Keep content, code and configuration changes separate.
6. **Verify at the real edge.** Reproduce the original request on staging or a copy, run the project checks, and confirm the template, status code or admin action actually changed.
7. **Report.** State core/PHP/database versions, hosting model, multisite status, the concern class, the selected skill, evidence produced, and remaining risk.

### Child selection

| Child | Select when | Typical deliverable |
|---|---|---|
| `wordpress-plugins` | Writing or reviewing plugin code: hooks, activation/upgrade, Settings API, custom post types/taxonomies, capabilities, REST endpoints. | Plugin structure and a safe lifecycle. |
| `wordpress-themes-blocks` | Classic or block theme work, `theme.json`, template hierarchy implementation, Gutenberg blocks, patterns, template parts. | Theme/block change that follows the hierarchy. |
| `wordpress-security` | Hardening, capability/nonce/sanitization review, file permissions, vulnerable plugin response, incident triage. | Threat-informed fixes and containment. |
| `wordpress-operations` | WP-CLI, updates and auto-updates, staging/production, backup and restore, object cache, cron, multisite operations, performance basics. | Repeatable operational procedure with rollback. |
| `wordpress-woocommerce` | WooCommerce-specific behavior: HPOS, hooks, Store API, blocks vs classic checkout, product types, order statuses, gateways. | WooCommerce change with commerce invariants delegated. |

This family entry owns the platform model, request lifecycle, template-hierarchy overview, hosting model and cross-domain selection; it does not own the detailed mechanics of each child.

### Cross-domain selection

| Concern | Load |
|---|---|
| PHP syntax, types, FPM/opcache, Composer | `php`, `php-language`, `php-runtime`, `php-composer` |
| SQL, schema, indexes, transactions | `mysql`, `database*` |
| Theme/storefront UI, CSS, accessibility | `frontend*`, `html-css`, accessibility skills |
| Threat model, authorization, secrets, supply chain | `security*`, `authentication-authorization`, `security-secrets` |
| Deployment, environments, infrastructure, CI/CD, release | `devops*` |
| Content modeling, workflow, localization, migration | `content-management*` |
| Commerce invariants | `ecommerce*` |
| Test strategy | `testing*` |
| Logging, metrics, incidents, rollback | `observability`, `reliability*` |

## Correctness, security and operations

- **Hosting is a responsibility split, not a detail.** The wordpress.org software is self-hosted: you (or your host) run the web server, PHP, database, updates and backups. A managed WordPress host runs much of that for you; WordPress.com is a fully hosted service. Establish who owns each layer before diagnosing an outage.
- **`wp-content` is a code-execution boundary.** Every installed plugin and theme runs with full PHP privileges. Audit, pin and remove unused extensions; do not treat "it came from the directory" as a security review.
- **Escape late, validate early.** Sanitize and validate input on the way in, and escape by context on output (`esc_html`, `esc_attr`, `esc_url`, `esc_js`, `wp_kses`). Parameterize SQL with `$wpdb->prepare()`.
- **Nonces are CSRF protection, not authorization.** Check `current_user_can()` for every privileged action; nonces can be compromised and are not access control.
- **Never edit core or a vendor plugin.** Put changes in a child theme or your own plugin so updates do not erase them.
- **Treat configuration as code.** Keep `wp-config.php` out of the web root where possible, protect salts, set deliberate file permissions, and consider `DISALLOW_FILE_EDIT`.
- **Update on a schedule, not in panic.** Keep core, plugins and themes current, delete abandoned ones, test on staging and take a restorable backup first.
- **Debug on staging.** `WP_DEBUG` and `WP_DEBUG_LOG` are development tools; do not leave verbose errors on in production.
- **Multisite changes the model.** Network activation, per-site versus network options, and `current_user_can_for_site()` all behave differently from a single site.

Version-dependent advice: template hierarchy details, block-theme behavior, PHP/MySQL minimums and plugin APIs change across releases. Confirm the installed version before asserting behavior.

## Failure modes and recovery

| Symptom | Likely cause | Recovery |
|---|---|---|
| White screen or fatal error | Plugin/theme conflict or PHP error | Read the PHP error log; deactivate plugins in order; switch to a default theme on staging |
| 500 after an update | PHP incompatibility or a broken plugin | Restore the tested backup, roll back, read the server log |
| Custom post type URLs 404 | Rewrite rules not flushed after registration | Flush permalinks once (on activation), never on every request |
| Changes vanish after an update | Core, plugin or theme edited directly | Move the change into a child theme or custom plugin |
| Wrong template renders | Hierarchy mismatch, child/parent override, or a filter | Trace with `template_include` / `{$type}_template`; confirm the query type |
| Mixed content or redirect loops | `WP_HOME`/`WP_SITEURL`, HTTPS behind a proxy | Fix the canonical URLs and proxy headers rather than patching the database |
| Media uploads fail | Filesystem permissions, PHP upload limits, disk space | Check ownership, `upload_max_filesize`, `post_max_size` and disk |
| Admin or front end is slow | Heavy plugins, no object cache, external HTTP calls | Profile with plugins disabled; add cache deliberately |
| Database connection error | Credentials, host, socket or a downed database server | Check `wp-config.php` constants and the database service; do not paste credentials into chat |
| Site compromised | Outdated extension, stolen admin credentials | Contain, rotate secrets, restore a known-good backup, then investigate |

When the version, credential or environment is unavailable, stop and report the blocker with the exact command attempted. Never claim a request, update or test passed when it was not run.

## Verification and completion criteria

Use the project's own environment; distinguish **passed**, **failed** and **not run**.

```bash
wp core version
wp core version --extra
wp plugin list
wp theme list
wp site list                 # multisite only
php -v
mysql --version              # or mariadb --version
# then request the affected page and record the status code and template used
```

Complete when:

- core, PHP, database, web server and hosting model are recorded;
- single-site or multisite is known, with active plugins and theme model listed;
- the concern is classified and the selected child or cross-domain owner is justified;
- the change lives outside core, and a backup or rollback path exists for risky work;
- the original symptom is reproduced and re-checked, with status code or template evidence;
- version-gated claims cite the version that supports them;
- unverified items and the next check are listed, and no unrun check is reported as passed.

## Related first-party skills

Children are independently selectable; never require all of them.

- `wordpress-plugins` — plugin architecture, hooks, lifecycle, settings, content types, capabilities and REST.
- `wordpress-themes-blocks` — classic and block themes, template hierarchy implementation, `theme.json`, blocks and patterns.
- `wordpress-security` — hardening, vulnerability response and incident triage.
- `wordpress-operations` — WP-CLI, updates, staging, backups, cache, cron, multisite and performance.
- `wordpress-woocommerce` — WooCommerce-specific behavior; pair with `ecommerce*` for invariants.
- `php*`, `mysql*`, `frontend*`, `security*`, `devops*` — the cross-domain owners for the layers WordPress runs on.
- `content-management*` and `ecommerce*` — technology-agnostic content and commerce guidance.

Load only what the task needs; family links are advisory, not transitive.

## External recommendations

None. `catalog/external-skills.yaml` contains no verified WordPress recommendation at the check date, so no external skill is required, bundled or silently applied. Official WordPress documentation and this skill plus its siblings are the fallback.

## Sources

Checked 2026-12-09. Full register in [sources](references/sources.md).

- WordPress.org, *Version 7.2* (published 2026-12-08): https://wordpress.org/documentation/wordpress-version/version-7-2/
- WordPress.org, *Requirements* (last modified 2026-05-07): https://wordpress.org/about/requirements/
- WordPress.org, *License* (GPLv2 or later): https://wordpress.org/about/license/
- Learn WordPress, *The WordPress request lifecycle* (last modified 2024-01-23): https://learn.wordpress.org/tutorial/the-wordpress-request-lifecycle
- WordPress Developer Resources, *Template Hierarchy*: https://developer.wordpress.org/themes/basics/template-hierarchy/
- WordPress.org, *Hosting* (last modified 2026-06-15): https://wordpress.org/hosting/

## Reference map

| File | Load when |
|---|---|
| [Platform model](references/platform-model.md) | Establishing what WordPress is, its filesystem and database shape, versions, licensing, and self-hosted versus managed hosting |
| [Request lifecycle](references/request-lifecycle.md) | Tracing how a request is served or why a particular template or hook runs |
| [Hosting and operations](references/hosting-and-operations.md) | Deciding deployment shape, update/backup posture, cache, cron or multisite basics |
| [Selection](references/selection.md) | Choosing between the `wordpress-*` children and the cross-domain skills for a mixed task |
| [Sources](references/sources.md) | Checking which official page supports a claim or recording version evidence |
