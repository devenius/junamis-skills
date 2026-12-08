# Sources and version notes

## When to load this reference

Load when a Laravel data claim depends on a version or date, when recording what was reviewed, or when the project's installed versions differ from the anchors. Do not cite a page that was not opened; record the access date and the version selector actually used.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| Laravel documentation | 13.x selector | Eloquent, queries, migrations, factories, seeding | Opened 2026-12-08 |
| Laravel release notes | Laravel 13 (2026-03-17) | Support policy, PHP 8.3–8.5 range | Opened 2026-12-08 |
| PHP supported versions | 8.2–8.6 supported branches on 2026-12-08 | PHP support context | Opened 2026-12-08 |
| Laravel framework releases | 13.45.0 (2026-12-01) reported by a version tracker | Current minor orientation only | Not opened at source; treat as unverified |

## Version-dependent behavior

- **PHP floor.** Laravel 13 requires PHP 8.3 and supports 8.3–8.5 per the official support table. A project on 8.2 is on Laravel 12.
- **Newer PHP branches.** php.net listed 8.6 as supported from 2026-11-19; a framework's supported range can lag the language. Check both the framework table and `composer.json`.
- **Eloquent APIs.** Casts-as-method, `whereBelongsTo`, strict-mode static methods and relationship helpers were added across majors. Verify the method exists in the installed version before recommending it.
- **Migration features.** Engine support for transactional DDL, index algorithms and column alteration differs; the Laravel schema builder exposes engine-specific options that change by version.
- **Database engines.** Supported engines and versions are listed in Laravel's database documentation; confirm the installed engine rather than assuming a default.

## Claim-to-source map

| Claim | Source |
|---|---|
| Laravel 13 requires PHP 8.3 and supports 8.3–8.5 | Laravel release notes |
| Laravel 13 released 2026-03-17 | Laravel release notes |
| PHP 8.6 released 2026-11-19 | php.net supported versions |
| One transaction owner per use case | Laravel database documentation (transactions) |
| Eager loading prevents N+1 | Laravel Eloquent documentation (relationships) |

## Recording new evidence

Record the page title, the version selector, the section, the URL and the access date. Prefer official Laravel, PHP and database-engine documentation. A search result, generated summary or blog post is a lead, not evidence. Do not invent a release date, default or method name.

If the installed version is unknown, say so and give the discovery command (`php artisan --version`, `composer show laravel/framework`) rather than assuming the latest behavior.

## Sources

- Laravel, *Release Notes* (13.x). https://laravel.com/docs/releases — accessed 2026-12-08.
- Laravel, *Eloquent ORM*. https://laravel.com/docs/eloquent — accessed 2026-12-08.
- Laravel, *Database: Query Builder*. https://laravel.com/docs/queries — accessed 2026-12-08.
- Laravel, *Database: Migrations*. https://laravel.com/docs/migrations — accessed 2026-12-08.
- Laravel, *Eloquent: Factories* and *Database: Seeding*. https://laravel.com/docs/factories — accessed 2026-12-08.
- PHP, *Supported Versions*. https://www.php.net/supported-versions.php — accessed 2026-12-08.
