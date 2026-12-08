# Composer sources

## When to load this reference

Load this when checking which Composer page supports a claim, or when recording tool versions.

## Version anchors (checked 2026-12-08)

| Fact | Value | Source |
|---|---|---|
| Latest Composer | 2.11.3, released 2026-11-24 | getcomposer.org download/changelog |
| Composer LTS | 2.2.33, critical security fixes only, maintenance until 2026-12-31 | getcomposer.org download |
| Minimum PHP for Composer 2.11 | PHP 7.2.5+ | getcomposer.org versions metadata |
| PHP 8.6 | 8.6.0, released 2026-11-19 | php.net supported versions |

## Claim-to-source map

| Claim | Source |
|---|---|
| `composer install` uses the lock; without a lock it resolves like update | Composer CLI documentation, install |
| `^1.2.3` means `>=1.2.3 <2.0.0` | Composer documentation, versions |
| `~1.2` means `>=1.2 <2.0.0` and `~1.2.3` means `>=1.2.3 <1.3.0` | Composer documentation, versions |
| `config.platform` resolves as if the runtime had that version | Composer schema documentation |
| `allow-plugins` controls plugin execution since 2.2 | Composer documentation, plugins |
| `--classmap-authoritative` restricts autoloading to the classmap | Composer documentation, autoload |
| Patches are provided by a plugin, not core | Composer documentation; plugin package documentation |
| Composer 2.11.3 fixes a bypass of CVE-2024-24821 | Composer 2.11.3 changelog |

## Verification dates

All Composer and PHP pages were opened and checked on 2026-12-08. Versions change; re-check before asserting a newer release.

## What not to cite

- A Composer version remembered from training.
- A blog post as proof of resolution behaviour.
- A plugin feature described as if it were core Composer.

## Sources

- Composer documentation. Accessed 2026-12-08. https://getcomposer.org/doc/
- Composer download page (2.11.3, 2.2.33 LTS). Accessed 2026-12-08. https://getcomposer.org/download/
- Composer versions metadata. Accessed 2026-12-08. https://getcomposer.org/versions
- Packagist: composer/composer. Accessed 2026-12-08. https://packagist.org/packages/composer/composer
- PHP: Supported Versions. Accessed 2026-12-08. https://www.php.net/supported-versions.php
