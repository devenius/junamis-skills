# Queues, connections and drivers

## When to load this reference

Load when choosing or debugging the queue backend, when delivery semantics matter, or when setting up workers.

## Connections versus queues

`config/queue.php` has a `connections` array (the backend: database, redis, sqs, beanstalkd, sync, null) and each connection names a default `queue`. A single connection can host many named queues (`default`, `emails`, `high`). Workers pick which queues to consume and in what priority:

```bash
php artisan queue:work --queue=high,default
```

Jobs choose their destination with `->onQueue('emails')` and `->onConnection('sqs')`. Keep the naming meaningful; a queue is an operational lever (scaling, isolation, priority).

## Delivery semantics

Laravel queues are **at-least-once**. A job can run more than once when:

- a worker crashes after the side effect but before deleting the job;
- the job exceeds `retry_after` and a second worker reserves it while the first runs;
- the job is intentionally retried after failure.

There is no exactly-once mode. Duplicate safety belongs in the job (see [jobs and retries](jobs-and-retries.md)).

## Driver comparison

| Driver | Strengths | Constraints |
|---|---|---|
| `database` | No new infra, transactional with your data, easy to inspect | Polling load; needs `jobs`, `job_batches`, `failed_jobs` tables; not built for very high throughput |
| `redis` | Fast, required for Horizon, good for high throughput | Separate Redis key prefix per app or instances consume each other's jobs; Redis Cluster queue names need hash tags |
| `sqs` | Managed, elastic, integrates with AWS dead-letter queues | Message size limit (Laravel offers overflow storage), visibility timeout interacts with `retry_after`, needs `aws/aws-sdk-php` |
| `beanstalkd` | Simple and fast | Needs `pda/pheanstalk`; less common |
| `sync` | Runs inline in dev/test | Hides asynchronous failures; never production |
| `null` | Discards | Never production |

Database driver setup: the default app ships a jobs migration; otherwise `php artisan make:queue-table` then `php artisan migrate`.

## `retry_after` and timeout

`retry_after` is how long the queue waits before assuming a reserved job died and hands it to another worker. It must be **longer** than the longest legitimate job runtime, and the worker `--timeout` must be **shorter** than `retry_after` (a few seconds of margin). If not, a slow job runs twice.

```php
'redis' => [
    'driver' => 'redis',
    'connection' => 'default',
    'queue' => env('REDIS_QUEUE', 'default'),
    'retry_after' => 90,
    'block_for' => 5,
    'after_commit' => false,
],
```

## Worker commands

```bash
php artisan queue:work            # long-lived; recommended for production
php artisan queue:listen         # reloads code per job; development
php artisan queue:work --tries=3 --timeout=60 --max-time=3600 --max-jobs=1000
php artisan queue:restart        # graceful: current job finishes, worker exits
```

`queue:work` holds code in memory; it does not pick up code changes until restarted. `--max-time`/`--max-jobs` bound a worker's lifetime to limit memory leaks, with Supervisor restarting it.

## Signals and graceful shutdown

On `SIGTERM`, `SIGQUIT` or `SIGINT`, a worker finishes the current job before exiting. Supervisor's `stopwaitsecs` must exceed the longest job or it will kill the job mid-flight. During deploy, send `queue:restart` so workers exit cleanly and start on new code.

## Supervisor

Supervisor keeps `queue:work` alive. A minimal program sets `command`, `numprocs`, `autostart`, `autorestart`, `stopwaitsecs`. Run `supervisorctl reread`, `update`, then `start`. On systems without Supervisor, the container orchestrator or a systemd unit plays this role.

## Inspecting and clearing

```bash
php artisan queue:monitor redis:default --max=100
php artisan queue:pause
php artisan queue:resume
php artisan queue:clear redis --queue=emails
```

`queue:clear` deletes pending jobs; treat it as destructive and confirm the queue and environment first.
