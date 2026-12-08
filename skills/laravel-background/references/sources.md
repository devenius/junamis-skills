# Sources and version notes

## When to load this reference

Load when a queue, scheduler or Horizon claim depends on the Laravel version or date, or when recording what was reviewed.

## Version anchor (checked 2026-12-08)

| Item | Value | Notes |
|---|---|---|
| Laravel current major | 13 (13.45.0, 2026-12-01) | Requires PHP 8.3 |
| Laravel 13 PHP range | 8.3 – 8.5 | From the support table |
| Laravel 12 | 12.75.0 | Security-only until 2027-02-24; PHP 8.2 – 8.5 |
| PHP supported branches | 8.2 – 8.6 | PHP 8.6.0 released 2026-11-19 |

Project versions come from `composer.lock`, `composer show laravel/framework laravel/horizon` and `php artisan --version`.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| Laravel, Queues | 13.x living page | Connections vs queues, drivers, unique/debounced jobs, workers, failed jobs, Supervisor, signals | Opened 2026-12-08 |
| Laravel, Task Scheduling | 13.x living page | `routes/console.php`, `schedule:run`, `schedule:work`, `onOneServer`, `withoutOverlapping`, `schedule:pause` | Opened 2026-12-08 |
| Laravel, Horizon | 13.x living page | Redis-only, supervisors, balancing, `horizon:terminate`, `horizon:snapshot`, `viewHorizon` gate | Opened 2026-12-08 |
| Laravel, Release Notes | 13.x living page | PHP floor and support policy | Opened 2026-12-08 |
| PHP, Supported Versions | living page | Branch support windows | Opened 2026-12-08 |

## Version-dependent behavior

- **Driver set.** Database, Redis, SQS, Beanstalkd, `sync` and `null` are documented for 13.x. Confirm driver packages in `composer.json`.
- **Worker commands.** `queue:work`, `queue:listen`, `queue:restart`, `queue:monitor`, `queue:pause`/`queue:resume`, `queue:clear`. Check `php artisan list` on the installed version.
- **Unique/debounce.** `ShouldBeUnique`, `UniqueFor`, `DebounceFor`, `ShouldBeUniqueUntilProcessing` are current-generation features; older majors may lack them.
- **Horizon.** Redis only, not Redis Cluster. `horizon:terminate` is the deploy-time graceful restart.
- **Scheduler.** Modern Laravel defines tasks in `routes/console.php`; older versions used `app/Console/Kernel.php`.
- **PHP floor.** Laravel 13 needs PHP 8.3+.

## Limits

Command names, configuration keys and semantics are anchored to the pages above. Behaviour of a specific deployment depends on its driver, `retry_after`, timeout, worker configuration and process manager, which must be discovered from the project and its server configuration.
