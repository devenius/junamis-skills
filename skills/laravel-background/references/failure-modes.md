# Failure modes, diagnostics and recovery

## When to load this reference

Load when a background-work symptom needs a cause, a command and a safe recovery. Confirm the queue connection and worker topology before acting.

## Nothing is processing

| Check | Command | Meaning |
|---|---|---|
| Is a worker running? | `ps aux \| rg "queue:work\|horizon"` | No process means no work |
| Queue depth | `php artisan queue:monitor redis:default --max=100` | Rising depth with no worker |
| Failed jobs | `php artisan queue:failed` | Jobs failing, not absent |
| Worker log | Supervisor / Horizon log | Crashes, memory, exceptions |
| Connection | `php artisan about` | Wrong driver, missing credentials |

Recovery: start/supervise the worker, fix credentials, then drain. Never "fix" a stalled queue by clearing it.

## Jobs run twice

Causes:

- `retry_after` shorter than the job runtime → a second worker reserves the job;
- worker killed by Supervisor `stopwaitsecs` mid-job → job retried;
- intentional retries after a partial side effect.

Recovery: set `retry_after` above the max runtime, `--timeout` below it, raise `stopwaitsecs`, and add an idempotency guard. Verify by running the job twice and asserting one side effect.

## Retry storm

Symptom: retry rate rises with the error rate; queue depth and latency climb together.

Recovery: classify retryable exceptions, cap `$tries`, add `backoff` with jitter, set `$maxExceptions`, and stop retrying permanent errors. Watch after the change; a retry policy without a budget amplifies an outage.

## Poison job blocks a queue

Symptom: one job keeps failing and, on a single-queue worker, delays everything behind it.

Recovery: inspect the exception in `failed_jobs`, fix the payload or code, then `queue:retry <id>` or `queue:forget <id>`. Add validation so the job fails fast and visibly next time.

## Failed-job store grows unbounded

`failed_jobs` holds serialized payloads, possibly with sensitive data.

```bash
php artisan queue:failed
php artisan queue:retry <id>
php artisan queue:retry all
php artisan queue:forget <id>
php artisan queue:flush --hours=48
php artisan queue:prune-failed --hours=48
```

Replay deliberately: a retry re-executes side effects. Prune on a schedule, restrict database access, and consider encrypting sensitive payloads (`ShouldBeEncrypted`).

## Timeouts and memory

Symptom: jobs killed at a fixed time or worker dies with memory exhaustion.

Recovery: lower per-job work or chunk it, set `--max-time`/`--max-jobs` so workers recycle, raise `memory_limit` only with justification, and ensure the timeout is below `retry_after`.

## Scheduler does not run

| Check | Command |
|---|---|
| Cron entry exists | `crontab -l` |
| Tasks listed | `php artisan schedule:list` |
| Scheduler paused | `schedule:continue` |
| Overlap lock stuck | `php artisan schedule:clear-cache` |

## Duplicate scheduled execution

Symptom: a report is generated once per server.

Recovery: add `->onOneServer()` and confirm a shared cache driver; name closure tasks. This is not the same as `withoutOverlapping` (which prevents concurrent runs on one or many servers).

## Deploy keeps old code running

Symptom: fix deployed, bug persists, worker still behaves old.

Recovery: `php artisan queue:restart` or `php artisan horizon:terminate` as a release step, with the process manager configured to restart.

## Safety boundaries

- `queue:clear`, `queue:flush` and `queue:forget` destroy work or records: confirm the queue, the environment and whether the data is replayable.
- Never run production credentials, data or traffic through tests.
- Do not retry an unknown failed job blindly if it performs payments or sends mail; inspect the payload first.
- If the queue connection or worker topology is unknown, stop and gather evidence rather than guessing.
