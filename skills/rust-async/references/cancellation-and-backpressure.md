# Cancellation, timeouts and backpressure

## Cancellation is dropping

When a future is dropped, its state is dropped and it stops at its last await point. `Drop` implementations run. Work already performed is not undone.

Consequences:

- A cancelled database write may have committed; a cancelled network send may have written half a frame.
- A future is **cancel-safe** only if dropping it at any await leaves the system consistent. Read the API docs; many Tokio primitives document this, many application futures do not.
- `select!` polls branches, runs one handler, and drops the others. The losing branches are cancelled.

## `select!` rules

```rust
loop {
    tokio::select! {
        biased;                                  // only if fairness is intentional
        _ = shutdown.cancelled() => break,
        msg = rx.recv() => handle(msg),
        res = &mut in_flight, if !done => { done = true; res? }
    }
}
```

- Branch preconditions (`if !done`) disable a branch without polling it.
- A branch that has completed must be disabled before it is polled again, or the future may panic ("resumed after completion").
- Tokio randomises branch order by default; do not rely on declaration order for priority. `biased;` opts into order but can starve later branches.
- `select!` runs branches on the same task; `spawn` runs them as separate tasks. Use `select!` for multiplexing, `spawn` for parallelism.
- Every `select!` in a loop needs an exit branch and a bound on how much state accumulates.

## Timeouts

- `tokio::time::timeout(duration, future)` returns `Err(Elapsed)` and drops the inner future on expiry. That is cancellation, with the same caveats.
- For work that must be told to stop, combine a timeout with a `CancellationToken`: select on the timeout, cancel the token, then await the task's exit.
- For retries, bound attempts, total time, and jitter; do not retry non-idempotent work blindly.
- Tests: `#[tokio::test(start_paused = true)]` advances virtual time and makes timer tests fast and deterministic. `time::pause`/`advance` are available on the test runtime.

## Cancellation tokens

`CancellationToken` lives in `tokio-util` (`tokio_util::sync::CancellationToken`), not in `tokio` itself.

- `token.cancel()` wakes all waiters; `token.cancelled().await` completes.
- Child tokens (`child_token`) let a parent cancel a subtree.
- Check `token.is_cancelled()` at coarse checkpoints and await it alongside I/O.
- Pass the token into the work; do not rely only on dropping the outer future if the work is detached.

## Shutdown protocol

1. Stop accepting new work (close the listener, stop reading the queue).
2. Signal cancellation.
3. Await in-flight work with a deadline.
4. Abort what remains and await the aborts.
5. Flush logs/metrics and report counts.

```rust
// Illustrative shape; check the exact JoinSet methods for the pinned Tokio version.
let grace = Duration::from_secs(10);
token.cancel();
let drained = timeout(grace, async {
    while join_set.join_next().await.is_some() {}
}).await;
if drained.is_err() {
    join_set.abort_all();          // then drain join_next until it returns None
    while join_set.join_next().await.is_some() {}
}
```

Test the deadline path, not only the happy path.

## Backpressure

Unbounded queues convert overload into memory exhaustion and latency. Use a bound and decide what happens at it:

- **Block the producer:** bounded `mpsc::channel(n)`; `send().await` waits.
- **Reject:** `try_send` returns `Full`; return 429/503 or drop with a metric.
- **Shed:** keep the newest value (`watch`) or drop oldest.
- **Limit concurrency:** `Semaphore` permits, or a fixed number of workers with `JoinSet`.

Also bound:

- accepts per listener (connection limit),
- spawned tasks per request,
- retries and in-flight requests per dependency,
- `spawn_blocking` usage (its pool is bounded and shared).

Measure queue depth, in-flight count and latency; a bound without a metric is invisible until it saturates.

## Blocking work

- `spawn_blocking` for file I/O, CPU-heavy work, synchronous clients, compression, and blocking locks held briefly.
- `block_in_place` only on a multi-thread runtime when you must block the current worker and can hand off other tasks.
- `std::sync::Mutex` is fine for short critical sections that never cross `.await`; use `tokio::sync::Mutex` only when the lock must be held across an await, and expect the contention cost.
- Dedicated threads plus channels are the robust pattern for long-lived blocking resources (database drivers, device I/O).

## Locking across awaits

Holding any lock across an await risks deadlock and, for `std` guards, a `Send` error. If a guard must cross an await, the task cannot be spawned on a multi-thread runtime without a `Send`-safe guard. Prefer: lock, copy what you need, drop the guard, then await.
