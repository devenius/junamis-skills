# Jobs, retries and idempotency

## When to load this reference

Load when designing a job's contract: what it does, how many times it may run, how failures are retried, and how duplicate execution is made safe.

## Job anatomy

```php
class ProcessPayment implements ShouldQueue
{
    use Queueable;

    public int $tries = 5;
    public int $timeout = 30;
    public array $backoff = [10, 30, 60];

    public function __construct(public int $paymentId) {}

    public function handle(PaymentGateway $gateway): void
    {
        // idempotent work
    }

    public function failed(Throwable $e): void
    {
        // notification / compensation
    }
}
```

- Inject dependencies into `handle()`, not the constructor, for services the container should build at run time.
- Serialize identifiers or small DTOs. Eloquent models serialize by key; relations are restored fully unless trimmed with `withoutRelations()`.
- `failed()` runs when all attempts are exhausted; use it for alerting or compensation, not for retrying.

## Attempts, timeout and backoff

| Setting | Property / option | Meaning |
|---|---|---|
| Max attempts | `$tries`, `--tries` | `0` means unlimited (combine with `$maxExceptions`) |
| Per-job timeout | `$timeout`, `--timeout` | Must be below `retry_after` |
| Backoff | `$backoff` / `backoff()` | Seconds or an array for exponential-ish delays |
| Max exceptions | `$maxExceptions` | Fail after N real exceptions even with many retries |
| Deadline | `retryUntil()` | Give up at a timestamp |

Use `backoff` for transient failures (network, rate limit). Do not retry validation errors or anything that will never succeed: classify the exception, or let those fail fast. A retry without a cap plus a rising error rate is a retry storm.

## Idempotency

At-least-once means the same job may run twice. Make each run safe:

1. **Unique constraint** on the real-world key (e.g. `payments.provider_id`). A duplicate insert fails and the job exits cleanly.
2. **State transition guard** (`UPDATE ... WHERE status = 'pending'` and check affected rows).
3. **Processed marker** keyed by an idempotency id, checked/inserted atomically.

```php
DB::transaction(function () use ($payment) {
    $row = Payment::where('provider_id', $payment->id)->lockForUpdate()->first();
    if ($row?->status === 'captured') {
        return; // already done
    }
    // capture, then mark captured
});
```

A cache lock (`WithoutOverlapping`, `ShouldBeUnique`) prevents concurrent execution; it does **not** make a completed run safe to repeat. Use both when relevant.

## Unique and debounced jobs

- `ShouldBeUnique` with `uniqueId()` prevents more than one in-flight instance; `#[UniqueFor(seconds)]` bounds the lock; `ShouldBeUniqueUntilProcessing` releases it when processing starts. The lock uses the cache, so all servers need the same cache.
- `#[DebounceFor(seconds, maxWait: ...)]` keeps only the latest dispatch in a window; it is mutually exclusive with uniqueness.
- `ShouldBeEncrypted` encrypts the payload at rest.

## Overlap and rate limiting middleware

```php
public function middleware(): array
{
    return [
        (new WithoutOverlapping($this->orderId))->expireAfter(300),
        new RateLimited('external-api'),
    ];
}
```

`WithoutOverlapping` uses a cache lock; `RateLimited` releases the job when the limiter is exhausted. Both consume attempts, so raise `$tries` accordingly.

## Dispatching safely

- `->afterCommit()` (or `after_commit` on the connection) delays dispatch until the database transaction commits, avoiding a worker reading uncommitted state.
- Chains run in order; a failure stops the chain. Batches group jobs with completion/failure callbacks.
- `dispatchSync()` runs inline: useful in tests, misleading in production.
- Delayed dispatch (`->delay()`) is not a scheduler; it is a relative delay on the queue.

## Testing

```php
Queue::fake();
// act
Queue::assertPushed(ProcessPayment::class, fn ($job) => $job->paymentId === $id);
```

Faking proves dispatch, not execution. Also write a test that runs the job twice against a real (or in-memory) database and asserts one side effect. That is the idempotency evidence.
