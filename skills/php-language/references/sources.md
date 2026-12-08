# PHP language sources

## When to load this reference

Load this when checking which manual page or release note supports a language claim, or when recording version evidence.

## Version anchors (checked 2026-12-08)

| Fact | Value | Source |
|---|---|---|
| Current stable branch | PHP 8.6.0 (released 2026-11-19) | Supported Versions; 8.6 release page |
| Supported branches | 8.2 (security, EOL 2026-12-31), 8.3 (security), 8.4, 8.5, 8.6 | Supported Versions |
| Latest 8.5 | 8.5.13 | Supported Versions |
| Latest 8.4 | 8.4.28 | Supported Versions |

Always confirm the project branch with `php -v` and `composer.json`; these are authoring-time anchors.

## Claim-to-source map

| Claim | Source |
|---|---|
| `strict_types` is per file and affects calls made from that file | Manual: strict_types, Function arguments |
| `?T` equals `T|null` | Manual: Type declarations |
| DNF types require PHP 8.2 | Manual: Type declarations; migration82 |
| Enums were added in 8.1 | Manual: Enumerations; migration81 |
| Readonly classes were added in 8.2 | Manual: migration82 |
| Property hooks and asymmetric visibility were added in 8.4 | Manual: migration84 |
| Pipe operator and `clone with` were added in 8.5 | 8.5 release page; migration85 |
| Partial function application was added in 8.6 | 8.6 release page; migration86 |
| `match` uses strict comparison and throws `UnhandledMatchError` | Manual: match |
| Generators are single-pass | Manual: Generators overview |

## Verification dates

All pages were opened and checked on 2026-12-08. Re-check the migration guide before relying on a minor detail.

## What not to cite

- A remembered feature list instead of the migration guide.
- A blog post as proof of engine behaviour.
- An unreleased RFC as shipped syntax.

## Sources

- PHP Manual: Type declarations. Accessed 2026-12-08. https://www.php.net/manual/en/language.types.declarations.php
- PHP Manual: Enumerations. Accessed 2026-12-08. https://www.php.net/manual/en/language.enumerations.php
- PHP Manual: Match. Accessed 2026-12-08. https://www.php.net/manual/en/control-structures.match.php
- PHP Manual: Generators. Accessed 2026-12-08. https://www.php.net/manual/en/language.generators.php
- PHP Manual: Attributes. Accessed 2026-12-08. https://www.php.net/manual/en/language.attributes.php
- PHP Manual: Migration guides 8.0–8.6. Accessed 2026-12-08. https://www.php.net/manual/en/migration86.php
- PHP 8.5 Release Announcement. Accessed 2026-12-08. https://www.php.net/releases/8.5/en.php
- PHP 8.6 Release Announcement. Accessed 2026-12-08. https://www.php.net/releases/8.6/en.php
- PHP: Supported Versions. Accessed 2026-12-08. https://www.php.net/supported-versions.php
