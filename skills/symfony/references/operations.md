# Operations: Messenger, cache, environment and deployment

Deeper material for `symfony` when a request touches runtime behavior. The full treatment lives in `symfony-operations`; PHP-FPM and OPcache belong to `php-runtime`.

## Messenger at a glance

- Messages are plain serializable classes; handlers are classes or methods tagged with `#[AsMessageHandler]`.
- Transports are DSN-configured under `framework.messenger.transports`; routing maps message classes or interfaces to transports under `framework.messenger.routing`.
- Unrouted messages are handled synchronously. A `'*'` routing rule can force everything async but also captures framework messages such as mail.
- Retries use `retry_strategy.max_retries`, `delay`, `multiplier`; a `failure_transport` stores exhausted messages.
- Workers run with `messenger:consume <transport>` under Supervisor or systemd, with `--time-limit`, `--memory-limit` and `--limit` so they recycle.
- `messenger:stop-workers` asks workers to finish the current message and exit, which is how a deploy picks up new code.

## Cache layers

| Pool | Purpose | Default |
|---|---|---|
| `cache.system` | Compiled/config/annotation/serializer data derived from code; warmed at deploy | `cache.adapter.system` (filesystem + APCu chain) |
| `cache.app` | General application data shared across requests | `cache.adapter.filesystem` |
| Custom pools | Namespaced data with their own adapter/TTL | Inherit `cache.app` |

- `cache.system` must be reproducible from source and warmed at deploy; do not write request-dependent data there.
- `cache.app` should usually be Redis or similar in multi-host setups so it survives deploys and is shared.
- `framework.cache.prefix_seed` defaults to something derived from the project directory and compiled container class. Release-directory deploys change it every time, causing cold caches; set a fixed seed.

## Environment and configuration cache

- `APP_ENV` selects the container; `APP_DEBUG` toggles verbose errors and rebuild behavior.
- `composer dump-env prod` writes `.env.local.php` so dotenv files are not parsed per request.
- `cache:clear` clears and warms for the given environment; `cache:warmup` warms without clearing. Run them for `prod` with `APP_ENV=prod APP_DEBUG=0`.
- Never clear the cache in the live release directory while traffic is being served; build it in the new release first.

## Deployment sequence (typical)

1. Build artifacts: `composer install --no-dev --optimize-autoloader`.
2. Materialize environment: `composer dump-env prod` or real env vars, `APP_SECRET` set once and kept stable.
3. Build assets: `importmap:install` + `asset-map:compile` for AssetMapper, or the Encore build.
4. Warm cache for `prod` in the new release directory.
5. Run migrations (`doctrine:migrations:migrate --no-interaction`) with a reviewed, reversible plan.
6. Switch the symlink atomically.
7. `messenger:stop-workers` and let the process manager restart workers on the new code.
8. Smoke test routes, a worker message and `/health`.

## Health checks

- A dedicated `/health` route that checks the kernel boots plus critical dependencies (database connectivity, cache reachability) with short timeouts.
- Keep liveness (process is up) separate from readiness (dependencies reachable); a dependency in liveness turns an outage into a restart loop.
- `php bin/console about` reports environment, debug, PHP and Symfony versions.
- Monitor worker count and queue depth with the transport's own tooling (AMQP management, Redis, Doctrine table) and `messenger:failed:show`.

## Logging

- Monolog routes logs per channel and level; in `prod` log to files or stdout and aggregate externally.
- Include a request/correlation id; do not log secrets, tokens or full request bodies with credentials.
- A worker logs under its own process; correlate by message id when debugging retries.

## Handoff

Messenger configuration, worker supervision, cache strategy, deployment ordering and health checks belong to `symfony-operations`. Container wiring belongs to `symfony-architecture`. PHP-FPM sizing, OPcache and runtime limits belong to `php-runtime`. Platform and release mechanics belong to `devops-deployment`/`devops-release`.
