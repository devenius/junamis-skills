# Concurrency

Use this reference to choose a concurrency model and to avoid the common traps. Verify the JDK: virtual threads are final in 21, structured concurrency is still preview in 27, and `ScopedValue` is final in 25.

## Model selection

| Workload | Prefer | Why |
|---|---|---|
| Many blocking I/O tasks (HTTP, JDBC, files) | Virtual threads, one per task | Cheap blocking; no pool sizing; scales with concurrency |
| CPU-bound computation | Bounded platform-thread pool sized near the core count | Virtual threads do not add CPU parallelism |
| Mixed I/O and CPU | Virtual threads for I/O, a bounded pool (or `Semaphore`) for CPU/DB | Bound the scarce resource, not the threads |
| Fan-out with a deadline and cancellation | Structured concurrency (preview) or `ExecutorService.invokeAll` with timeouts | Clear lifetime and error propagation |
| Request context shared with children | `ScopedValue` (25) | Immutable, bounded lifetime, no leak like `ThreadLocal` |
| Periodic or background work | `ScheduledExecutorService` | Explicit schedule and shutdown |

## Virtual threads (final in 21, JEP 444)

```java
try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    var futures = tasks.stream().map(executor::submit).toList();
    for (var f : futures) f.get();
}
```

- They are daemon threads; the JVM does not wait for them at exit.
- **Do not pool them.** Create one per task. Pooling defeats their purpose and reintroduces queueing.
- Bound a scarce downstream resource with a `Semaphore`, a connection pool or a rate limiter.
- Thread-local values are inherited; they can be expensive with millions of threads. Prefer `ScopedValue` where it fits.
- CPU-bound work on virtual threads gains nothing and can starve carriers; keep it on a bounded platform pool.
- `Thread.ofVirtual()` / `Thread.ofPlatform()` builders are the explicit API.

### Pinning

A virtual thread is pinned when it cannot unmount from its carrier while blocked. On JDK 21-23, a `synchronized` block or method that blocks pins the carrier; JDK 24's JEP 491 removed that particular cause. Native frames and some class-initialization paths can still pin. Measure with JFR event `jdk.VirtualThreadPinned`; do not assume either behaviour.

## Structured concurrency (preview through 27)

`StructuredTaskScope` groups subtasks under one lifetime: if one fails, the others are cancelled, and the scope does not return until all are done. The API has changed across many previews (JEP 453 in 21 through JEP 533 in 27), including the `open`, `join`, `ShutdownOnFailure`/`ShutdownOnSuccess` policy shape and result accessors. Treat any snippet as version-specific:

- it is a preview API: `--enable-preview` at compile and run time, same JDK;
- read the JEP for the exact JDK before writing code;
- for production on an LTS, prefer `ExecutorService` with `invokeAll`, explicit timeouts and try/finally shutdown until the API is final.

## ScopedValue (final in 25, JEP 506)

```java
static final ScopedValue<User> CURRENT = ScopedValue.newInstance();

ScopedValue.where(CURRENT, user).run(() -> handle(request));
```

- Immutable within a bounded scope; automatically unbound at scope exit.
- Inherited by child threads created inside the scope.
- A better fit than `ThreadLocal` for request context with virtual threads, but not a drop-in replacement for mutable state.
- Rebinding creates a nested scope, not a mutation.

## `java.util.concurrent` essentials

- `ExecutorService` is `AutoCloseable` (19+): use try-with-resources; `close()` shuts down and waits.
- `CompletableFuture`: use explicit executors, handle exceptions with `handle`/`exceptionally`/`whenComplete`, and avoid unbounded common-pool usage for blocking work.
- `ConcurrentHashMap` and atomics (`AtomicInteger`, `LongAdder`, `VarHandle`) for shared mutable state.
- `BlockingQueue` for producer/consumer; choose bounded queues with a rejection policy.
- `ReentrantLock`, `ReadWriteLock`, `StampedLock`, `Semaphore`, `CountDownLatch`, `CyclicBarrier`, `Phaser`.
- `ForkJoinPool` for recursive divide-and-conquer; common pool for non-blocking tasks.
- Prefer immutability and message passing over shared mutable state.

## Common traps

| Trap | Symptom | Fix |
|---|---|---|
| Pooling virtual threads | Queueing, thread-local leaks | New thread per task |
| Unbounded downstream calls | Pool/connection exhaustion | Semaphore or bounded pool around the resource |
| Ignoring interrupt | Shutdown hangs | Rethrow or restore the flag |
| `synchronized` around blocking I/O on 21-23 | Carrier pinned, throughput collapse | `ReentrantLock` or JDK 24+ |
| Shared mutable state without happens-before | Flaky, non-reproducible bugs | Immutability, `volatile`, locks, or concurrent collections |
| `Thread.stop`/`suspend` | Corruption | Interruption and cancellation flags |
| Deadlock | JVM detects a cycle | Consistent lock order or timeouts |
| `CompletableFuture` on the common pool for blocking work | Starvation | Explicit executor |
| Unbounded cached thread pool | Native thread OOM | Bounded pool and queue |
| Timeouts that do not cancel | Work continues after the timeout | Cancel the future and close the resource |

## Testing concurrency

- Prefer deterministic tests with latches and barriers over `Thread.sleep`.
- Run stress tests with the race detector equivalent (there is none in the JVM) - instead use repeated runs, `jcstress` for memory-model questions, and JFR for production evidence.
- Assert shutdown: no thread survives after the executor closes.
- For virtual threads, assert that no carrier is pinned in the exercised path when that matters.
- Never report a flaky test as stable; report the failure rate and the evidence.
