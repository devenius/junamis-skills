# Context, cancellation and sync primitives

## When to load this reference

Load this when propagating cancellation or deadlines, choosing between mutex, RWMutex, atomics and `Once`, or sequencing shutdown so in-flight work finishes.

## 1. Context rules

- `context.Context` is the first parameter of functions that do blocking or cancellable work. Name it `ctx`.
- Do not store a context in a struct; pass it through the call chain. The one exception is a long-lived object that owns a lifecycle, and even then the context should be explicit.
- Use `context.Background()` only at the top of a process or test. Use `context.TODO()` only as a temporary marker, never in shipped request code.
- Derive with `WithCancel`, `WithTimeout` or `WithDeadline`. Always call the returned cancel function, including on success, to release the timer and child reference.
- Check `ctx.Err()` before expensive work and after a blocking call. Return the error or wrap it; do not continue as if nothing happened.
- Use `context.WithCancelCause` and `context.Cause` (Go 1.20+) when the caller needs the reason, not just "cancelled".
- `context.WithoutCancel` (Go 1.21+) detaches a context for work that must outlive the request; use it deliberately and document why.

| Function | Use for |
|---|---|
| `WithCancel` | Caller-controlled stop |
| `WithTimeout` | A relative deadline |
| `WithDeadline` | An absolute deadline shared across a request |
| `WithCancelCause` | A stop with a diagnosable reason |
| `WithoutCancel` | Deliberate detachment from request cancellation |
| `AfterFunc` | Run a function when a context is cancelled (Go 1.21+) |

## 2. Deadlines and budgets

- Set the request deadline shorter than the caller's deadline, and each downstream call shorter than the remaining budget.
- A timeout that is longer than the caller's is dead code; the caller has already gone.
- Do not retry a cancelled request. Classify `context.Canceled` and `context.DeadlineExceeded` separately from dependency failure.
- On the server, derive the request context from the connection or request; do not replace it with a fresh background context in a handler.
- On the client, attach a deadline to each call and close response bodies; an unclosed body keeps a connection and a goroutine alive.

## 3. Choosing a sync primitive

| Primitive | Use when | Cost or caveat |
|---|---|---|
| `sync.Mutex` | Protecting a small mutable invariant | Uncontended lock is cheap; long critical sections serialise |
| `sync.RWMutex` | Many readers, rare writers, nontrivial read work | Writers can starve readers; overhead may exceed a plain mutex for tiny reads |
| `sync.Once` | One-time initialisation | A panic in `Do` is not retried; a second call blocks until the first returns |
| `sync.WaitGroup` | Waiting for a known group of tasks | `Add` must happen before `Wait`; every `Add` needs a `Done` |
| `sync.Map` | Append-only or disjoint-key caches with documented access patterns | Not a general replacement for a guarded map |
| `sync/atomic` | Counters, flags and simple pointer swaps | Only individually atomic operations; a multi-field invariant needs a lock |
| Buffered channel | Ownership transfer, queue or semaphore | Capacity is memory; a full queue needs a policy |

Rules:

- Keep the critical section small. Do not do I/O, call a callback or log while holding a lock.
- Do not copy a lock. Pass a pointer, or embed the lock in a struct that is never copied.
- A `defer mu.Unlock()` is idiomatic for a function-scoped critical section; unlock explicitly when the section is shorter than the function.
- `sync/atomic` typed values (`atomic.Int64`, `atomic.Pointer[T]`) are Go 1.19+; they avoid the unsafe pointer casts of the old functions.
- Atomics do not make a compound operation safe. Read-modify-write needs `CompareAndSwap` or a lock, and the invariant must be documented.

## 4. Shutdown sequence

1. Stop accepting new work (close the listener, unsubscribe the consumer, flip the readiness flag).
2. Cancel the root context so loops and downstream calls stop.
3. Wait for in-flight work with a bounded deadline, not indefinitely.
4. Close dependencies: database pool, cache client, message consumer, files.
5. Flush logs and metrics.
6. Exit with the defined code; force a non-zero exit after the deadline.

Use `signal.NotifyContext` to turn `SIGTERM`/`SIGINT` into context cancellation. Guard against a second signal starting a second shutdown; the second signal may only shorten the deadline.

## 5. Testing cancellation and shutdown

- A test cancels the context mid-flight and asserts the operation returns `context.Canceled` and the goroutine exits.
- A test sends a signal to a child process and asserts the in-flight request completes or fails within the deadline, the port closes, and the exit code is the defined one.
- A test asserts that a timeout returns `context.DeadlineExceeded` and does not leave a timer or goroutine behind.
- A stress test runs the scenario many times; a single clean run is weak evidence for a race.

## Sources

- `context` package documentation: cancellation, deadlines, cause and `AfterFunc`. Accessed 2026-12-08. https://pkg.go.dev/context
- `sync` and `sync/atomic` package documentation. Accessed 2026-12-08. https://pkg.go.dev/sync
- The Go Memory Model: lock, `Once` and atomic synchronisation. Accessed 2026-12-08. https://go.dev/ref/mem
- Go 1.19 Release Notes: typed atomic values. Accessed 2026-12-08. https://go.dev/doc/go1.19
- Go 1.20 Release Notes: `WithCancelCause` and `Cause`. Accessed 2026-12-08. https://go.dev/doc/go1.20
- Go 1.21 Release Notes: `WithoutCancel`, `WithDeadlineCause`, `AfterFunc`. Accessed 2026-12-08. https://go.dev/doc/go1.21
