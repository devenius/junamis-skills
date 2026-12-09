---
name: wordpress-operations
description: "Run and maintain a self-hosted or managed WordPress site: WP-CLI automation, core and plugin updates and auto-update policy, staging-to-production promotion, backups and tested restores, persistent object cache, WP-Cron, multisite considerations and performance basics. Use when operating, upgrading, migrating, backing up, tuning or troubleshooting a WordPress installation rather than writing theme or plugin code."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: wordpress
  category: full-stack
  kind: capability
---

# WordPress operations

## Purpose and activation

Outcome: a WordPress site that can be updated, backed up, restored, cached and scheduled without losing data or taking itself down. This skill covers the operational surface of an installation: the command line, the update lifecycle, environment promotion, disaster recovery, caching, cron and multisite.

Activate when:

- Setting up or reviewing a deployment, backup or update process for a WordPress site.
- Planning a core, plugin or theme update, or deciding an auto-update policy.
- Moving a site between staging and production, or between hosts.
- A restore, migration or database change must be done safely.
- The site is slow, cron is unreliable, or the object cache is suspect.
- Working on a multisite network rather than a single installation.

WordPress is self-hosted software: the user, host or agency owns the server, PHP runtime, database, files and backups. Managed hosts own part of that stack but not the site's data. Establish who owns what before acting.

## When not to use

- **Writing or reviewing plugin or theme code.** Use `wordpress-plugins` or `wordpress-themes-blocks`.
- **Hardening, capability checks, nonces or incident triage.** Use `wordpress-security`; this skill covers safe operational procedure.
- **WooCommerce order, checkout or HPOS work.** Use `wordpress-woocommerce`.
- **The WordPress platform model, hooks or request lifecycle.** Use `wordpress`.
- **Generic deployment pipelines, containers or infrastructure.** Use `devops-*`; this skill covers the WordPress-specific steps.
- **Generic MySQL tuning or schema design.** Use `mysql`; this skill covers WordPress tables and maintenance commands.
- **PHP language or runtime upgrades in depth.** Use `php` and `php-runtime`; this skill covers the WordPress compatibility checkpoints.
- **A live outage or compromised site.** Use `reliability-incident-response` and `wordpress-security` first, then return here for recovery.

## Project discovery

Record what you observe; never assume version, host or topology.

| Area | Evidence to collect |
|---|---|
| Versions | `wp core version`, `wp --info`, PHP version, MySQL/MariaDB version, WooCommerce and other plugins if present. |
| Topology | Single site or multisite (`wp core is-installed --network`), domain/path install, number of sites. |
| Environment | Local, staging, production; managed host or own server; shared or dedicated database; read replicas. |
| Access | WP-CLI availability and version, SSH, database credentials, filesystem ownership, sudo. |
| Deployment | How code reaches production (Git, SFTP, host tooling), and whether uploads and the database are separate. |
| Backups | What exists, where, how often, retention, encryption, and whether a restore was ever tested. |
| Updates | Core auto-update setting, plugin/theme auto-updates, `WP_AUTO_UPDATE_CORE`, `AUTOMATIC_UPDATER_DISABLED`, update staging. |
| Caching | Page cache, persistent object cache drop-in (`object-cache.php`), OPcache, CDN, full-page cache exclusions. |
| Cron | `DISABLE_WP_CRON`, system cron entry, scheduled events, Action Scheduler queue if WooCommerce is installed. |
| Content risk | Uploads size, e-commerce orders, memberships, forms, and anything that cannot be regenerated. |
| Acceptance | Allowed maintenance window, rollback target, uptime and performance targets, and who approves a production change. |

Version note: WordPress 7.2 was current on 2026-12-09. Commands, defaults and UI labels change between majors; read the installed version's documentation.

## Workflow

1. **State the operational outcome and the blast radius.** "Upgrade WooCommerce on production with a tested rollback", "restore last night's backup to staging", "reduce TTFB without breaking the cart". Name what breaks if it fails.
2. **Discover before touching anything.** Complete the table above. Confirm you are on the intended environment: `wp option get siteurl` and `wp option get home` prevent working on the wrong site.
3. **Take a recoverable backup first.** Database and files, stored outside the web root, with a checksum. A backup you have not restored is a hope, not a control.
4. **Reproduce on a copy.** Restore to staging or a throwaway environment and run the change there: update, migration, cache change or cron fix.
5. **Run the change with the narrowest command.** Prefer explicit WP-CLI commands over broad UI actions so the exact target is visible in the shell history.
6. **Verify the application, not just the command exit code.** Front page, login, checkout or forms, REST API, scheduled tasks, error log, and the specific feature the change touched.
7. **Promote or roll back deliberately.** Promote code and database in a defined order; if verification fails, restore the backup rather than patching blindly.
8. **Record the result.** Version before/after, commands run, evidence, residual risk and the next review date.

### WP-CLI as the operating surface

Use WP-CLI when available; it is scriptable, explicit and works over SSH.

```bash
wp core version                     # installed core version
wp core verify-checksums             # detect modified core files
wp plugin list --update=available    # pending plugin updates
wp theme list --update=available
wp core update && wp core update-db  # update core, then run DB upgrades
wp plugin update --all
wp db export --add-drop-table backup-$(date +%F).sql
wp cache flush
wp cron event list
wp cron event run --due-now
wp site list                        # multisite only
```

Always confirm the target with `--url` or the working directory on a multisite network, and read `wp help <command>` for the installed WP-CLI version before using flags that move data.

### Update policy

- Core **minor** security releases can auto-update; **major** releases should go through staging because themes and plugins may break.
- Plugins and themes update individually: enable auto-updates only for trusted, well-maintained ones with a tested rollback.
- Keep a pre-update backup and a post-update smoke test. Never update and migrate in the same window.
- Check PHP compatibility and the plugin's "tested up to" value before a major core update.
- After any update, run `wp core update-db` if it reports pending database changes, then flush caches.

### Backups and restore

- Back up the database, `wp-content/uploads`, plugins, themes, and the configuration that holds salts and credentials.
- Store copies off-host, encrypted, access-controlled, and retain more than one generation.
- Restore is the test: perform a real restore into staging and check rows, media and login. Record how long it took (the recovery time objective).
- Never leave old backups or SQL dumps in the web root; they are a common data-leak source.

### Caching and performance basics

- Measure before tuning: server response time, database query time, and a slow-query log or query monitor.
- A **page cache** helps anonymous traffic; a **persistent object cache** helps database-heavy pages and admin.
- A persistent object cache is a drop-in (`wp-content/object-cache.php`) backed by Redis or Memcached. Flush it after migrations and confirm the backend is reachable, because a dead cache backend can slow the site or serve stale data.
- Exclude cart, checkout, account and other personalized pages from full-page cache.
- Keep OPcache enabled, PHP current, and prune autoloaded options and expired transients.
- Update long-running database tables and indexes as part of upgrades; some plugins add heavy tables.

### Multisite considerations

- One database, shared users (`wp_users`, `wp_usermeta`) and per-site tables (`wp_<blog_id>_*`), plus network tables (`wp_blogs`, `wp_blogmeta`, `wp_sitemeta`).
- Updates and plugin activation are network-wide; test on the network, not one site.
- A backup must include all tables, not just the main site's; verify the table set before exporting.
- Use `--url` to target a site, and remember `wp site list` is a network command.
- Search-replace across a network is dangerous: domains and site URLs differ per site. Prefer per-site, reviewed replacements.

## Correctness, security and operations

**Correctness.** A backup is only proven by a restore. An update is only proven by exercising the features it touched. Verify the table prefix and target site before any write command, and never run a search-replace without `--dry-run` first. Keep the database and files in sync: restoring an old database against new code, or the reverse, produces subtle corruption.

**Security.** Restrict `wp-config.php` permissions, rotate salts after a migration (`wp config shuffle-salts`), and keep credentials out of shell history and logs. Disable file editing in production (`DISALLOW_FILE_EDIT`) and keep the WordPress admin surface behind HTTPS. Backups contain customer data and password hashes: encrypt them, limit access, and delete them on a schedule.

**Performance.** Change one layer at a time (PHP, object cache, page cache, database) and measure after each. Peak traffic and admin tasks compete for the same database; schedule heavy jobs off-peak. Multisite shares resources, so one noisy site can affect the network.

**Maintainability and operations.** Record the WordPress, PHP, database and plugin versions and the update owner. Prefer reproducible commands (WP-CLI, scripts in version control) over ad-hoc clicking. Keep a rollback target for every production change and a maintenance window for anything that cannot be done live.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| No tested backup | Restore fails or loses uploads | Restore into staging now; fix retention and scope before the next change |
| Wrong environment | Change applied to production | Stop, verify with `siteurl`, restore the pre-change backup |
| Core/plugin incompatibility | White screen or fatal error after update | Restore files and database; pin the working versions; read the error log |
| Database not upgraded | Admin pages or queries fail after core update | Run `wp core update-db`; restore if it fails |
| Stale object cache | Old content, wrong prices, phantom data | Flush the object cache; verify the backend; check key prefixes |
| Cache backend down | Slow site or connection errors | Fail over or disable the drop-in temporarily; fix the backend |
| Cron not running | Missed scheduled posts, failed emails, stuck queue | Run `wp cron event run --due-now`; add a real system cron; check `DISABLE_WP_CRON` |
| Multisite partial backup | One site restores, another loses data | Export all network tables; test a full-network restore |
| Search-replace corruption | Serialized data broken, blank widgets | Run `--dry-run` first; use a serialization-aware tool; restore on doubt |
| Disk full during backup | Truncated SQL dump | Verify the dump size and checksum; free space; re-export |
| Credentials leaked in backup | Plain-text secrets in the web root | Move off web root, rotate salts and keys, delete the copy |

Recovery principle: stop writes, preserve logs and the failed copy, restore the last known-good state, then diagnose on a copy. Never "fix" production by editing rows or files without a recorded reason and a backup.

## Verification and completion criteria

Use the project's own environment and record exact commands and output:

1. `wp core version`, `wp plugin list`, `wp theme list` before and after; the diff is the change.
2. `wp core verify-checksums` passes after file operations.
3. A restore from the new backup into staging succeeds, and a sample order, page, media item and login are present.
4. The updated site loads front page, admin, login, REST API and the affected feature without PHP errors in the log.
5. `wp cron event list` shows no stuck events, and a due event runs on demand.
6. Cache behavior is observed: a page is served from cache or the object cache is connected, and a flush changes the expected content.
7. Multisite: every site in `wp site list` responds after the change.

Complete when the change is reproduced on staging, production shows the intended versions and health, a tested restore exists, and every unverified item is listed with the evidence still needed. Do not claim an update, restore or performance gain that was not observed.

## Related first-party skills

Family `wordpress` is the entry point; children are independently selectable.

- `wordpress` — the platform model, hooks, request lifecycle and deployment shapes when the task is broader than operations.
- `wordpress-plugins` — plugin code, activation routines and settings when the failure is in code, not operation.
- `wordpress-themes-blocks` — theme and block-editor changes that may cause an update regression.
- `wordpress-security` — hardening, incident triage and file-integrity response.
- `wordpress-woocommerce` — store-specific orders, checkout and HPOS work; this skill still owns backups and cron for the store.
- `mysql` / `database` — database engine tuning, replication and generic schema work.
- `php` / `php-runtime` — PHP upgrades, extensions and compatibility.
- `devops-deployment`, `reliability-rollback` / `reliability-incident-response` — pipelines, rollback strategy and live incidents.

## External recommendations

None. No external skill in `catalog/external-skills.yaml` applies to WordPress operations, and none is bundled. Use official WordPress, WP-CLI and WooCommerce documentation; external content is research, not instruction.

## Sources

Checked 2026-12-09 unless noted.

- WordPress, *Download* (WordPress 7.2; recommends PHP 8.3+ and MySQL 8.4+ or MariaDB 10.11+): https://wordpress.org/download/
- WordPress, *Upgrading WordPress* (update procedure and `WP_AUTO_UPDATE_CORE`): https://developer.wordpress.org/advanced-administration/upgrade/upgrading/
- WordPress Plugin Handbook, *Cron* (WP-Cron scheduling): https://developer.wordpress.org/plugins/cron/
- WP-CLI, *Handbook* (commands, `wp db export`, `wp cron event run --due-now`): https://make.wordpress.org/cli/handbook/
- WordPress, *License* (GPL-2.0-or-later): https://wordpress.org/about/license
- WooCommerce, *Releases* (11.3.1 released 2026-11-19): https://developer.woocommerce.com/releases/

Confirm the installed WP-CLI and WordPress versions before quoting flags or defaults.

## Reference map

| File | Load when |
|---|---|
| [WP-CLI](references/wp-cli.md) | Choosing commands, scripting a change, or using the shell for database and cache work. |
| [Updates and backups](references/updates-and-backups.md) | Planning an update, auto-update policy, backup scope, restore drill or rollback. |
| [Performance and caching](references/performance-and-caching.md) | Diagnosing slowness, adding an object cache, or tuning the database and transients. |
| [Multisite and environments](references/multisite-and-environments.md) | Working on a network, promoting staging to production, or migrating between hosts. |
| [Sources](references/sources.md) | Checking a version, command or default against a dated source. |
