# Concurrency patterns and a reproducible stress harness

Use this reference when the model is clear and you need a concrete primitive, a cancellation shape, or a stress test another engineer can rerun.

## Mutual exclusion

- Keep the critical section to state reads and writes. Never perform I/O, call user callbacks, or acquire a second lock of unknown order inside it.
- Guard every access to the protected field, including reads and iteration. A "read-only" access to a mutating collection still races.
- Prefer returning a copy or an immutable snapshot to returning a reference that escapes the lock.
- In Go, `sync.Mutex` states the guarantee that an unlock is synchronized before a later lock returns. In Java, monitor exit happens-before a later enter; `java.util.concurrent` extends that guarantee to its collections and synchronizers. In Python, a `threading.Lock` excludes but does not by itself make a compound operation atomic.

## Reader-writer and copy-on-write

Use a reader-writer lock only when reads are long and writes are rare; otherwise a plain mutex is simpler and often faster. Copy-on-write is a good fit when readers iterate frequently and writes are infrequent: writers publish a new immutable value, readers keep the old one.

## Ownership handoff and message passing

Send ownership, not a reference that the sender keeps mutating. A bounded channel or queue is the natural handoff:

- Go: `make(chan T, n)` plus `select` on the data channel and `ctx.Done()`.
- Java: `BlockingQueue` (`ArrayBlockingQueue` is bounded, `LinkedBlockingQueue` is optionally bounded) with `put`/`offer` choosing block versus reject.
- Python: `asyncio.Queue(maxsize=n)` or `queue.Queue(maxsize=n)`; `await queue.put(x)` blocks, `put_nowait` raises when full.
- Node: streams with `pipeline`, or a bounded array guarded by an explicit counter. `writable.write()` returns `false` when the buffer is full; wait for `'drain'` before writing more.

## Backpressure

Backpressure is a policy, not a buffer. Pick one per edge and make it observable:

| Policy | Behavior | Use when |
|---|---|---|
| Block | Producer waits | Downstream is reliable and latency can grow |
| Reject | Return an error or 429 | Admission control, request paths |
| Shed oldest | Drop stale work | Live data, metrics, telemetry |
| Shed newest | Drop excess | Best-effort notifications |
| Coalesce | Keep only the latest | UI state, idempotent refresh |

Add metrics for depth, wait time, rejected count and dropped count, and alert on saturation rather than only on errors.

## Cancellation and timeouts

Cancellation is cooperative. The contract is: request, observe at a boundary, clean up, then stop.

- Propagate the same token to every child operation; do not create a detached task that ignores it.
- Check between units of work and around every blocking call, not once at the start.
- Run cleanup in `finally`/`defer`; re-raise cancellation after cleanup instead of swallowing it.
- Distinguish deadline exceeded from explicit cancel in the error you return.
- Go: `context.Context`, `ctx.Done()`, `ctx.Err()`; a `CancelFunc` requests abandonment and does not wait for work to stop.
- Python: `asyncio.TaskGroup` and `asyncio.timeout` (both 3.11+) propagate cancellation; `CancelledError` derives from `BaseException` and should normally propagate.
- Java: interrupt the thread, check `Thread.interrupted()`/`isInterrupted()`, and use `Future.cancel(true)` or `ExecutorService.shutdownNow()` deliberately.
- Node: `AbortController`/`AbortSignal` passed to APIs that accept it; streams can be destroyed on abort.

## Idempotency under retries

Assume at-least-once unless you control the transport and the receiver. Make the effect repeatable:

- A caller-supplied idempotency key stored with the result.
- A conditional write (`INSERT ... ON CONFLICT`, compare-and-set, unique constraint).
- A deduplication window with the request hash and outcome.
- For non-idempotent external calls, do not retry blindly; record the attempt and reconcile.

## Deadlock and livelock handling

- Order all locks consistently and document the order.
- Use `tryLock`/`offer` with a timeout where a hang is worse than an error.
- Avoid calling unknown code while holding a lock.
- For livelock, add jittered backoff and a bounded retry count, then fail with evidence.
- To diagnose, capture all stacks before killing the process: `SIGQUIT` (Go), `jstack`/thread dump (Java), `py-spy dump` (Python), `dlv` or `gdb` attach, or a `pprof` goroutine profile. Look for a cycle of waits.

## Stress harness

A reproducible stress test has four properties: a fixed seed, an invariant checked continuously, a bounded run, and a recorded environment. Do not claim a race is absent because one run passed.

```python
# Illustrative harness: thread pool mutating one counter under test.
# Pass a correct lock to see it pass; remove the lock to see the invariant fail.
import random, threading

def run(iterations, workers, seed, use_lock):
    lock = threading.Lock()
    value = 0
    errors = []
    rng = random.Random(seed)

    def worker(n):
        nonlocal value
        for _ in range(n):
            # Randomize scheduling pressure, not correctness.
            if rng.random() < 0.1:
                pass  # a real yield point goes here
            if use_lock:
                with lock:
                    current = value
                    value = current + 1
            else:
                current = value
                value = current + 1

    threads = [threading.Thread(target=worker, args=(iterations,)) for _ in range(workers)]
    for t in threads: t.start()
    for t in threads: t.join()
    expected = iterations * workers
    if value != expected:
        errors.append(f"lost update: {value} != {expected}")
    return errors

if __name__ == "__main__":
    for seed in range(20):
        bad = run(iterations=2000, workers=4, seed=seed, use_lock=False)
        print(seed, bad or "ok (this run)")
```

The harness is illustrative, not a proof. Strengthen it:

1. **Run the failing case first.** The test must fail now, for the reason you think.
2. **Vary the seed** across runs, and keep every seed that fails.
3. **Inject delays** at the suspected interleaving with a test hook, not a random sleep in production code.
4. **Check the invariant inside the loop**, not only at the end; corruption may be overwritten later.
5. **Use the runtime's detector** where one exists (`go test -race`, ThreadSanitizer). It only sees executed paths.
6. **Repeat under load and in CI**, with a time limit, and report iterations, seeds and pass/fail.
7. **Check for leaks** after the run: task, thread, goroutine, file-descriptor and connection counts back to baseline.

For distributed concurrency, follow the Jepsen style: generate concurrent operations, record a history, inject partitions and clock faults, and check the history against a model. A local stress harness cannot prove linearizability; it can find the bug and preserve the failing history.
