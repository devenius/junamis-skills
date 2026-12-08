# Jobs and queues

Load this when jobs vanish, retry badly, or a worker needs sizing.

## Adapter choice

| Adapter | Backend | Use | Watch |
|---|---|---|---|
| `:async` | In-process thread pool | Development only | Lost on restart; no retry; never production |
| `:inline` | Runs in the request | Tests or a deliberate synchronous path | Latency and failure hit the user |
| `:test` | In-memory job list | Test assertions | Jobs do not run unless performed |
| `:sidekiq` | Redis | Mature, high throughput | Redis durability, memory policy, uniqueness is extra |
| `:solid_queue` | Database (Rails 8 default stack) | Fewer moving parts; DB-backed | Database load, polling, multiple databases |
| `:good_job` | PostgreSQL/MySQL/SQLite | DB-backed with a dashboard | Polling load, advisory locks |
| `:resque` | Redis | Legacy | Maintenance status |

Confirm the project's adapter per environment; the default in development is not the production setting.

```ruby
# config/environments/production.rb
config.active_job.queue_adapter = :solid_queue   # or :sidekiq, :good_job
```

## Job design

```ruby
class RecomputeInvoiceJob < ApplicationJob
  queue_as :billing
  retry_on ActiveRecord::Deadlocked, wait: 5.seconds, attempts: 5
  discard_on ActiveJob::DeserializationError

  def perform(invoice)
    invoice.recompute!
  end
end
```

- Arguments are serialized. Pass Global IDs or scalar IDs; never pass an unsaved record, an IO, a symbol-heavy structure or a class that may be renamed.
- Make `perform` idempotent: the same job can run twice after a retry, a shutdown requeue or a duplicate enqueue.
- `retry_on` only the exceptions that are transient; `discard_on` the ones that can never succeed. A bare `rescue` hides bugs.
- Set a timeout or bound the work; a job that runs for hours blocks the queue.
- Use `queue_as` with an explicit queue name and priority; do not rely on the default for critical work.
- `perform_later` after commit, or use an outbox. A job enqueued inside a transaction can see no row or a rolled-back row.
- For bulk enqueue, prefer `perform_all_later`. Batch APIs are adapter-specific (for example Good Job or Sidekiq Pro); confirm the adapter before relying on one.

## Retries, dead set and uniqueness

- Retries are bounded; after exhaustion the job lands in the dead set or is discarded depending on the adapter and configuration.
- Monitor the dead set and failed count; silent accumulation is an outage.
- Uniqueness is not a core Active Job feature. Sidekiq needs a plugin (or Enterprise), Good Job has options, Solid Queue has its own limits. Do not claim exactly-once.
- Scheduled/recurring jobs live in the adapter (Sidekiq cron/enterprise, Solid Queue recurring tasks, Good Job cron). Confirm the config file.

## Worker sizing

| Factor | Effect |
|---|---|
| Worker concurrency | Jobs in flight per process; each may hold a DB connection |
| Database pool | Must cover web threads + worker concurrency per process |
| External rate limits | API, mail, payment provider |
| Memory | Large jobs and threads multiply RSS |
| Shutdown timeout | Time to finish before requeue |

Start conservative, measure queue latency and DB pool usage, then raise concurrency. A worker with more concurrency than the pool gets checkout timeouts under load.

## Graceful shutdown

On deploy, the worker should stop fetching, finish in-flight jobs within a timeout, and requeue the rest. Verify with a slow job and a restart: the job either finishes once or is retried, never lost. Check the adapter's TERM handling and the platform's kill timeout; if the platform kills before the adapter's timeout, jobs are lost or duplicated.

## Verification

- Enqueue a job, restart the process, confirm it still runs.
- Force an exception and confirm the retry count and dead set.
- Confirm a rollback of the enqueueing transaction does not leave a job (or that the job is harmless if it does).
- Assert arguments serialize by inspecting the stored payload.
- Report the adapter version and what was not exercised.
