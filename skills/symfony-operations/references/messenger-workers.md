# Messenger workers, retries and the scheduler

Deep dive for `symfony-operations`. Worker options differ across Symfony minors; confirm with `php bin/console messenger:consume --help`.

## Transports

Configured under `framework.messenger.transports` with a DSN:

| DSN | Use when | Delivery notes |
|---|---|---|
| `sync://` | Development only | Handled in-process; no retry/failure transport unless enabled on the transport |
| `doctrine://default` | Low volume, no new infrastructure | Uses a database table; a worker is still required |
| `amqp://...` | Scale, broker already operated | At-least-once; redelivery on worker loss |
| `redis://...` | Fast, simple queue | Depends on configuration; at-least-once |
| `sqs://...` | AWS-managed | Visibility timeout and redelivery semantics matter |
| `in-memory://` | Tests | Not persistent; inspect sent messages in tests |

No transport provides exactly-once. Handlers must be idempotent.

## Routing

```yaml
framework:
    messenger:
        transports:
            async_priority_high: '%env(MESSENGER_TRANSPORT_DSN)%'
            async_priority_low: '%env(MESSENGER_TRANSPORT_DSN)%'
            failed: 'doctrine://default?queue_name=failed'
        routing:
            'App\Message\PaymentCaptured': async_priority_high
            'App\Message\NewsletterSend': async_priority_low
        failure_transport: failed
```

- Separate transports by latency and failure mode; one slow handler otherwise delays unrelated messages.
- A `'*'` rule forces everything async but also captures framework messages such as Symfony mail.
- Config files take precedence over `#[AsMessage]` attributes, which enables per-environment overrides.
- Unrouted messages are handled synchronously.

## Retry strategy

```yaml
transports:
    async_priority_high:
        dsn: '%env(MESSENGER_TRANSPORT_DSN)%'
        retry_strategy:
            max_retries: 3
            delay: 1000        # milliseconds
            multiplier: 2
            max_delay: 0       # 0 means no cap
```

- Distinguish transient (network, lock, deadlock) from permanent (invalid payload, business rule) failures.
- Throw an exception implementing `UnrecoverableExceptionInterface` (or the framework's permanent-failure marker) to skip retries for deterministic errors.
- Keep handlers idempotent: a retry re-runs the whole handler.

## Failure transport

- Exhausted messages move to the failure transport with error details.
- Inspect with `messenger:failed:show [id] -vv`.
- Replay with `messenger:failed:retry [id]` only after fixing the cause and confirming idempotency; `messenger:failed:remove [id]` discards them.
- Treat the failed table/queue as sensitive data at rest and retain it deliberately.

## Worker operation

```bash
php bin/console messenger:consume async_priority_high async_priority_low \
  --time-limit=3600 --memory-limit=256M --limit=500 --failure-limit=10 -vv
```

- `--time-limit` and `--memory-limit` bound a worker's life so the supervisor can recycle it before leaks accumulate.
- `--limit` bounds messages per process.
- `--failure-limit` stops a worker that keeps failing (for example the database is down) instead of spinning.
- `--keepalive` marks long-running messages as in progress on transports that would otherwise redeliver.
- `--stop-when-empty` drains then exits (useful in CI/deploy).
- `--concurrency` (8.2+) requires `amphp/parallel` and runs a pool of child processes.

Supervise with Supervisor or systemd; never run a bare worker in a shell for production.

```ini
[program:messenger]
command=php /var/www/app/bin/console messenger:consume async_priority_high --time-limit=3600 --memory-limit=256M
user=www-data
autostart=true
autorestart=true
numprocs=2
```

## Deploy and drain

- After the new code is on disk and the cache is warm: `php bin/console messenger:stop-workers`.
- The command sets a cache flag; workers finish the current message and exit. The supervisor restarts them on the new code.
- In multi-host setups, `cache.app` must be shared (for example Redis) so every worker sees the flag.
- In Kubernetes, a rolling restart works only if `terminationGracePeriodSeconds` exceeds the longest handler; `SIGKILL` can leave a handler half-done.

## Scheduler

- A class implementing the schedule provider is marked `#[AsSchedule('name')]`; recurring messages are added with `RecurringMessage` (`every`, `cron`).
- Run it with a dedicated worker: `messenger:consume scheduler_<name>`.
- Prevent overlap with a lock store and a single scheduler instance; missed runs depend on the transport and schedule.
- Newer minors add attribute shortcuts; confirm the installed version.

## Testing

- Use `in-memory://` in the `test` environment; assert `$transport->getSent()`/`get()` in a test.
- For a handler, call it directly or dispatch through the bus and assert the effect.
- Do not depend on a live broker in unit tests; reserve integration tests for real transports.
