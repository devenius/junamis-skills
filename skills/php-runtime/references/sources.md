# PHP runtime sources

## When to load this reference

Load this when checking which manual page supports a runtime claim, or when recording version evidence.

## Version anchors (checked 2026-12-08)

| Fact | Value | Source |
|---|---|---|
| Current stable PHP | 8.6.0, released 2026-11-19 | php.net supported versions; 8.6 release page |
| Supported branches | 8.2 (security, EOL 2026-12-31), 8.3 (security), 8.4, 8.5, 8.6 | php.net supported versions |
| `opcache.enable` / `enable_cli` | 1 / 0 | OPcache configuration |
| `opcache.jit` / `jit_buffer_size` | `disable` / 64M since PHP 8.4 | OPcache configuration |
| `opcache.validate_timestamps` / `revalidate_freq` | 1 / 2 | OPcache configuration |
| `opcache.memory_consumption` / `max_accelerated_files` | 128 / 10000 | OPcache configuration |
| Session defaults | Stricter in 8.6 (`use_strict_mode`, `cookie_httponly`, `cookie_samesite=Lax`) | PHP 8.6 release page |
| FPM `pm.max_requests` / `request_terminate_timeout` | 0 / 0 | FPM configuration |
| FPM `clear_env` | yes | FPM configuration |
| FPM `security.limit_extensions` | `.php .phar` | FPM configuration |

## Claim-to-source map

| Claim | Source |
|---|---|
| Pools are not a full security boundary and share one OPcache | FPM configuration note |
| An exposed FastCGI endpoint allows arbitrary code execution | FPM configuration warning |
| `listen.allowed_clients` is unset by default and then accepts any address | FPM configuration |
| The JIT default changed to disabled in PHP 8.4 | OPcache configuration changelog |
| JIT memory comes from `opcache.memory_consumption` plus `jit_buffer_size` | OPcache configuration |
| Disabling `save_comments` can break annotation-based frameworks | OPcache configuration |
| Preloading as root requires `preload_user` | OPcache configuration |
| PHP 8.6 changed session defaults | PHP 8.6 release page |

## Verification dates

All pages were opened and checked on 2026-12-08. Defaults can change between branches; confirm with `php -i` on the installed version.

## What not to cite

- A remembered `php.ini` default instead of `php -i` or the manual page.
- A tuning blog post as if it were a documented default.
- A benchmark from another workload as proof that JIT helps here.

## Sources

- PHP Manual: FPM configuration. Accessed 2026-12-08. https://www.php.net/manual/en/install.fpm.configuration.php
- PHP Manual: OPcache runtime configuration. Accessed 2026-12-08. https://www.php.net/manual/en/opcache.configuration.php
- PHP Manual: Session configuration. Accessed 2026-12-08. https://www.php.net/manual/en/session.configuration.php
- PHP Manual: File uploads. Accessed 2026-12-08. https://www.php.net/manual/en/features.file-upload.php
- PHP 8.6 Release Announcement. Accessed 2026-12-08. https://www.php.net/releases/8.6/en.php
- PHP 8.5 Release Announcement. Accessed 2026-12-08. https://www.php.net/releases/8.5/en.php
- PHP: Supported Versions. Accessed 2026-12-08. https://www.php.net/supported-versions.php
