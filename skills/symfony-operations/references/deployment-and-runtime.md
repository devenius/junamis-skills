# Deployment, cache and runtime

Deep dive for `symfony-operations`. These steps are order-sensitive; reverse them and users see 500s.

## Environment

- `APP_ENV` selects the container: `dev` rebuilds on change, `prod` is compiled once, `test` is isolated.
- `APP_DEBUG=0` in production; debug leaks stack traces and disables some caching.
- `composer dump-env prod` writes `.env.local.php` so dotenv files are not parsed per request. `--empty` relies only on real environment variables.
- `APP_SECRET` must be random, stable across deploys, and never committed: changing it invalidates signed URIs and remember-me cookies. Generate with `php -r 'echo bin2hex(random_bytes(16));'`.
- Symfony secrets need the decryption key on the server (file or `SYMFONY_DECRYPTION_SECRET`).

## Cache

| Pool | Holds | Deploy behavior |
|---|---|---|
| `cache.system` | Compiled container, routes, Twig, serializer/validator metadata derived from code | Must be warmed at deploy; treat as read-only at runtime |
| `cache.app` | Shared application data | Should survive deploys; use Redis or similar multi-host |

```bash
APP_ENV=prod APP_DEBUG=0 php bin/console cache:clear
APP_ENV=prod APP_DEBUG=0 php bin/console cache:warmup
```

- `cache:clear` clears (and by default warms); `cache:warmup` warms without clearing.
- Run these in the **new** release directory before switching the symlink, never in the live one under traffic.
- Set a fixed `framework.cache.prefix_seed`; otherwise the default derives from the release path and every deploy starts cold.

## Deployment sequence

```bash
# in the new release directory, before switching
composer install --no-dev --optimize-autoloader
composer dump-env prod
php bin/console importmap:install          # AssetMapper
php bin/console asset-map:compile          # AssetMapper (or Encore build)
APP_ENV=prod APP_DEBUG=0 php bin/console cache:warmup
php bin/console doctrine:migrations:migrate --no-interaction
# switch the symlink atomically
php bin/console messenger:stop-workers
# smoke test
curl -fsS https://app.example.com/health
```

Ordering rationale:

- Vendors, env and assets must exist before the cache is warmed.
- Migrations should be backward-compatible with the old code when both versions run briefly during a rolling switch (expand/contract: add columns, deploy code, remove later).
- Workers restart only after new code and cache are live.

## Release layout

A common pattern is a base directory with timestamped releases and a `current` symlink the web server points at. Switch with an atomic rename of a temporary symlink. Keep the previous release for rollback. Shared directories (`var/log`, uploaded files) are symlinked into each release.

## PHP-FPM and the runtime

The web server talks to PHP-FPM (or another SAPI). Symfony controls the application side; the pool, `pm.max_children`, OPcache, JIT and memory limits are runtime concerns owned by `php-runtime`. Two interactions matter here:

- After a deploy, OPcache must pick up new files. If `opcache.validate_timestamps=0`, you must reload PHP-FPM; otherwise old code stays in memory.
- `cache.system` compiled PHP files benefit from OPcache. Warming before switch means the first user request is not the one paying for it.

## Health checks

- `/health` (liveness): process responds, no expensive work.
- `/ready` (readiness): database, cache and broker reachable with short timeouts; remove it from the load balancer on failure rather than restarting.
- Do not expose versions, environment names or secret state anonymously.
- Use a controller with a short timeout and a clear non-200 on dependency failure.

## Logging

- Monolog channels/levels; in production log to stderr or files and ship to an aggregator.
- Include a request id and, in workers, the message id.
- Log the failure reason and message class, not full payloads with personal data.
- Alert on error rate, worker restarts, queue depth and failed-message count.

## Rollback

- Keep the previous release and a tested symlink swap.
- Know whether migrations are reversible; if not, roll forward with a hotfix.
- Restart workers after rollback so they run the old code with the old schema.
- Record the rollback decision and verify with the same smoke test.
