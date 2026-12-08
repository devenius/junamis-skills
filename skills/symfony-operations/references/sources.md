# Sources

Dated register for `symfony-operations`. Opened 2026-12-08.

## Version facts

| Claim | Value checked | Source | Checked |
|---|---|---|---|
| Symfony stable | 8.2.0 (November 2026), PHP 8.4.0+ | https://symfony.com/releases | 2026-12-08 |
| Symfony LTS | 7.4.25, PHP 8.2.0+ | https://symfony.com/releases | 2026-12-08 |
| PHP supported | 8.2–8.6; 8.6 released 2026-11-19; 8.2 EOL 2026-12-31 | https://www.php.net/supported-versions.php | 2026-12-08 |

## Documentation

| Topic | Source | Checked |
|---|---|---|
| Messenger: transports, routing, `fix routing`, workers, deployment, supervisor/systemd, retries, failure transport, scheduler integration | https://symfony.com/doc/current/messenger.html | 2026-12-08 |
| Cache: `cache.app`, `cache.system`, pools, `prefix_seed` | https://symfony.com/doc/current/cache.html | 2026-12-08 |
| Deployment: requirements, env vars, `APP_SECRET`, `dump-env`, vendors, cache clear, assets, migrations, workers | https://symfony.com/doc/current/deployment.html | 2026-12-08 |
| Console: `#[AsCommand]`, `APP_ENV`/`APP_DEBUG`, exit codes, `--no-interaction` | https://symfony.com/doc/current/console.html | 2026-12-08 |

## Version caveats

- Symfony 8.x requires PHP 8.4; 7.4 LTS supports PHP 8.2.
- Messenger worker options are version-dependent: `--fetch-size` (8.1), `--concurrency`, `--stop-when-empty`, regex transport names (8.1), `sync` transport retry/failure options (8.2). Confirm with `messenger:consume --help`.
- Scheduler attributes have evolved across 7.x/8.x; verify against the installed version.
- Doctrine Migrations and the transport implementations have independent versions from Symfony.
- PHP 8.6 is newly released; extension and library support may lag.

## Not reviewed

The Scheduler page, Supervisor/systemd specifics beyond the Messenger page, and the secrets page were not individually opened this pass. The Messenger and Deployment pages above ground the worker, failure-transport and deploy claims. Before quoting a specific scheduler attribute or secret command, open https://symfony.com/doc/current/scheduler.html or https://symfony.com/doc/current/configuration/secrets.html for the installed version. PHP-FPM and OPcache detail belongs to `php-runtime` and its sources.
