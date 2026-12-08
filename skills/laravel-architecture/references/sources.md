# Sources and version notes

## When to load this reference

Load when a claim about container behaviour, provider ordering or routing depends on the Laravel version, or when recording what was reviewed.

## Version anchor (checked 2026-12-08)

| Item | Value | Notes |
|---|---|---|
| Laravel current major | 13 (13.45.0, 2026-12-01) | Requires PHP 8.3 |
| Laravel 13 PHP range | 8.3 – 8.5 | From the support table |
| Laravel 12 | 12.75.0 | Security-only until 2027-02-24; PHP 8.2 – 8.5 |
| PHP supported branches | 8.2 – 8.6 | PHP 8.6.0 released 2026-11-19 |

The project's installed versions come from `composer.lock` and `php artisan --version`; never assume the latest.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| Laravel, Service Container | 13.x living page | `bind`/`singleton`/`scoped`/`instance`, contextual binding, attributes, PSR-11 | Opened 2026-12-08 |
| Laravel, Service Providers | 13.x living page | `bootstrap/providers.php`, `register`/`boot`, deferred providers | Opened 2026-12-08 |
| Laravel, Routing | 13.x living page | Groups, middleware, model binding, `route:list -v/-vv`, route caching | Opened 2026-12-08 |
| Laravel, Release Notes | 13.x living page | PHP floor and support policy | Opened 2026-12-08 |
| PHP, Supported Versions | living page | Branch support windows | Opened 2026-12-08 |

## Version-dependent behavior

- **Middleware registration.** Laravel 11+ configures middleware in `bootstrap/app.php`; Laravel 10 and earlier in `app/Http/Kernel.php`. Priority lists moved with it.
- **Provider registration.** `bootstrap/providers.php` on 11+; the `config/app.php` `providers` array on 10-.
- **Attributes.** `#[Bind]`, `#[Singleton]`, `#[Scoped]` and contextual attributes are current-generation conveniences; older apps use provider methods only.
- **PHP floor.** Laravel 13 needs PHP 8.3+; a PHP 8.2 project is on Laravel 12 or must upgrade the interpreter.

## Limits

Binding behaviour and command names are anchored above. Claims about a specific application depend on the discovery evidence from that application (installed version, providers, cached config).
