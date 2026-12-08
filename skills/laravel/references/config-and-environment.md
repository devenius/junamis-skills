# Configuration and environment

## When to load this reference

Load when behaviour differs between environments, when `env()` values are read outside config files, when `config:cache` changes behaviour, or when secrets and per-environment defaults are the question.

## The one rule

After `php artisan config:cache`, Laravel no longer loads `.env`. `env()` calls made outside `config/*.php` return `null`. Inside config files they are evaluated once while the cache is built and then frozen.

So: read the environment **only** in `config/*.php`, and read configuration everywhere else with `config('service.key', $default)`.

```php
// config/services.php
'payments' => [
    'key' => env('PAYMENTS_KEY'),
    'timeout' => (int) env('PAYMENTS_TIMEOUT', 10),
],

// application code
$key = config('services.payments.key');
```

## Detecting cache drift

The classic symptom: everything works with `php artisan serve`, then a deploy runs `config:cache` and a feature silently breaks (empty API key, wrong mailer, `null` tenant).

Diagnosis:

```bash
rg -n "env\(" app/ routes/ resources/ database/
php artisan config:cache
php artisan test --filter=<affected test>   # run with the cache in place
php artisan config:clear
```

Any `env()` hit outside `config/` is a candidate defect. Move it into a config file, then rebuild.

## Per-environment configuration

- Keep environment-specific values in `.env` (never committed) and document their names in `.env.example`.
- `APP_ENV` selects behaviour; `APP_DEBUG` must be `false` on any shared environment.
- Override configuration in tests with `config([...])` or `$this->app['config']->set(...)` rather than by mutating `.env`.
- `app()->environment('local')` reads the resolved environment; `->environment(...)` is also available on the `Schedule` and `Artisan` boundaries.

## Secrets

- `APP_KEY` encrypts cookies, sessions and signed URLs; rotate deliberately because existing data cannot be decrypted after a change.
- Never commit `.env`, never log config values that may contain secrets, and be careful with `php artisan about` output in shared tickets.
- `php artisan config:show` can print secrets; use it locally only.
- Use the project's secret store or CI variables; do not bake secrets into images.

## Config caching workflow

```bash
php artisan config:cache    # build
php artisan config:clear    # remove
php artisan optimize        # config + routes + views (+ events) in one step
php artisan optimize:clear  # clear all cached bootstrap files
```

After a deploy that changes `.env` or config, rebuild the cache; a stale cache ignores the new values. The common production mistake is editing `.env` and expecting the running process to see it without a rebuild and a reload.

## Version note

The commands above are Laravel 11+/13 names. Laravel 10 and earlier had `config:cache`/`config:clear` too, but the surrounding `optimize` behaviour and skeleton differ. Confirm with `php artisan list` on the installed version rather than assuming.
