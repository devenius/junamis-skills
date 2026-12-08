# Deployment and migrations

Load this when writing the release sequence, doing a zero-downtime change or planning a rollback.

## Release command order

A minimal, repeatable sequence:

1. **Build** an immutable artifact: install gems (`bundle install --frozen`), compile assets, copy the app.
2. **Migrate** once, from exactly one task, with the database's migration lock. Expand-only.
3. **Restart** web and worker processes onto the new artifact.
4. **Drain** old processes gracefully (finish requests and jobs, then exit).
5. **Verify** the health endpoint, one job and one cached page.
6. **Backfill / contract** later, as a job or the next release.

Each step must be safe to repeat. A release that runs twice should not migrate twice destructively or duplicate assets.

## Zero-downtime compatibility

| Change | Old code + new schema | New code + old schema | Safe plan |
|---|---|---|---|
| Add nullable column | OK | OK (ignores it) | Expand now, use later |
| Add NOT NULL column | Fails insert | OK | Nullable + backfill + constraint |
| Rename column | Breaks | Breaks | Add new, dual-write, backfill, switch, drop |
| Drop column | Breaks reads | Breaks | Stop using, deploy, then drop |
| Add index | Locks writes if not concurrent | n/a | Concurrent index |
| Change type | Depends | Depends | New column + backfill + switch |
| Add foreign key | Locks/validates | n/a | Add with `validate: false`, validate separately if supported |

The rule: every release must work while the previous release is still serving. If it cannot, you need a maintenance window that someone explicitly approved.

## Migrations in the release

- One runner. Two release tasks racing migrations is an incident; use the platform's singleton or a database advisory lock.
- Back up before destructive or large changes, and state the restore path.
- `db:migrate` is not `db:prepare`: `prepare` creates/loads if absent and migrates otherwise; it can hide a missing database.
- `db:migrate:status` before and after; a `down` migration in production is a red flag.
- Never `db:reset`, `db:drop` or `schema:load` in a shared environment.
- Long backfills belong in jobs with progress, not in a migration held open across a deploy.

## Process configuration

```ruby
# config/puma.rb (shape, not a full file)
workers Integer(ENV.fetch("WEB_CONCURRENCY", 2))
threads_count = Integer(ENV.fetch("RAILS_MAX_THREADS", 5))
threads threads_count, threads_count
preload_app!
on_worker_boot { ActiveRecord::Base.establish_connection }
```

- Workers are processes; threads share one process. Total DB connections ≈ web processes × threads + workers × concurrency + a margin.
- `preload_app!` saves memory but requires reconnecting in `on_worker_boot` after fork.
- Set a shutdown timeout the platform will honour.
- Containers: `RAILS_ENV=production`, explicit `PORT`, a writable `tmp/` and `log/`, and no baked credentials.

## Health checks

- **Liveness**: the process is up. Do not check a non-critical dependency here; it turns an outage into a restart loop.
- **Readiness**: the app can serve (database reachable, migrations applied, queue reachable if required).
- The health route is in `config/routes.rb` (Rails generates one, commonly `/up`); confirm the actual path.
- A health check that returns 200 while the database is down is worse than none. A health check that restarts a healthy app under load is also worse than none.

## Rollback

| Situation | Action |
|---|---|
| New code is bad, schema is compatible | Redeploy the previous artifact; keep the schema |
| New code is bad, migration was additive | Roll back code; leave the column/index |
| Migration is bad and reversible, no new data | Roll back code first, then `db:rollback` on the copy with approval |
| Migration is irreversible or data was written | Forward-fix; do not pretend to roll back |
| Assets are stale | Restore the previous manifest with the previous artifact |

Keep the previous image, the previous asset manifest and the migration state. A rollback plan that says "revert the commit" is not a rollback plan for a deployed database.

## CI and tests

- Use the same database engine and version as production where possible; SQLite tests hide locking and constraint differences.
- Prepare the test database with the schema, not with the full migration history, unless migrating is itself under test.
- System tests need a browser and a running server; mark them separately.
- Parallel tests divide the database; check connection counts.
- Record the exact command and output.

## Verification

```bash
bin/rails db:migrate:status
bin/rails assets:precompile
curl -fsS "$APP_URL/up"
bin/rails runner 'puts Rails.application.config.active_job.queue_adapter'
```

Report versions, command order, observed results, rollback path and unexercised paths.
