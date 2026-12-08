---
name: rails-operations
description: "Use for running Rails in production: Puma workers and threads, Active Job with Sidekiq, Solid Queue or Good Job, caching and cache keys, the importmap/Propshaft asset pipeline, environment configuration and credentials, health checks, containers, migrations during deploy, zero-downtime rollout and rollback. Covers the Rails release contract; it does not own application structure, data-layer design or platform orchestration."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: rails
  category: backend
  kind: capability
---

# Rails operations

## Purpose and activation

A Rails app can pass its test suite and still fail in production for operational reasons: the default `:async` job adapter drops work on restart, a fragment cache key omits the tenant, a migration locks a table while old workers run, or assets are precompiled into one release and served from another. This skill owns the release contract: processes, jobs, cache, assets, configuration, migrations and verification.

The outcome is a release whose jobs, cache and migrations are safe to run repeatedly, with a documented rollback.

Activate when:

- jobs disappear after a deploy or have no retry;
- cached pages or fragments are stale, cross-tenant or invalid after a deploy;
- Puma workers, threads or database pools are mis-sized;
- assets 404 or serve old JavaScript after a release;
- environment configuration, credentials or `SECRET_KEY_BASE` differ between hosts;
- a migration must run during a rolling deploy;
- a health check, container entrypoint or release command needs design;
- a rollback plan is missing.

Do not activate for controller/model structure (`rails-architecture`), query or migration internals (`rails-data`), or auth policy (`rails-security`).

Version anchor, verified on 2026-12-08: Rails 8.1.4.1 is the current stable line (2026-11-04), requiring Ruby `>= 3.2.0`; Ruby 4.0.10 is the latest stable Ruby (2026-11-18) and Bundler 4.1.1 the latest Bundler (2026-11-25). Rails 8.1 guides document Propshaft, importmap, Solid Queue/Cache/Cable, Kamal and Thruster defaults. A Rails 7.x app may use Sprockets, Sidekiq and a completely different deploy; discover before advising.

## When not to use

- **Application structure, service boundaries or concerns**: use `rails-architecture`.
- **Active Record modelling, migrations shorthand, locking or transactions**: use `rails-data` for the data design; this skill owns deploy sequencing.
- **Authentication, authorization, CSRF, parameters, sessions or uploads**: use `rails-security`.
- **Broad Rails discovery**: use `rails`.
- **Kubernetes manifests, cloud topology, CI pipeline design or container image build**: use `kubernetes`, `devops`, `devops-deployment`, `docker` or `docker-images`; Rails owns the release commands.
- **Queue reliability theory or incident response**: use `message-queues-consumers` (planned), `reliability-incident-response` or `reliability-rollback`.
- **Frontend bundling beyond the Rails asset contract**: use `vite-configuration` or `frontend-*`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | Rails, Ruby, Bundler, Puma, queue adapter, cache store from `Gemfile.lock` |
| Processes | `Procfile`, `config/puma.rb`, `bin/jobs`, `config/sidekiq.yml`, `docker-compose`, Kamal config |
| Job adapter | `Rails.application.config.active_job.queue_adapter` per environment |
| Cache store | `Rails.application.config.cache_store` per environment; namespace/version |
| Assets | Propshaft or Sprockets; importmap/jsbundling/Vite; `public/assets`; manifest path |
| Configuration | `config/environments/production.rb`, initializers, credentials keys, ENV used at boot |
| Database | `database.yml`, pool size, multiple databases (queue/cache/cable), migration state |
| Deploy | Release command order, migration runner, web/worker restart, health endpoint, rollback command |
| Tests | Exact test command, system-test setup, CI database service, parallel workers |
| Acceptance | A booted app, a durable job through a restart, a cache invalidation, a migration on a copy |

```bash
bin/rails about
bin/rails runner 'puts Rails.application.config.active_job.queue_adapter; puts Rails.application.config.cache_store'
bin/rails db:migrate:status
rg -n "queue_adapter|cache_store|workers|threads|preload_app|assets|health" config Procfile* docker* 2>/dev/null
```

## Workflow

1. **Discover.** Record versions, adapters, process list, deploy scripts and CI. Do not assume current defaults.
2. **Map the release.** Write the ordered commands: build, migrate, assets, web restart, worker restart, smoke check. Mark which run once and which per host.
3. **Validate jobs.** Enqueue a representative job in a production-like process, restart the worker, confirm durability, retry and graceful shutdown. Confirm arguments are serializable.
4. **Validate caching.** Write, read, update and expire an entry; confirm the key changes with the record and that a deploy cannot serve an incompatible payload.
5. **Sequence migrations.** Inspect pending migrations, confirm old code can run against the new schema, back up before anything destructive, and use a single migration runner.
6. **Run the suite.** Use the project's documented command with the CI database. Separate unit, request, system and job tests; record failures rather than masking them.
7. **Boot and verify.** Start the built artifact, hit the health endpoint, exercise one job and one cached page, request one asset.
8. **Report.** State versions, commands run, observed results, rollback path and what was not exercised.

## Process model

| Process | Role | Sizing inputs |
|---|---|---|
| Web (Puma) | HTTP requests | Workers × threads vs CPU and DB pool |
| Worker (Sidekiq/Solid Queue/Good Job) | Background jobs | Concurrency vs DB connections and external rate limits |
| Jobs supervisor | `bin/jobs` for Solid Queue | Runs in-process or as its own service |
| Cache/session store | Redis/Memcached/Solid Cache | Memory policy, eviction, persistence |
| Release task | Migrate/assets | Runs once, exits |

- Puma workers are processes; threads share one process. `RAILS_MAX_THREADS` typically sizes both the thread pool and the default database pool, so a mismatch causes checkout timeouts.
- Do not preload the app in a way that shares a database connection across forked workers without reconnecting; `preload_app!` needs `on_worker_boot` reconnection where required.
- Jobs need a durable adapter in production; `:async` is in-process memory and `:inline` runs in the request.
- Graceful shutdown: stop accepting, finish in-flight jobs within a timeout, requeue the rest.

## Jobs

```ruby
class ChargeOrderJob < ApplicationJob
  queue_as :payments
  retry_on Payments::TransientError, wait: :polynomially_longer, attempts: 5
  discard_on ActiveJob::DeserializationError

  def perform(order)   # Global ID / scalar, not a raw IO
    order.charge!
  end
end
```

- Pass Global IDs or scalar IDs, never `$!`, files or unsaved objects.
- Make `perform` idempotent: retries and duplicates are normal.
- `retry_on`/`discard_on` must match real exception classes; a generic rescue hides bugs.
- Enqueue after commit (`after_commit`) or use an outbox.
- Configure the dead set/discard retention and alert on it.
- Uniqueness is adapter-specific (Sidekiq Enterprise, `sidekiq-unique-jobs`, Good Job's options, Solid Queue's limits); do not assume it.

## Caching

```ruby
Rails.cache.fetch(["prices", tenant.id, product.cache_key_with_version], expires_in: 5.minutes) do
  product.current_price
end
```

- Include tenant, locale and a version in the key; a missing component is a data-leak bug.
- `cache_key_with_version` changes on `updated_at`; `touch` forces invalidation after a related change.
- `race_condition_ttl` avoids a thundering herd but can serve stale data; choose deliberately.
- Do not clear a shared cache store on deploy. Version the namespace or key instead.
- Verify the store and eviction policy: a memory store in each worker is not shared.

## Assets

- Rails 8 uses Propshaft plus importmap by default; Sprockets and Node bundlers remain valid in older or custom apps.
- `bin/rails assets:precompile` writes digested files and a manifest into `public/assets`; every web worker must serve the same manifest as the release.
- Keep precompiled assets per release; deleting them while old workers run causes 404s.
- Set long cache headers for digested assets and no-cache for HTML.
- `config.assets.version` participates in digests; changing it invalidates everything.

## Configuration and credentials

- `RAILS_MASTER_KEY` (or `config/master.key`) decrypts credentials; `SECRET_KEY_BASE` signs cookies and sessions.
- Fail fast at boot for required values; a missing key should stop the release, not surface on the first request.
- Do not bake credentials into an image. Inject them at runtime.
- `RAILS_ENV=production` must be explicit in containers; a missing value silently boots development.
- `config.force_ssl`, `config.hosts` and proxy headers must match the actual edge.

## Deployment, zero downtime and rollback

| Phase | Action | Compatibility requirement |
|---|---|---|
| Build | Install gems, precompile assets | Immutable artifact |
| Migrate | Expand-only migration | Old code still works |
| Start new | Boot new web/worker | New code works on new schema |
| Drain old | Stop accepting, finish requests/jobs | Graceful shutdown |
| Backfill | Background job | Both versions |
| Contract | Next release | Old code gone |

- Run migrations from exactly one release task with a database lock; two hosts racing is a classic incident.
- Expand/contract keeps old and new code compatible during the overlap.
- Rollback code first and only revert a migration if it is reversible and no new data depends on it; otherwise forward-fix. Keep the previous asset manifest and container image.
- Health: a liveness check should not depend on a non-critical service; readiness should check the database and queue if the app cannot serve without them.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| `:async` adapter in production | Print adapter; jobs gone after restart | Durable adapter + restart test |
| Non-serializable argument | Job fails after deploy | Global ID/scalar; version-tolerant job |
| Cache key collision/tenant leak | Two tenants read the same entry | Add tenant/version; invalidate; treat as security |
| Migration lock / two runners | Deploy stalls; advisory lock error | Single runner; concurrent/expand path |
| Asset manifest mismatch | 404 or old JS | Rebuild; share per release |
| Pool timeout | `ConnectionTimeoutError` | Size pool to threads; find leaked connections |
| Worker OOM | Restart loop | Bound concurrency and batch size |
| Credentials missing | Boot error | Inject from secret store |
| Stale code after rollback | Old image, new schema | Forward-fix or compatible rollback |
| Cache cleared on deploy | Stampede and stale reads | Version namespace instead |

## Verification and completion criteria

```bash
bin/rails test
bin/rails db:migrate:status
bin/rails assets:precompile
curl -fsS http://localhost:3000/up   # confirm the actual health path in config/routes.rb
```

Add task-specific evidence: job enqueued → worker restarted → job executed once; cache written → record updated → key changed; migration up/down on a copy; asset request returns 200 with the expected digest.

Complete when:

- versions and adapters are recorded;
- the release command order is written and justified;
- job durability, cache invalidation and migration compatibility are each demonstrated or marked unverified;
- rollback is described and feasible;
- tests that ran are reported with output, and what was not exercised is listed.

## Related first-party skills

- `rails` — family entry and discovery.
- `rails-architecture`, `rails-data`, `rails-security` — structure, data design and trust boundaries.
- `devops`, `devops-deployment`, `docker`, `docker-images`, `kubernetes`, `cloud-reliability` — platform and rollout.
- `database`, `database-migrations`, `database-transactions` — schema and engine behavior.
- `authentication`, `authentication-sessions`, `security-secrets` — credentials and session policy.
- `testing`, `testing-integration`, `backend-testing` — test strategy.
- `observability`, `observability-logging`, `observability-metrics` — logs, metrics and alerts.
- `reliability-incident-response`, `reliability-rollback` — live failure and rollback.
- `message-queues-consumers` (planned) and `ruby` (planned) — queue theory and language; record the gap.

## External recommendations

None. No verified external skill in `catalog/external-skills.yaml` applies to Rails operations; official Rails, Puma and adapter documentation plus the first-party skills above are the fallback. Nothing is installed or bundled.

## Sources

- Rails Guides, *Active Job Basics*, *Caching with Rails*, *Asset Pipeline*, *Configuring Rails Applications*, *Testing Rails Applications*, *Command Line Tools* (Rails 8.1.0 guide set). https://guides.rubyonrails.org/ — accessed 2026-12-08.
- Rails API documentation. https://api.rubyonrails.org/ — consulted 2026-12-08.
- RubyGems, `rails` 8.1.4.1 (2026-11-04, Ruby `>= 3.2.0`). https://rubygems.org/gems/rails — accessed 2026-12-08.
- Ruby releases, Ruby 4.0.10 (2026-11-18). https://www.ruby-lang.org/en/downloads/releases/ — accessed 2026-12-08.
- RubyGems, `bundler` 4.1.1 (2026-11-25). https://rubygems.org/gems/bundler — accessed 2026-12-08.

Dated register: [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Jobs and queues](references/jobs-and-queues.md) | Choosing an adapter, designing idempotent jobs, sizing workers or handling retries |
| [Caching and assets](references/caching-and-assets.md) | Designing cache keys, diagnosing stale data or fixing asset manifest problems |
| [Deployment and migrations](references/deployment-and-migrations.md) | Writing the release sequence, doing zero-downtime changes or planning rollback |
| [Failure modes](references/failure-modes.md) | A production symptom needs a cause and a safe recovery |
| [Sources](references/sources.md) | Confirming the exact version, guide or date behind a claim |
