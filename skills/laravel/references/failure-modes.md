# Failure modes, diagnostics and recovery

## When to load this reference

Load when a Laravel symptom needs a cause, a detection command and a safe recovery path. Each entry states what to check before changing anything.

## Configuration and bootstrap

| Failure | Detection | Recovery | Evidence of fix |
|---|---|---|---|
| `env()` returns `null` after caching | `rg -n "env\(" app/ routes/ resources/`; reproduce with `config:cache` | Move reads into `config/*.php`, use `config()` elsewhere, rebuild | Failing test passes with cached config |
| Stale config after deploy | Behaviour matches an old `.env` | `php artisan config:cache` in the release step, then reload workers | `php artisan config:show <key>` matches expected |
| `APP_KEY` missing/changed | "No application encryption key" or undecryptable cookies | `php artisan key:generate` only for new apps; never rotate blindly on data-bearing apps | Sessions decrypt; old data still readable |
| Autoloader stale | `Target class does not exist` after deploy | `composer dump-autoload -o` | Class resolves |

## Routing and HTTP

| Failure | Detection | Recovery |
|---|---|---|
| Route not found in production | `route:list` differs from local | Clear and rebuild `route:cache`; remove closures |
| `route:cache` fails | Error naming the offending route | Convert closures to controller actions; make names unique |
| 419 on a form | Missing CSRF token | Add `@csrf`; verify the route is in the `web` group |
| 404 vs 403 confusion | Binding returns 404 for forbidden objects | Authenticate in middleware, authorize in policy, test both cases |
| Wrong route matched | Wildcard before literal | Reorder; constrain with `whereNumber`/`whereUuid` |

## Container and providers

| Failure | Detection | Recovery |
|---|---|---|
| Interface resolves to concrete | `app(Interface::class)` returns the wrong type | Register the binding in a provider that actually loads; clear cached config |
| Singleton holds request state | Cross-request leakage in tests or workers | Change lifetime to `scoped`; verify with two sequential requests |
| Provider side effects | Console commands or `config:cache` hit the database | Move work from `register()` to `boot()` or a lazy service |

## Data and writes

| Failure | Detection | Recovery |
|---|---|---|
| Mass assignment | Request sets a privileged attribute | Explicit `$fillable` or `validated()`; regression test |
| Lost transaction scope | Partial writes after an exception | Wrap in `DB::transaction(...)` in the service; test rollback |
| N+1 queries | Query log count grows with rows | Eager load; verify query count (owned by `laravel-data`/`database-performance`) |

## Background work

| Failure | Detection | Recovery |
|---|---|---|
| Jobs never run | Queue depth grows, no worker process | Supervise `queue:work`; check `failed_jobs` (`laravel-background`) |
| Duplicate side effects | Retried job charges or emails twice | Idempotency key or state guard before retries |
| Double processing | `--timeout` longer than `retry_after` | Make `retryAfter` exceed the job timeout |
| Scheduler not running | Scheduled tasks never fire | One cron entry running `schedule:run` every minute, or `schedule:work` |

## Security

| Failure | Detection | Recovery |
|---|---|---|
| Stored XSS | `{!! !!}` with user content | Escape by default; sanitise rich text |
| Debug exposure | `APP_DEBUG=true` on a shared environment | Turn it off, diagnose from logs; treat stack-trace leakage as an incident |
| Over-broad API response | Raw model returned | API resource with allow-listed fields |

## Reporting blocked work

If PHP or Composer is unavailable, say "not run" and give the exact command the user should run. If the Laravel version is unknown, stop before recommending skeleton-specific changes. Never claim a migration, queue or test ran when it did not.
