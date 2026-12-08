---
name: laravel-background
description: "Use when Laravel work leaves the request: queue connections and drivers, job design, retries and backoff, idempotency under at-least-once delivery, unique and debounced jobs, failed-job handling and dead-letter replay, the task scheduler, Horizon, worker supervision and graceful restarts during deploys. Maps one job end to end (dispatch, delivery, retry, failure, replay), then verifies with a duplicate-delivery and failed-job observation rather than a dispatch assertion."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: laravel
  category: backend
  kind: capability
---

# Laravel background work

## Purpose and activation

Laravel's queue system is a unified API over several backends: database, Redis, Amazon SQS, Beanstalkd, plus `sync` and `null`. It is at-least-once by nature. A worker can pick up a job, crash after the side effect but before acknowledging it, and process it again. A `retry_after` shorter than the job's timeout causes a second worker to grab the same job. A deploy that leaves old workers running processes stale code. Most "queue bugs" are one of these, not a bug in the job.

The outcome is a job with a stated contract: what runs, how often it may run, what happens on failure, where failures are recorded, how they are replayed, and which process runs it.

Activate when:

- a job is dispatched but never processed, or processed twice;
- retries, backoff, timeouts or `maxExceptions` need to be chosen;
- a job is not idempotent but sits behind a retriable path;
- failed jobs accumulate and nobody knows how to replay or prune them;
- scheduled tasks do not fire, overlap, or run on every server;
- Horizon configuration, worker counts, balancing or graceful restart is the task;
- deploying new code while workers keep running old code.

Do not activate for synchronous work that must finish in the request, for schema/index design (`laravel-data`), for container wiring alone (`laravel-architecture`), or for generic message-queue theory (`backend-background-work`, `message-queues-consumers` planned).

Version anchor, checked 2026-12-08: Laravel 13 (13.45.0) requires PHP 8.3–8.5. Queue, scheduler and Horizon command names below are current for 13.x; confirm with `php artisan list` and `composer show laravel/framework laravel/horizon` on the installed versions.

## When not to use

- **The work is synchronous and must complete before the response**: keep it in the request; this skill is for deferred work.
- **Eloquent query shape, transactions or migrations**: `laravel-data`.
- **Container bindings, providers, route groups**: `laravel-architecture`.
- **Auth, policies, validation of untrusted payloads**: `laravel-security`.
- **Deployment topology, process supervision as infrastructure, containers**: `devops`/`devops-deployment`; this skill covers the Laravel-side worker contract.
- **Generic delivery guarantees, outbox, broker selection**: `backend-background-work`; `message-queues-consumers` is planned, so record the gap.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | `php artisan --version`, `composer show laravel/framework laravel/horizon`, `php -v` |
| Connection | `config/queue.php` default connection; per-connection driver, `queue`, `retry_after`, `after_commit` |
| Driver prerequisites | Database: `jobs`/`job_batches`/`failed_jobs` tables. Redis: connection and key prefix. SQS: credentials/region. |
| Jobs | `app/Jobs`, each job's `$tries`, `$backoff`, `$timeout`, `$maxExceptions`, `failed()`, `ShouldBeUnique`, middleware |
| Dispatch sites | `dispatch()`, `::dispatch()`, `Bus::batch`, chains, `onQueue`, `afterCommit` |
| Worker | How `queue:work` runs (Supervisor, Horizon, container), queue priority, `--tries`, `--timeout`, `--max-time` |
| Scheduler | Cron entry running `schedule:run`, or `schedule:work`; `routes/console.php` tasks; `onOneServer`, `withoutOverlapping` |
| Horizon | Present? `config/horizon.php` environments/supervisors, balance strategy, dashboard gate |
| Failed jobs | `failed_jobs` table, `queue:failed` output, retry/prune policy |
| Acceptance | A duplicate-delivery test, a forced-failure observation, or a worker restart check |

```bash
php artisan queue:failed
php artisan schedule:list
php artisan about
rg -n "dispatch\(|::dispatch|ShouldBeUnique|WithoutOverlapping|retryUntil|backoff" app/
rg -n "retry_after|after_commit|'driver'" config/queue.php
```

Stop and report if the queue connection or worker topology is unknown and the advice depends on it.

## Workflow

1. **State the outcome.** Which side effect must happen, how many times at most, and how it is observed.
2. **Inventory.** Complete the discovery table. Record the connection driver and the worker command actually used in production.
3. **Trace one job.** Follow dispatch → serialization → delivery → `handle()` → acknowledgement, and the failure branch → retry → `failed_jobs`. Mark every non-idempotent side effect.
4. **Define the contract.** Attempts, timeout, backoff, uniqueness, and what "already done" means.
5. **Make it safe before it is retryable.** Add an idempotency guard (unique key, state check, or `ShouldBeUnique`) before increasing retries.
6. **Choose the driver deliberately.** Database is simple and transactional; Redis is fast and needed for Horizon; SQS scales but has its own limits. Each has different visibility/`retry_after` semantics.
7. **Verify under failure.** Kill a job mid-flight, replay it, and prove one side effect. Confirm a failed job appears and can be replayed.
8. **Report.** State the connection, worker command, job contract, evidence and residual risk (what was not exercised, e.g. real SQS).

### Choosing the driver

| Driver | Use when | Watch |
|---|---|---|
| `database` | Small/medium volume, no extra infrastructure, transactional dispatch | Polling load on the DB; needs the jobs table |
| `redis` | Higher throughput, Horizon, fast retries | Separate key prefix per app; Redis Cluster needs hash tags |
| `sqs` | Managed, elastic scale on AWS | Payload size limit (overflow storage option), visibility timeout vs `retry_after`, its own dead-letter queue |
| `beanstalkd` | Simple fast queue without Redis | Less common; check client package |
| `sync` | Development and tests only | Runs inline; hides async failures |
| `null` | Discarding work | Never in production |

## Correctness, security and operations

- **At-least-once, not exactly-once.** Design for duplicate execution. `ShouldBeUnique` prevents duplicate in-flight jobs, not duplicate execution after a crash.
- **`retry_after` > job timeout.** If a job runs longer than `retry_after`, a second worker processes it while the first still runs. Set the timeout a few seconds shorter than `retry_after`.
- **Idempotency is explicit.** Use a unique constraint, a processed-marker, or a state transition guard. A lock alone is not idempotency.
- **Transactions and dispatch.** Dispatching inside a transaction can enqueue before the commit, so a worker reads stale state. Use `after_commit` / `afterCommit()` deliberately.
- **Serialize identifiers, not graphs.** Eloquent models serialize by key; relations come back fully loaded unless trimmed with `withoutRelations`. Re-constrain inside the job.
- **Payloads are code.** Validate job input; never trust a deserialized payload as already authorized. Jobs may carry tenant ids that must be re-checked.
- **Failed jobs are a data store.** They contain serialized payloads, possibly with sensitive data. Prune them and restrict access.
- **Graceful restart.** On deploy, run `php artisan queue:restart` (or `horizon:terminate`) so workers finish the current job and exit; Supervisor or Horizon restarts them on new code.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Worker not running | Queue depth grows; `failed_jobs` untouched | Supervise `queue:work`; check process manager |
| Double processing | Duplicate charges/mails; timeout near `retry_after` | Raise `retry_after`; lower timeout; add idempotency |
| Retry storm | Retry rate rises with error rate | Classify retryable errors; cap tries; backoff; `maxExceptions` |
| Poison job | Same job fails forever, blocks a queue | Fix payload, prune/forget, add validation |
| Lost after deploy | Old workers run old code; new jobs fail | `queue:restart`/`horizon:terminate` in the release step |
| Scheduler absent | Scheduled tasks never run | One cron entry with `schedule:run`, or `schedule:work` |
| Duplicate scheduled run | Task runs on every server | `onOneServer` with a shared cache driver |
| Overlap | Two instances of a long task | `withoutOverlapping` (cache lock) |
| Unhandled failure | Job vanishes with no record | Define `failed()`, keep the `failed_jobs` table |

The detailed catalogue is in [failure modes](references/failure-modes.md).

## Verification and completion criteria

```bash
php artisan queue:failed
php artisan queue:retry <id>
php artisan schedule:list
php artisan horizon:status          # if Horizon is installed
./vendor/bin/pint --test
php artisan test --filter=<JobTest>
```

Add task-specific evidence:

- a test dispatching the job, then running it twice, asserting one side effect (idempotency);
- a forced exception showing the job lands in `failed_jobs` with attempts and exception;
- a replay of a failed job showing the side effect completes correctly;
- a worker restart during deploy showing the old worker finishes the current job and exits.

Complete when the connection, worker command, job contract (tries/timeout/backoff/uniqueness), failure store, replay procedure and the evidence actually observed are all recorded, and unexercised drivers or topologies are listed as residual risk.

## Related first-party skills

- `laravel` — family entry, skeleton and discovery.
- `laravel-architecture` — the service boundary a job invokes.
- `laravel-data` — models, transactions and the data a job reads/writes.
- `laravel-security` — authorization re-checked inside the job.
- `backend-background-work` — delivery guarantees, outbox, idempotency concepts.
- `message-queues-consumers` (planned) — broker-level consumer design; record the gap.
- `database-transactions`, `observability-logging`, `devops-deployment`; `php` (planned).

## External recommendations

None. Laravel's queue, scheduling and Horizon documentation define the behaviour; no optional external skill is required. First-party fallback: this skill and its references.

## Sources

- Laravel, *Queues* (connections vs queues, drivers, unique/debounced jobs, workers, failed jobs, Supervisor). https://laravel.com/docs/13.x/queues — accessed 2026-12-08.
- Laravel, *Task Scheduling* (`routes/console.php`, `schedule:run`, `schedule:work`, `onOneServer`, `withoutOverlapping`). https://laravel.com/docs/13.x/scheduling — accessed 2026-12-08.
- Laravel, *Horizon* (Redis-only, `config/horizon.php`, supervisors, `horizon:terminate`). https://laravel.com/docs/13.x/horizon — accessed 2026-12-08.
- Laravel, *Release Notes* (Laravel 13 requires PHP 8.3). https://laravel.com/docs/13.x/releases — accessed 2026-12-08.
- PHP, *Supported Versions*. https://www.php.net/supported-versions.php — accessed 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Queues and drivers](references/queues-and-drivers.md) | Choosing a connection/driver, understanding delivery semantics and worker topology |
| [Jobs, retries and idempotency](references/jobs-and-retries.md) | Designing a job's attempts, timeout, backoff, uniqueness and duplicate-safe side effects |
| [Scheduling and Horizon](references/scheduling-and-horizon.md) | Configuring the scheduler, overlap/server locks, Horizon supervisors and graceful restarts |
| [Failure modes](references/failure-modes.md) | A background symptom needs a cause, a command and a recovery path |
| [Sources](references/sources.md) | Confirming the exact version, page or date behind a claim |
