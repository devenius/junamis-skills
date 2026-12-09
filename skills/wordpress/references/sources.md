# WordPress family sources

## When to load this reference

Load this when you need to check which official page supports a claim, record version evidence, or date a version-dependent statement.

## Version anchors

Checked 2026-12-09.

| Item | Value | Source |
|---|---|---|
| Current WordPress release | 7.2 "Vince", released 2026-12-08 | Version 7.2 documentation page |
| WordPress 7.2 database version | `61833` | Version 7.2 documentation page |
| Recommended PHP | 8.3 or greater | Requirements page |
| Recommended database | MariaDB 10.11+ or MySQL 8.4+ | Requirements page |
| Legacy minimums still running | PHP 7.4+, MySQL 5.5.5+ (end-of-life, insecure) | Requirements page |
| License | GPLv2 or later | License page |

These are orientation points, not evidence of what a given site has installed. Always read `wp core version`, `php -v` and the database version from the installation.

## Claim-to-source map

| Claim | Primary source |
|---|---|
| WordPress 7.2 "Vince" was released 2026-12-08 | Version 7.2 documentation page |
| The 7.2 database version is `61833` | Version 7.2 documentation page |
| PHP 8.3+, MariaDB 10.11+/MySQL 8.4+ and HTTPS are recommended | Requirements page |
| WordPress still runs on legacy PHP/MySQL but those are end-of-life | Requirements page |
| Core is GPLv2 or later; plugins/themes are treated as derivative works | License page |
| Front-end requests enter at `index.php` → `wp-blog-header.php` → `wp-load.php` → `wp-config.php` → `wp-settings.php` → `wp()` → `template-loader.php` | Learn WordPress request lifecycle |
| `template_redirect`, `template_include` and `{$type}_template` are the template hooks | Request lifecycle; Template Hierarchy |
| The template hierarchy resolves query type → specific → generic → `index` | Template Hierarchy |
| A more specific parent-theme template can beat a more general child-theme template | Template Hierarchy |
| Classic themes use PHP templates; block themes use HTML with the same hierarchy | Template Hierarchy |
| Self-hosted, managed and hosted WordPress are different responsibility models | Hosting page; Requirements page |
| `wp core version --extra` reports version and database revision | WP-CLI `core version` docs |
| `wp plugin list` reports status, version and available updates | WP-CLI `plugin list` docs |

## Verification dates

All pages listed below were opened and checked on 2026-12-09. Point releases, PHP/MySQL minimums and hosting products change; re-check before asserting a newer version.

## What not to cite

- A version remembered from training rather than observed with `wp core version` or read from the official page.
- A blog post or benchmark as proof of how a specific site behaves.
- Numbers from another machine presented as the user's measurement.
- Planned or unreleased features as if they shipped.
- Plugin directory listings as a security guarantee.

## Sources

- WordPress.org, *Version 7.2* (published 2026-12-08). https://wordpress.org/documentation/wordpress-version/version-7-2/
- WordPress.org, *Requirements* (last modified 2026-05-07). https://wordpress.org/about/requirements/
- WordPress.org, *License* (last modified 2023-07-11). https://wordpress.org/about/license/
- WordPress.org, *Hosting* (last modified 2026-06-15). https://wordpress.org/hosting/
- Learn WordPress, *The WordPress request lifecycle* (last modified 2024-01-23). https://learn.wordpress.org/tutorial/the-wordpress-request-lifecycle
- WordPress Developer Resources, *Template Hierarchy* (last modified 2024-07-24). https://developer.wordpress.org/themes/basics/template-hierarchy/
- WP-CLI, *wp core version* (docs regenerated 2026-12-09). https://developer.wordpress.org/cli/commands/core/version/
- WP-CLI, *wp plugin list* (docs regenerated 2026-12-09). https://developer.wordpress.org/cli/commands/plugin/list/
