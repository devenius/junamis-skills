# Sources and version notes

## When to load this reference

Load when a Laravel claim depends on a version or date, when recording what was reviewed, or when the project's installed versions differ from the anchors below. Do not cite a page that was not opened; record the access date and the documentation version selector actually used.

## Version anchor (checked 2026-12-08)

| Item | Value on 2026-12-08 | Notes |
|---|---|---|
| Laravel current major | 13 | Latest patch 13.45.0, released 2026-12-01 |
| Laravel 13 release date | 2026-03-17 | Requires PHP 8.3 minimum |
| Laravel 13 PHP range | 8.3 – 8.5 | From the official support table |
| Laravel 12 | 12.75.0 | Security fixes only until 2027-02-24; PHP 8.2 – 8.5 |
| Laravel 11 | 11.57.2 | End of life (security fixes ended 2026-03-12) |
| PHP latest branch | 8.6.0 (released 2026-11-19) | Supported branches 8.2 – 8.6 |

These are orientation points. The project's versions come from `composer.json`, `composer.lock` and `php artisan --version`. Do not assume the newest major is installed.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| Laravel, Release Notes | 13.x, living page | PHP floor, support policy, release dates | Opened 2026-12-08 |
| Laravel, Routing | 13.x, living page | Route files, `bootstrap/app.php`, groups, model binding, `route:list` | Opened 2026-12-08 |
| Laravel, Service Providers | 13.x, living page | `bootstrap/providers.php`, `register`/`boot`, deferred providers | Opened 2026-12-08 |
| Laravel, Service Container | 13.x, living page | `bind`, `singleton`, `scoped`, contextual binding, attributes | Opened 2026-12-08 |
| Laravel, Queues | 13.x, living page | Connections vs queues, drivers, workers, failed jobs, Supervisor | Opened 2026-12-08 |
| Laravel, Task Scheduling | 13.x, living page | `routes/console.php`, `schedule:run`, `schedule:work`, `onOneServer` | Opened 2026-12-08 |
| Laravel, Horizon | 13.x, living page | Redis-only queues, `config/horizon.php`, `horizon:terminate` | Opened 2026-12-08 |
| PHP, Supported Versions | living page | 8.2–8.6 support windows | Opened 2026-12-08 |

## Version-dependent behavior

- **Skeleton layout.** Laravel 11+ uses `bootstrap/app.php` and `bootstrap/providers.php`; Laravel 10 and earlier use `app/Http/Kernel.php`, `app/Console/Kernel.php`, `app/Exceptions/Handler.php` and the `config/app.php` provider list. Confirm which exists before advising.
- **PHP floor.** Laravel 13 requires PHP 8.3 or newer. A project on PHP 8.2 must stay on Laravel 12 (security-only) or move the interpreter first.
- **PHP 8.6.** PHP 8.6 exists on this date, but Laravel 13's documented range is 8.3–8.5. Check `composer.json` `require.php` and `composer check-platform-reqs` rather than assuming 8.6 is supported.
- **Queue and scheduler commands.** `queue:work`, `queue:restart`, `schedule:run` and `schedule:work` are current names; confirm with `php artisan list` on the installed version.
- **Horizon.** Redis only, and not compatible with Redis Cluster. `horizon:terminate` is the graceful restart used during deploys.

## Confidence and limits

Statements about command names, configuration files and binding methods are anchored to the pages above. Statements about a specific project's behaviour are only as good as the discovery evidence gathered from that project.
