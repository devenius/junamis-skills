# PHP family sources

## When to load this reference

Load this when you need to check which official page supports a claim, record discovery evidence, or date a version-dependent statement.

## Version anchors

Checked 2026-12-08 against the official PHP supported-versions page.

| Branch | State | Latest point release | Active support until | Security support until |
|---|---|---|---|---|
| 8.6 | Stable, current | 8.6.0 (released 2026-11-19) | 31 Dec 2028 | 31 Dec 2030 |
| 8.5 | Stable | 8.5.13 | 31 Dec 2027 | 31 Dec 2029 |
| 8.4 | Stable | 8.4.28 | 31 Dec 2026 | 31 Dec 2028 |
| 8.3 | Security only | 8.3.37 | ended 31 Dec 2025 | 31 Dec 2027 |
| 8.2 | Security only | 8.2.36 | ended 31 Dec 2024 | 31 Dec 2026 |
| 8.1 and older | End of life | last 8.1.34 | ended | ended 31 Dec 2025 |

These are orientation points, not evidence of what a project has installed. Always run `php -v` and read `composer.json`.

## Tooling anchors

| Tool | Version on 2026-12-08 | Note |
|---|---|---|
| Composer | 2.11.3 (released 2026-11-24) | Latest feature line |
| Composer LTS | 2.2.33 | Critical security fixes only; maintenance-until 2026-12-31 |

## Claim-to-source map

| Claim | Primary source |
|---|---|
| A PHP branch is fully supported for two years, then security-only for two more | Supported Versions |
| PHP 8.2 reaches end of life on 31 December 2026 | Supported Versions; PHP news |
| `opcache.enable` defaults to 1 and `opcache.enable_cli` to 0 | OPcache configuration |
| `opcache.jit` defaults to `disable` as of PHP 8.4 | OPcache configuration |
| `opcache.validate_timestamps` defaults to 1 with `revalidate_freq` 2 | OPcache configuration |
| `pm.max_children` limits simultaneous requests; `pm.max_requests` recycles workers | FPM configuration |
| FPM pools are not a full security boundary and share one OPcache | FPM configuration note |
| `clear_env` defaults to yes in FPM pools | FPM configuration |
| `security.limit_extensions` defaults to `.php .phar` | FPM configuration |
| PHP 8.5 added the pipe operator, `clone()` with property updates and `#[\NoDiscard]` | PHP 8.5 release page |
| PHP 8.6 added partial function application, `Time\Duration`, `Io\Poll`, `clamp()` and `SortDirection` | PHP 8.6 release page |
| Composer 2.11.3 is the latest release | getcomposer.org |

## Verification dates

All pages used in this skill family were opened and checked on 2026-12-08. Point releases and support dates change; re-check before asserting a newer version.

## What not to cite

- A version remembered from training rather than observed with `php -v` or read from the official page.
- A blog post or benchmark as proof of a project's behaviour.
- Numbers from another machine presented as the user's measurement.
- Planned or unreleased features as if they were shipped.

## Sources

- PHP: Supported Versions. Accessed 2026-12-08. https://www.php.net/supported-versions.php
- PHP 8.6 Release Announcement. Accessed 2026-12-08. https://www.php.net/releases/8.6/en.php
- PHP 8.5 Release Announcement. Accessed 2026-12-08. https://www.php.net/releases/8.5/en.php
- PHP Manual: OPcache runtime configuration. Accessed 2026-12-08. https://www.php.net/manual/en/opcache.configuration.php
- PHP Manual: FPM configuration. Accessed 2026-12-08. https://www.php.net/manual/en/install.fpm.configuration.php
- Composer download and changelog pages, Composer 2.11.3. Accessed 2026-12-08. https://getcomposer.org/download/
