# WP-CLI

WP-CLI is the command-line interface for WordPress. It gives scripts and agents a stable, explicit surface for the same operations the admin offers, over SSH, without a browser.

## Check the environment first

```bash
wp --info                    # PHP binary, version, WP-CLI version
wp core version              # installed WordPress version
wp core is-installed         # exit status tells you if this is a WordPress root
wp option get siteurl
wp option get home
```

`siteurl` and `home` are the cheapest guard against running a destructive command on the wrong install. On a multisite network add `--url=https://example.com/site`.

## Common command groups

| Group | Examples | Notes |
|---|---|---|
| Core | `wp core version`, `wp core update`, `wp core update-db`, `wp core verify-checksums` | Run the database upgrade after core updates. |
| Plugins/themes | `wp plugin list`, `wp plugin update --all`, `wp theme update --all` | Filter with `--update=available` to see pending work. |
| Database | `wp db export`, `wp db import`, `wp db check`, `wp db size` | Read `wp help db export` for flags; a multisite database needs all tables. |
| Search-replace | `wp search-replace` | Always `--dry-run` first; use a serialization-aware tool. |
| Cache | `wp cache flush`, `wp transient delete --expired` | Flushing a shared object cache affects every site using it. |
| Cron | `wp cron event list`, `wp cron event run --due-now` | See the cron section of the main file. |
| Users | `wp user list`, `wp user create`, `wp user reset-password` | Avoid printing passwords into logs. |
| Config | `wp config get`, `wp config set`, `wp config shuffle-salts` | Back up `wp-config.php` first. |
| Multisite | `wp site list`, `wp site create`, `wp site empty` | `wp site empty` deletes content: confirm the target. |
| Maintenance | `wp rewrite flush`, `wp maintenance-mode` (package) | Check whether the package is installed. |

## Safety patterns

- **Dry run first** for search-replace, imports and bulk deletes.
- **Print the target**: `wp option get siteurl`, `wp site list`, and the working directory.
- **Prefer explicit IDs over `--all`** when the command mutates data.
- **Quote identifiers** and avoid `eval`/`eval-file` for anything you would not commit as code.
- **Check exit codes** in scripts; do not parse prose from stderr as success.
- **Redirect secrets**: do not pass database passwords as command-line arguments where process lists can see them.

## Scripting a deploy step

```bash
set -euo pipefail
cd /var/www/example/current
wp core verify-checksums
wp plugin update --all
wp core update && wp core update-db
wp cache flush
wp cron event run --due-now
wp plugin list --fields=name,status,version,update
```

A deploy step should stop on the first error (`set -e`), run on a maintenance window, and leave the previous release directory intact for rollback.

## Packages

`wp profile`, `wp doctor` and many maintenance commands are separate packages, not bundled with WP-CLI. Record the package and its version if you rely on one; do not assume it exists on another host.
