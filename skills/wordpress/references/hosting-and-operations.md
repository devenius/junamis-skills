# Hosting and operations

## Hosting shapes

| Shape | Who runs what | When it fits |
|---|---|---|
| Self-hosted (VPS, bare metal, container) | You own the OS, web server, PHP, database, TLS, updates, backups, monitoring | Full control, compliance needs, custom stack, or a team that wants to manage everything |
| Managed WordPress host | The host runs servers, PHP, database, caching and often core/plugin updates; you keep site-level access and content | Teams that want WordPress expertise in the infrastructure layer |
| Hosted service (for example WordPress.com) | The provider operates the platform; your control is limited to what the product exposes | Content-focused sites that accept the platform's constraints |

Decide which shape you are in before diagnosing an outage. "The plugin broke it", "PHP ran out of memory" and "the host network is down" have different owners. Ask explicitly: who is responsible for core updates, PHP upgrades, database maintenance, TLS, WAF, backups and restore testing?

## Baseline operational posture

- **Updates.** Keep core, plugins and themes current. Minor core releases carry security fixes. Remove abandoned extensions. Test on staging, keep a restorable backup, then update. Automatic updates exist but are not a substitute for a rollback plan.
- **Backups.** Back up both files and database, store them off the host, and *test a restore*. An untested backup is a hope, not a recovery plan.
- **File permissions.** Files owned by your user, directories writable only where WordPress needs to write (uploads, and optionally plugins/themes during updates). The hardening handbook suggests 755 for directories and 644 for files as a starting point.
- **`wp-config.php`.** Keep it out of the web root where possible, restrict its permissions, and never commit real credentials or salts.
- **`DISALLOW_FILE_EDIT`.** Disabling the built-in editor removes an easy post-compromise code-execution path. It does not stop file upload attacks.
- **Debug settings.** `WP_DEBUG` on staging with `WP_DEBUG_LOG`; off in production. Do not display errors to visitors.
- **Least privilege.** Administrators are few. Use roles that match the job. Database users need far fewer privileges than root.
- **HTTPS everywhere.** Admin and login over TLS. Fix canonical URL and proxy settings rather than patching the database by hand.

## Performance basics

- Identify the bottleneck before adding plugins: PHP time, database queries, slow external HTTP calls, or large assets.
- An object cache (persistent drop-in such as Redis or Memcached) helps repeated queries; a page cache or CDN helps anonymous traffic. Both add operational complexity.
- Measure with a staging copy and a profiler. Removing or fixing a heavy plugin usually beats adding a caching plugin on top.
- Autoloaded options, unbounded post meta and expensive secondary queries are common causes of slow admin and front-end requests.

## Cron

WP-Cron is triggered by page visits unless a real system cron or the host's scheduler calls `wp-cron.php` on a schedule. Low-traffic sites can miss scheduled events; high-traffic sites can run them too often. Disable the page-load trigger (`DISABLE_WP_CRON`) only when you have configured a system cron.

## Multisite

- Network activation versus per-site activation changes which plugins run where.
- `get_site_option()`/`update_site_option()` are network-wide; `get_option()` is per site.
- `current_user_can_for_site( $site_id, $cap )` checks capabilities on a specific site.
- Backups and upgrades must consider every site's tables, not just one.
- Plugin and theme assumptions often break on multisite; test there before deploying.

## Deployment

- Keep code out of `wp-content/uploads`, and content out of version control.
- Manage plugins and themes deliberately (Composer, a lockfile or an explicit manifest) rather than editing live files.
- Use a staging environment that mirrors the production database and PHP version.
- Deploy atomically where possible, then run the database upgrade if core changed, then smoke-test.
- Record a rollback: previous code artifact plus a database backup taken before the upgrade.

## What belongs in other skills

This reference is an overview. Detailed hardening and incident response belong to `wordpress-security`; WP-CLI workflows, auto-updates, staging and performance tuning belong to `wordpress-operations`; server, container and CI/CD mechanics belong to `devops*`.
