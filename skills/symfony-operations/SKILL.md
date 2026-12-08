---
name: symfony-operations
description: "Use for running Symfony in production: Messenger transports, routing, retries and failure transport, supervised workers and the scheduler, console commands, cache clear and warmup, environment and secret configuration, PHP-FPM runtime, health checks, deployment ordering, rollback and logging. Owns the operational lifecycle of a Symfony app; it does not own container wiring, Doctrine mapping or authorization policy."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: symfony
  category: backend
  kind: capability
---

# Symfony operations

## Purpose and activation

This skill owns everything after the code is written: getting the right code and configuration into the environment, running it, consuming asynchronous work, warming caches, observing health, and rolling back. A Symfony deploy is a sequence with ordering hazards: clearing cache in the live directory, migrating before the code expects the new schema, or restarting a worker against old code. Messenger adds at-least-once delivery, so handlers must be idempotent and failures must be bounded.

The outcome is a reproducible release and a worker/scheduler you can observe, drain and recover without duplicating or losing messages.

Activate when:

- Messenger messages are dispatched but not consumed, retried forever, or duplicated;
- you need a supervised worker, retry policy or failure transport;
- a deploy races with traffic, shows 500s, or serves stale container/templates;
- cache clear/warmup, `APP_ENV`, `APP_DEBUG` or `composer dump-env` behavior is in question;
- console commands, scheduler tasks or cron jobs are involved;
- health checks, logging or rollback need a plan.

Version anchor, verified 2026-12-08: Symfony 8.2.0 is stable and requires PHP 8.4.0; Symfony 7.4.25 is the LTS and requires PHP 8.2.0. Messenger worker options (for example `--fetch-size`, `--concurrency`, `--stop-when-empty`, regex transport names) were added across 8.1 and 8.2; confirm the installed minor before using them.

## When not to use

- **Service wiring, bundles, routes, Messenger bus topology**: use `symfony-architecture`.
- **Doctrine mapping, transactions, voters or authentication**: use `symfony-data-security`.
- **Broad, unclear Symfony work**: start at `symfony`.
- **PHP-FPM pool sizing, OPcache, JIT, ini settings**: use `php-runtime`; this skill only covers the Symfony-side interaction.
- **Platform, CI/CD, containers or release strategy**: use `devops`, `devops-deployment`, `devops-release`, `devops-environments`.
- **Incident response or rollback procedure**: use `reliability-incident-response`, `reliability-rollback`.
- **Log/metric/trace design**: use `observability`, `observability-logging`, `observability-metrics`.
- **A Laravel project**: use `laravel-background`, `laravel-frontend-deploy`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | `php bin/console --version`, `php -v`, `composer.lock` for `symfony/framework-bundle`, `symfony/messenger`, `symfony/scheduler` |
| Messenger | `config/packages/messenger.yaml`: buses, transports/DSNs, routing, retry_strategy, failure_transport; `php bin/console debug:messenger` |
| Workers | Supervisor/systemd config, restart policy, `--time-limit`/`--memory-limit`/`--limit`, user, concurrency |
| Scheduler | `#[AsSchedule]` providers, `scheduler_*` transport, lock store, cron entry |
| Commands | `src/Command`, `#[AsCommand]`, exit codes, `--no-interaction` usage |
| Environment | `.env`, `.env.<env>`, `APP_ENV`, `APP_DEBUG`, `composer dump-env` usage, secrets vault and decryption key |
| Cache | `config/packages/cache.yaml`, `cache.app` adapter, `prefix_seed`, whether deploy warms in the release dir |
| Deploy script | Build steps, migrations, asset compile, symlink switch, worker restart, smoke test |
| Runtime | PHP-FPM pool, web server, reverse proxy, opcache settings (defer detail to `php-runtime`) |
| Observability | Log destination and format, health endpoint, queue depth and worker count monitoring |

```bash
php bin/console about
php bin/console debug:messenger
php bin/console debug:config framework messenger
php bin/console debug:config framework cache
php bin/console list scheduler
php bin/console debug:container messenger.transport.async
```

If the broker, database or PHP binary is unavailable, say so and do not claim a worker or deploy drill ran.

## Workflow

1. **Discover.** Record versions, `messenger.yaml`, routed messages, transports, worker supervision, deploy script and `APP_ENV` values.
2. **Trace a message.** Follow dispatch → bus/middleware → transport → consumer → handler; note serialization, retry and failure behavior at each hop.
3. **Fix routing and guarantees.** Every message gets an explicit transport, a retry policy and a failure transport. Remove accidental `sync` routing outside dev/test.
4. **Harden the worker.** Choose time/memory/limit, a restart policy, graceful drain on deploy, and a queue-depth alert.
5. **Make deployment atomic.** Build cache and assets in the new release, run migrations in the documented order, then switch the symlink, then restart workers.
6. **Verify.** Dispatch a real message and watch it consumed; force a handler failure and confirm it lands in the failure transport; warm the cache; run the test suite and a smoke test in the target environment.
7. **Report.** State transports, retry/failure settings, worker command, deploy ordering, failure-drill evidence and residual risk.

### Worker command shape

```bash
php bin/console messenger:consume async_priority_high async_priority_low \
  --time-limit=3600 --memory-limit=256M --limit=500 -vv
```

Supervise with Supervisor or systemd so the process restarts. Use `--keepalive` for long handlers on transports that can redeliver an unacknowledged message. On deploy, run `messenger:stop-workers` after the new code is on disk and the cache is warm, then let the supervisor restart workers.

### Failure transport lifecycle

```bash
php bin/console messenger:failed:show
php bin/console messenger:failed:show <id> -vv
php bin/console messenger:failed:retry <id>
php bin/console messenger:failed:remove <id>
```

Replay only after understanding *why* it failed and confirming the handler is idempotent. `retry` and `remove` mutate production state.

### Cache and environment

- `cache.system` holds code-derived data and must be warmed at deploy.
- `cache.app` holds shared application data; use Redis or similar across hosts.
- Set a fixed `framework.cache.prefix_seed` so release-directory deploys reuse the cache namespace.
- `composer dump-env prod` writes `.env.local.php` so dotenv is not parsed per request.
- Clear and warm for `prod` with `APP_ENV=prod APP_DEBUG=0`, in the new release, before switching traffic.

### Deployment sequence

1. `composer install --no-dev --optimize-autoloader`
2. Configure env and secrets; keep `APP_SECRET` stable.
3. Compile assets (`importmap:install` + `asset-map:compile` for AssetMapper, or Encore).
4. Warm cache in the release directory.
5. Run migrations (`doctrine:migrations:migrate --no-interaction`) with a reviewed, reversible plan.
6. Switch the symlink atomically.
7. `messenger:stop-workers`; supervisor restarts workers on new code.
8. Smoke test routes, a worker message and `/health`.

### Health checks and logging

- Separate liveness (process up) from readiness (database/cache/broker reachable) with short timeouts; never put a flaky dependency in liveness.
- `/health` should return quickly and not leak versions or secrets to anonymous callers.
- Log to stdout/files with a correlation id; aggregate externally. In workers, include the message id. Never log credentials, tokens or full payloads with personal data.
- Alert on queue depth, failed-message count, worker restarts and deploy error rate.

## Correctness, security and operations

**Correctness.** A message class is a contract: adding an optional constructor argument keeps old queued payloads deserializable; removing or renaming one can break in-flight messages. The default Messenger serializer is PHP `serialize`; the Symfony serializer is opt-in and needs version-tolerant messages. Routing precedence: config files override `#[AsMessage]` attributes. Unrouted messages run synchronously.

**Security.** `messenger:failed:retry` and `remove`, `doctrine:migrations:migrate`, and cache clears are production mutations requiring inspection and approval. Never print secret values from `debug:container`. Workers run with an application identity: limit their privileges. A failed message may contain sensitive payloads; handle the failure transport as data at rest.

**Operations.** At-least-once delivery means handlers can run twice: use idempotency keys and deduplication. Two scheduler workers can run the same job: use a lock store and one scheduler instance. A long migration locks tables. `cache:clear` in the live directory during traffic is the classic deploy race.

**Version-dependent advice.** Symfony 8.x requires PHP 8.4 and removes APIs deprecated through 7.x; 7.4 LTS supports PHP 8.2. Messenger command options and Scheduler attributes differ across minors. Verify against the installed version and `UPGRADE-*.md`.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Unconsumed queue | Queue depth grows; no consumer process | Supervised worker; alert on depth and consumer count |
| Infinite retry | Attempt count climbs; queue starves | Bounded `max_retries`, failure transport, permanent-failure exception; replay after fix |
| Duplicate side effects | Redelivery repeats a charge or email | Idempotency key + dedup store; make handlers idempotent |
| Deploy/cache race | 500s during release; mixed container | Warm cache in the new release; atomic switch; rollback artifact |
| Scheduler overlap | Duplicate job logs | Lock store; single scheduler instance |
| Message contract break | Old queued payload fails to deserialize after deploy | Backward-compatible message changes; drain or version the class |
| Worker memory growth | RSS climbs until OOM | `--memory-limit`/`--limit`; supervisor restarts |
| Secrets in logs | Token/password appears in log output | Scrub logging, rotate the secret, fix the call site |

Detailed catalogue: [failure modes](references/failure-modes.md).

## Verification and completion criteria

```bash
php bin/console debug:messenger
php bin/console messenger:consume <transport> --time-limit=60 -vv   # in a safe environment
php bin/console cache:warmup --env=prod
php bin/console doctrine:migrations:status
php bin/phpunit tests/<area>
php bin/console about
```

Task-specific evidence:

- dispatch a message and observe it consumed (worker log + handler effect);
- force a handler failure and confirm it appears in `messenger:failed:show`;
- a deploy rehearsal in a staging release showing warm cache and zero 500s during switch;
- a rollback rehearsal or documented rollback step;
- queue-depth and worker-count monitoring in place;
- the exact environment, transport and worker command used.

Complete when:

- Symfony, PHP, Messenger and transport versions are recorded;
- transports, routing, retry and failure transport are explicit;
- worker supervision and restart-on-deploy are defined and observed;
- cache and migration ordering is documented and rehearsed where possible;
- delivery semantics and idempotency are stated (never claim exactly-once);
- checks that ran are reported with results, and unrun drills are labeled.

## Related first-party skills

Load only what the task needs; family links are advisory, not transitive.

- `symfony` — family entry point for broad work.
- `symfony-architecture` — bus topology, tags, container wiring.
- `symfony-data-security` — Doctrine mapping, transactions, policy.
- `php-runtime` — PHP-FPM, OPcache, JIT, ini, process limits.
- `backend`, `backend-background-work`, `backend-resilience` — generic service and queue patterns.
- `database`, `database-migrations` — migration mechanics and engine behavior.
- `devops`, `devops-deployment`, `devops-release`, `devops-environments` — platform and release.
- `reliability-incident-response`, `reliability-rollback` — live failure and rollback.
- `observability`, `observability-logging`, `observability-metrics` — telemetry around the app and workers.
- `testing`, `testing-integration` — test strategy for kernel and worker tests.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies, and nothing is installed, copied or bundled. First-party fallback: this skill, `symfony` and the selected sibling.

## Sources

- Symfony, *Messenger* (transports, routing, workers, retry, failure transport, `messenger:consume`, `messenger:stop-workers`, supervisor/systemd, deployment notes). https://symfony.com/doc/current/messenger.html — accessed 2026-12-08.
- Symfony, *Cache* (`cache.app`/`cache.system`, pools, `prefix_seed`). https://symfony.com/doc/current/cache.html — accessed 2026-12-08.
- Symfony, *Deployment* (vendors, `dump-env`, cache clear/warmup, assets, migrations, `APP_SECRET`). https://symfony.com/doc/current/deployment.html — accessed 2026-12-08.
- Symfony, *Console* (`#[AsCommand]`, exit codes, `APP_ENV`/`APP_DEBUG`).
  https://symfony.com/doc/current/console.html — accessed 2026-12-08.
- Symfony, *Releases* (8.2.0 requires PHP 8.4.0; 7.4.25 requires PHP 8.2.0). https://symfony.com/releases — accessed 2026-12-08.
- PHP, *Supported Versions*. https://www.php.net/supported-versions.php — accessed 2026-12-08.

Dated register: [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Messenger workers](references/messenger-workers.md) | Designing transports, routing, retries, failure handling, supervision and the scheduler |
| [Deployment and runtime](references/deployment-and-runtime.md) | Cache warmup, environment, release ordering, PHP-FPM interaction, health and logging |
| [Failure modes](references/failure-modes.md) | Diagnosing backlog, retry storms, duplicates, deploy races or memory growth |
| [Sources](references/sources.md) | Confirming version, page or date behind a claim |
