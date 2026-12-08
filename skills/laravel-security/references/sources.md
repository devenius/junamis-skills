# Sources and version notes

## When to load this reference

Load when a Laravel security claim depends on a version or date, when recording what was reviewed, or when the project's installed packages differ from the anchors. Do not cite a page that was not opened; record the access date and the version selector used.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| Laravel documentation | 13.x selector | Authorization, validation, auth, session, CSRF, Sanctum, Passport, storage, URLs | Opened 2026-12-08 |
| Laravel release notes | Laravel 13 (2026-03-17) | Support policy, PHP 8.3–8.5, `PreventRequestForgery` | Opened 2026-12-08 |
| Laravel Sanctum releases | v4.5.0 (2026-11-17) | Sanctum version | Opened 2026-12-08 |
| Laravel Passport releases | v13.12.0 (2026-11-17) | Passport version | Opened 2026-12-08 |
| PHP supported versions | 8.2–8.6 on 2026-12-08 | PHP support context | Opened 2026-12-08 |
| OWASP ASVS / Top Ten | living documents | Access-control and session checklist | Index opened 2026-12-08; chapter detail not re-verified |

## Version-dependent behavior

- **Laravel major.** Middleware class names, the CSRF exclusion API, policy generation and default hashing options change across majors. Laravel 13 formalized `PreventRequestForgery`; older apps used `VerifyCsrfToken`.
- **Sanctum major.** Sanctum 4.x supports Laravel 13. Ability middleware aliases are not registered by default in recent majors; register them in `bootstrap/app.php`.
- **Passport major.** Passport 13.x is the Laravel 13 line; the package has changed token storage and hashing across majors. Review its upgrade guide before moving.
- **PHP support.** Laravel 13 supports PHP 8.3–8.5; php.net listed 8.6 as supported from 2026-11-19.
- **Hashing.** The default driver and cost options come from `config/hashing.php`; read the project value instead of assuming bcrypt or argon2.

## Claim-to-source map

| Claim | Source |
|---|---|
| Laravel 13 requires PHP 8.3 and supports 8.3–8.5 | Laravel release notes |
| Laravel 13 uses `PreventRequestForgery` with origin-aware verification | Laravel release notes |
| Sanctum handles SPA cookie auth and API tokens | Laravel Sanctum documentation |
| Passport is a full OAuth2 server | Laravel Passport documentation |
| `VITE_`-style client exposure applies to build variables | Laravel/Vite documentation |
| Sanctum tokens are hashed at rest | Laravel Sanctum documentation |

## Recording new evidence

Record the page title, the version selector, the section, the URL and the access date. Prefer official Laravel, OWASP and PHP documentation. A search result or blog post is a lead, not evidence. Do not invent a middleware name, default or release date.

If the installed version is unknown, say so and give the discovery command (`php artisan --version`, `composer show laravel/sanctum`, `composer show laravel/passport`).

## Sources

- Laravel, *Authorization*. https://laravel.com/docs/authorization — accessed 2026-12-08.
- Laravel, *Validation*. https://laravel.com/docs/validation — accessed 2026-12-08.
- Laravel, *Authentication*. https://laravel.com/docs/authentication — accessed 2026-12-08.
- Laravel, *HTTP Session*. https://laravel.com/docs/session — accessed 2026-12-08.
- Laravel, *CSRF Protection*. https://laravel.com/docs/csrf — accessed 2026-12-08.
- Laravel, *Laravel Sanctum*. https://laravel.com/docs/sanctum — accessed 2026-12-08.
- Laravel, *Laravel Passport*. https://laravel.com/docs/passport — accessed 2026-12-08.
- Laravel, *File Storage*. https://laravel.com/docs/filesystem — accessed 2026-12-08.
- Laravel, *URL Generation*. https://laravel.com/docs/urls — accessed 2026-12-08.
- Laravel, *Release Notes*. https://laravel.com/docs/releases — accessed 2026-12-08.
- Laravel Sanctum releases, v4.5.0. https://github.com/laravel/sanctum/releases/tag/v4.5.0 — accessed 2026-12-08.
- Laravel Passport releases, v13.12.0. https://github.com/laravel/passport/releases/tag/v13.12.0 — accessed 2026-12-08.
- OWASP, *Application Security Verification Standard*. https://owasp.org/www-project-application-security-verification-standard/ — accessed 2026-12-08.
- OWASP, *Top Ten*. https://owasp.org/www-project-top-ten/ — accessed 2026-12-08.
- PHP, *Supported Versions*. https://www.php.net/supported-versions.php — accessed 2026-12-08.
