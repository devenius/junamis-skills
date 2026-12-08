# Scheduling, Horizon and worker operations

## When to load this reference

Load when configuring the task scheduler, running it across multiple servers, or operating workers with Horizon or Supervisor during deploys.

## The scheduler

Define tasks in `routes/console.php` (or via `->withSchedule(...)` in `bootstrap/app.php`):

```php
use Illuminate\Support\Facades\Schedule;

Schedule::command('reports:generate')->dailyAt('02:00')->onOneServer();
Schedule::job(new Heartbeat)->everyFiveMinutes()->withoutOverlapping();
```

Run it in production with **one** cron entry:

```cron
* * * * * cd /path-to-project && php artisan schedule:run >> /dev/null 2>&1
```

Local development uses `php artisan schedule:work` (foreground, runs every minute). Inspect with `php artisan schedule:list`.

### Multi-server safety

If the scheduler runs on several servers, the same task fires several times unless you add `->onOneServer()`. That requires a shared cache using `database`, `memcached`, `dynamodb` or `redis`, and every server pointing at the same cache. A closure task must be given a `->name()` to participate.

### Overlap and background

- `->withoutOverlapping($minutes)` takes a cache lock so a slow run is not started twice; the default lock expires after 24 hours. Clear stuck locks with `schedule:clear-cache`.
- `->runInBackground()` lets long tasks run concurrently (only for `command` and `exec`).
- `->evenInMaintenanceMode()` overrides the default that schedules pause during maintenance.
- `schedule:pause` / `schedule:continue` temporarily stop the scheduler; `schedule:interrupt` stops an in-flight `schedule:run` during deploy when sub-minute tasks exist.

## Horizon

Horizon is a dashboard and code-driven worker configuration for **Redis** queues only (not Redis Cluster).

```bash
composer require laravel/horizon
php artisan horizon:install
php artisan horizon            # supervised by a process manager
php artisan horizon:status
php artisan horizon:terminate  # graceful restart after deploy
```

- Configure supervisors per environment in `config/horizon.php`: `connection`, `queue`, `balance` (`auto`, `simple`, `false`), `maxProcesses`, `minProcesses`, `tries`, `timeout`, `backoff`, `memory`, `maxJobs`, `maxTime`.
- `tries = 0` means unlimited attempts; pair it with job-level `$maxExceptions`.
- Horizon `timeout` must be greater than a job-level timeout and a few seconds below `retry_after`, or jobs run twice.
- The dashboard is gated by `viewHorizon` in `HorizonServiceProvider`; restrict it in non-local environments. Public access is an information-disclosure risk.
- Populate metrics by scheduling `horizon:snapshot` every five minutes.
- `horizon:pause` / `horizon:continue` (and per-supervisor variants) stop and resume processing.

Queue priorities are not enforced under `balance=auto`; use multiple supervisors when you need strict priority.

## Supervisor for plain workers

```ini
[program:laravel-worker]
process_name=%(program_name)s_%(process_num)02d
command=php /home/forge/app.com/artisan queue:work redis --sleep=3 --tries=3 --max-time=3600
autostart=true
autorestart=true
user=forge
numprocs=8
redirect_stderr=true
stdout_logfile=/home/forge/app.com/worker.log
stopwaitsecs=3600
```

`stopwaitsecs` must exceed the longest job, or Supervisor kills it mid-processing on restart.

## Deploy checklist for workers

1. Put the app in maintenance mode if the schema changes incompatibly.
2. Deploy code.
3. Run migrations (or a safe zero-downtime migration).
4. `php artisan queue:restart` (or `horizon:terminate`) so workers reload code after finishing their current job.
5. Ensure the process manager restarts them.
6. Verify with `queue:monitor`, `horizon:status`, and `queue:failed`.

Skipping step 4 is the most common cause of "the fix is deployed but the bug persists" for background work.

## Observability

Watch queue depth, wait time, failure rate and worker memory. `queue:monitor` and Horizon's metrics cover the queue; application logs with a correlation id cover each job. Alert on failed-job growth and on a stalled queue (depth rising, processed not).
