# Production configuration

## When to load this reference

Load when preparing an environment, debugging behavior that differs between environments, or deciding which values are build-time, runtime or secret.

## Configuration layers

| Layer | Source | Changes require |
|---|---|---|
| Runtime environment | `.env`, process environment, secret manager | Restart/reload and cache rebuild |
| Application config | `config/*.php` reading `env()` | `config:cache` rebuild |
| Build-time frontend | `VITE_` variables | Asset rebuild |
| Cached artifacts | `bootstrap/cache/*.php` | `optimize:clear` and re-run |

Rule: `env()` is only reliable inside `config/` files. After `config:cache`, every other `env()` call returns `null`. Application code uses `config()`.

## Production baseline

- `APP_ENV=production`, `APP_DEBUG=false`, a valid `APP_KEY`, correct `APP_URL`.
- `APP_KEY` is generated once (`php artisan key:generate`); rotating it invalidates encrypted columns, cookies and sessions. Plan the migration.
- `.env` is not committed and not readable by the web user beyond what is needed. `.env.example` lists every key.
- Drivers are explicit: cache, session and queue must work across instances (for example Redis or the database), not `array` or a per-instance file store, when more than one process serves traffic.
- Log level is appropriate (`LOG_LEVEL`), logs go to a durable sink, and debug output is not in the response.
- Session cookies: `secure`, `http_only`, `same_site` and `domain` match the deployment (details in `laravel-security`).

## Cache and optimization

```bash
php artisan optimize        # config, routes, views, events (verify with `php artisan list`)
php artisan optimize:clear  # or config:clear route:clear view:clear event:clear
```

Order and safety:

1. Final `.env` present.
2. Composer dependencies installed (`--no-dev --optimize-autoloader`).
3. Assets built.
4. `migrate --force` if this host is the migration owner.
5. `optimize`.
6. `queue:restart` after the switch.

Do not run `optimize` before the environment is final; a config cache from another environment is a common production outage. Do not cache routes that use unsupported closures; the command reports the failure.

## Secrets

- Secrets live in the environment or a secret manager, not in git, not in the image, not in logs.
- Never put a secret in a `VITE_` variable; it is shipped to the browser.
- Rotate a leaked `APP_KEY` as a data migration, not a quick edit.

## Multi-instance concerns

- Sessions and cache must be shared.
- Uploads go to object storage or a shared disk, not a per-instance local path.
- Scheduled tasks run on one instance (or use a lock); queue workers run under a supervisor.
- Sticky sessions are a workaround, not a fix, for a per-instance store.

## Failure patterns

| Symptom | Cause | Fix |
|---|---|---|
| `No application encryption key` | Missing `APP_KEY` | Generate and set it |
| Works locally, wrong DB in prod | Cached config from another env | Clear, fix `.env`, re-optimize |
| Random logouts | Per-instance session store | Shared session driver |
| Uploads vanish | Local disk across instances | Shared storage |
| Debug page in production | `APP_DEBUG=true` | Force false and test the error page |
| Scheduled job runs twice | Cron on every instance | One scheduler owner or a lock |

## Verification

- `php artisan about` shows the expected environment, drivers and cache status.
- A deliberate 500 shows a generic page, not a stack trace.
- A session written on one instance is read on another.
- A grep of the build and logs finds no secret value.
