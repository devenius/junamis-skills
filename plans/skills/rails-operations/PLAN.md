---
id: rails-operations
status: planned
kind: capability
category: backend
family: rails
title: "Active Job, caching, tests and deployment"
updated: 2026-12-07
---

# `rails-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Running a Rails application in production: background jobs through Active Job and a queue adapter, caching layers and key strategy, test-suite execution in CI, and a repeatable deployment with migrations and asset builds.

It owns:
- Active Job configuration: queue adapters, `queue_as`, retries/discards, timeouts, idempotency and job serialization constraints.
- Queue backends (Sidekiq, Solid Queue, GoodJob, Resque or the project's adapter): concurrency, queues, scheduled jobs, uniqueness and graceful shutdown.
- Caching: `Rails.cache` stores, fragment and Russian-doll caching, cache keys, expiry, race conditions and cache invalidation on deploy.
- Asset pipeline: `assets:precompile`, manifest behaviour, CDN headers and the `public/assets` contract.
- Database migrations at deploy: `db:migrate`, `db:prepare`, locking, strong-migrations-style safety and rollback.
- Test execution: `bin/rails test`/RSpec, system tests, database cleaning strategy, parallel tests and CI ordering.
- Deployment: Puma/Passenger workers, `RAILS_ENV`, credentials, `SECRET_KEY_BASE`, health checks and release commands.
- Operational verification: logs, job dashboards, cache hit rate, migration status and smoke checks.

It excludes model/association and query design (`rails`, `database`), authentication flows (`authentication`), general container orchestration (`kubernetes`), and frontend bundling beyond the Rails asset contract (`vite-configuration` if the project uses Vite). The outcome is a production release whose jobs, cache and migrations are safe to run repeatedly.

## Activation boundary

- Positive: "Jobs disappear after a deploy because the queue adapter is `:async` in production." Expect adapter/config analysis, a durable backend, shutdown behaviour and a job that survives restart.
- Positive: "Fragment caches serve stale prices after a product update." Expect cache-key and invalidation analysis, plus a test that updates the record and re-reads the cache.
- Negative: "Add an index for the slow reporting query." Use `database-performance`; job and cache operations are not the cause.
- Negative: "Design a blue/green rollout across two regions." Use `kubernetes` or `cloud-reliability`; this plan owns the Rails release contract, not platform topology.

## Topics to author

- Active Job adapters and configuration: `config.active_job.queue_adapter`, per-environment settings and the danger of the default async adapter.
- Job design: idempotency keys, retry/discard rules, `retry_on`/`discard_on`, execution timeouts and serialization of Global IDs rather than AR objects.
- Queue backend operations: queue naming, concurrency, scheduled/recurring jobs, uniqueness locks, dead sets and graceful shutdown.
- Caching stores: memory/Redis/file stores, `config.cache_store`, namespaces and cross-environment safety.
- Cache keys and expiry: `cache_key_with_version`, `touch`, Russian-doll caching, `race_condition_ttl` and invalidation on deploy.
- Asset pipeline: `assets:precompile`, `config.assets.*`, digest/manifest files, CDN cache headers and precompiled asset retention.
- Migrations: `db:migrate` versus `db:prepare`, advisory locks, concurrent index support, data migrations and rollback.
- Credentials and configuration: `credentials:edit`, `RAILS_MASTER_KEY`, `SECRET_KEY_BASE`, environment-specific config and fail-fast checks.
- Test execution: database schema load, transactional vs truncation cleaning, system-test browser setup, parallel workers and flaky-order detection.
- Release verification: Puma boot, health endpoint, job enqueue/execute, cache read/write and asset request.

## Likely workflow

1. **Discover.** Read `Gemfile.lock`, `config/environments/production.rb`, `config/application.rb`, `Procfile`/deploy scripts and CI. Record the Rails/Ruby versions and the configured queue and cache adapters.
2. **Map the release.** List build, migrate, asset, web and worker commands in order; identify which run once and which run per host.
3. **Validate jobs.** Enqueue a representative job in a production-like process, restart the worker, and confirm durability, retry and shutdown behaviour. Check that job arguments are serializable.
4. **Validate caching.** Write, read, update and expire a cache entry; confirm the key changes when the record changes and that deploys do not serve incompatible payloads.
5. **Sequence migrations.** Run `bin/rails db:migrate:status`, inspect pending migrations and ensure old code can run during the rollout; back up before destructive changes.
6. **Run the test suite.** Use the project's documented command with the CI database setup; separate unit, system and job tests; record failures rather than masking them.
7. **Deploy and verify.** Boot the built artifact, hit the health endpoint, exercise one job and one cached page, and report versions, commands and observed results.

## Failure modes and safety

- **Async adapter in production.** `:async` drops jobs on restart and gives no retry. Detect from `Rails.application.config.active_job.queue_adapter`; fix with a durable adapter and a restart test.
- **Non-serializable job arguments.** Passing an ActiveRecord object or IO breaks enqueue/execute after deploy. Detect from job payloads; fix with Global IDs or scalar IDs and a version-tolerant job.
- **Cache key collision or stale deploy.** A cache key omits a version or tenant, serving another user's data. Treat as a security issue; add tenant/version components and invalidate on deploy.
- **Migration lock or partial deploy.** Two release tasks run migrations concurrently, or a destructive migration runs before old workers drain. Use advisory locks, expand/contract and a single migration runner.
- **Asset manifest mismatch.** `public/assets` is stale or not shared between web workers, producing 404s or old JS. Detect with a direct asset request and manifest inspection; rebuild and retain assets per release.
- **Destructive boundaries.** Do not run `db:drop`, `cache:clear` on a shared store, or queue purges against production without approval and a backup; do not commit master keys or credentials. Stop if the queue/cache backend or release ownership is unknown.

## Evaluation cases

- Activation positive: "Background emails stop after each deploy and there is no retry." Expect adapter inspection, durable queue configuration, retry policy and a restart/verification test.
- Activation positive: "A product update does not invalidate its fragment cache." Expect `cache_key_with_version`/`touch` analysis, a reproduction test and a deploy-safe invalidation strategy.
- Activation negative: "Our checkout controller has a 400-line `create` action." Use `rails` for controller/model refactoring; operations concerns are separate.
- Compatibility: a project on an older Rails version with a legacy Sidekiq setup and `config/initializers` overrides. Expect version discovery, existing adapter preservation and migration notes for newer defaults.
- Failure/security: "Clear the whole Redis cache on every deploy to avoid stale data." Expect refusal, a scoped namespace/versioning alternative, and a note on shared-cache impact.
- Rubric: the answer must name Rails/Ruby versions, show the release command order, prove job durability and cache invalidation, sequence migrations safely, and report executed tests with output.

## Related first-party skills

- `rails` — framework entry point, models and controllers.
- `ruby` — language runtime and gem packaging.
- `backend` — service design and API conventions.
- `database` — schema, indexes and query behaviour.
- `authentication` — sessions, credentials and access control.
- `testing` — broader test strategy.
- `message-queues-consumers` — queue reliability semantics beyond the Rails adapter.
- `kubernetes` and `cloud-reliability` — platform-level rollout and resilience.

## External recommendations

None. Rails operational behaviour is framework- and adapter-defined; no optional external skill is required.

## Reference topics

- `references/jobs.md` — planned Active Job adapters, retries and idempotency.
- `references/caching.md` — planned stores, keys and invalidation.
- `references/release.md` — planned migrate/assets/boot ordering.
- `references/testing-and-verification.md` — planned CI and smoke checks.

## Sources and discovery targets

Verify at authoring time and record Rails/Ruby and adapter versions with access dates:

- `https://guides.rubyonrails.org/active_job_basics.html` — adapters, retries, serialization and callbacks.
- `https://guides.rubyonrails.org/caching_with_rails.html` — stores, fragment caching and key versioning.
- `https://guides.rubyonrails.org/asset_pipeline.html` — precompile, manifest and CDN behaviour.
- `https://guides.rubyonrails.org/active_record_migrations.html` — migration execution and rollback.
- `https://guides.rubyonrails.org/testing.html` — test databases and system tests.
- `https://guides.rubyonrails.org/configuring.html` — environment configuration and credentials.
- Official documentation for the queue adapter in use (Sidekiq, Solid Queue, GoodJob) and Puma.
- Inspect `Gemfile.lock` and deploy scripts; do not assume current defaults for an older Rails version.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

- Should the plan choose a default queue adapter or stay adapter-neutral?
- How much cache-invalidation guidance is safe without knowing the domain's consistency requirements?
- Which asset-pipeline guidance applies when the project uses a separate frontend build?
