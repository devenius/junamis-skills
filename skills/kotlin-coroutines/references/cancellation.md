# Cancellation and cooperative checks

## How cancellation works

`Job.cancel()` sets the job to cancelling and resumes suspended points with a `CancellationException`. The coroutine ends when it reaches the next suspension point or checks cancellation explicitly.

- Suspending functions from `kotlinx.coroutines` are cancellable.
- `delay`, `withContext`, `await`, `emit`, channel operations check cancellation.
- CPU loops, `Thread.sleep`, JDBC calls and blocking IO do not.

## Cooperative checks

```kotlin
while (isActive) {           // checks the job
    processNext()
}

for (item in items) {
    ensureActive()          // throws if cancelled
    process(item)
}

yield()                     // gives other coroutines a chance, checks cancellation
```

For blocking calls, use `runInterruptible(Dispatchers.IO) { blockingCall() }` when the call responds to interruption, or move to `Dispatchers.IO` and accept that cancellation waits for the call to return.

## Timeouts

```kotlin
withTimeout(2_000) { slowWork() }
withTimeoutOrNull(2_000) { slowWork() } ?: fallback()
```

A timeout cancels the block. It only stops work that is cooperatively cancellable; a blocking call keeps running unless interrupted. If the block launched children, they are cancelled with it, but you should still join them where the API allows.

## Cleanup

```kotlin
try {
    resource.use { ... }
} finally {
    withContext(NonCancellable) {
        // short, bounded cleanup only
        closeQuietly()
    }
}
```

- `finally` runs on cancellation; do not suspend there unless wrapped in `NonCancellable`.
- Keep cleanup short and idempotent. A `withContext(NonCancellable)` that waits forever defeats cancellation.
- Use `use {}` or `Closeable` for files and sockets.

## Common mistakes

| Mistake | Effect | Fix |
|---|---|---|
| `catch (e: Throwable) { log(e) }` | Cancellation swallowed; job keeps running | Catch specific types; rethrow `CancellationException` |
| `runCatching { suspendCall() }` | Same | Check `exceptionOrNull()` and rethrow cancellation |
| `Thread.sleep` in a coroutine | Blocks the dispatcher thread; not cancellable | `delay`, or `runInterruptible` on IO |
| Long CPU loop without checks | `cancel()` appears ignored | `ensureActive()` each iteration |
| `NonCancellable` for the whole cleanup | Cancellation hangs | Bound the cleanup, wrap only the non-cancellable part |
| `job.cancel()` without `join()` | Parent may finish before cleanup | `cancelAndJoin()` when cleanup must complete |

## Testing cancellation

```kotlin
@Test
fun stopsOnCancel() = runTest {
    var cleaned = false
    val job = launch {
        try {
            delay(1_000)
        } finally {
            cleaned = true
        }
    }
    advanceTimeBy(10)
    job.cancelAndJoin()
    assertTrue(cleaned)
    assertTrue(job.isCancelled)
}
```

Assert `isCancelled`, that `finally` ran, and that no child remains active. With a `TestDispatcher`, time is virtual and the test is deterministic.
