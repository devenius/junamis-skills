# Concurrency selection for the Go family

## When to load this reference

Load this when a Go task involves goroutines, channels, select, context, sync primitives, worker pools, cancellation, leaked work or the race detector, and you need to decide whether it belongs to `go-concurrency` and which primitive family fits.

## 1. Decide whether concurrency is the real problem

| Symptom | Likely cause | Route |
|---|---|---|
| Memory or goroutine count grows with traffic | A goroutine blocked on a send/receive with no exit | `go-concurrency` |
| Request hangs after a client disconnects | Request context not propagated to downstream work | `go-concurrency` |
| `fatal error: concurrent map writes` | Unsynchronised shared map | `go-concurrency` |
| Nondeterministic wrong values, only under load | Data race or missing happens-before edge | `go-concurrency` |
| CPU is low but latency is high | Serialisation, lock contention or an unbounded queue | `go-concurrency`, then `go-operations` for measurement |
| Shutdown never completes | WaitGroup or worker pool not bounded, or a goroutine ignores cancellation | `go-concurrency` |
| Process exits before background work finishes | Lifecycle not owned; no wait or drain | `go-concurrency` plus `go-operations` |
| Everything is correct but too slow | Measure first; the fix may be algorithmic, not concurrent | `go-operations` profiling |

Concurrency is not a default. If a loop over independent items finishes quickly and the caller waits anyway, a sequential loop is simpler and easier to verify.

## 2. Primitive selection

| Need | Prefer | Avoid |
|---|---|---|
| Protect a small shared state | `sync.Mutex` with the smallest critical section | A channel used as a mutex |
| Many readers, few writers | `sync.RWMutex` only when reads dominate and are long enough to matter | RWMutex for tiny critical sections |
| One-time initialisation | `sync.Once` or package initialisation | Ad-hoc `bool` flags |
| Wait for a group of tasks | `sync.WaitGroup` with `Add` before starting | `Add` inside the goroutine |
| Pass ownership of a value or signal an event | Channel | Shared memory plus polling |
| Fan-out with cancellation and error collection | `errgroup.Group` (`golang.org/x/sync`) or a bounded worker pool | One goroutine per item with no bound |
| Limit concurrent work | Buffered-channel semaphore or a fixed worker pool | Unbounded `go func()` per request |
| Atomic counter or flag | `sync/atomic` typed values (Go 1.19+) | A mutex around a single word if contention is low, but measure |

Channels are for communication and ownership transfer. Mutexes are for protecting state. Atomics are for simple counters and flags. Using the wrong one produces code that is correct only by accident.

## 3. Context and cancellation

- Pass `context.Context` as the first parameter of functions that do blocking or cancellable work.
- Derive with `context.WithCancel`, `WithTimeout` or `WithDeadline`; always call the returned cancel function.
- Check `ctx.Err()` before expensive work and pass the context to every downstream call (HTTP, database, queue, RPC).
- Use `context.WithCancelCause` (Go 1.20+) when the caller needs to know why work stopped.
- Do not store a context in a struct, and do not use `context.Background()` inside request-scoped work.
- On shutdown, cancel the root context, stop accepting, wait for in-flight work with a deadline, then force exit.

## 4. Leak and race safety rules

- Every goroutine must have a documented exit path: context cancellation, channel close, or a bounded loop.
- The sender closes a channel; receivers never close. Never send on a closed channel.
- A nil channel blocks forever; use it deliberately in `select` to disable a case.
- Buffered channels are queues, not unbounded memory. Bound the buffer and decide what happens when it fills.
- A panic in a goroutine crashes the process unless recovered. Recover only at a boundary that can report the failure.
- Do not copy a `sync.Mutex`, `sync.WaitGroup` or `sync.Once` after first use. Pass pointers or embed them in a stable struct.
- The Go memory model guarantees sequential consistency only for data-race-free programs. Establish happens-before with a channel, mutex, `sync.Once` or atomic operation; do not rely on timing.

## 5. Evidence to collect

- `go test -race ./...` for the affected packages, with the exact package list and result.
- A stress run (`-count`, repeated requests, or a load test) under the race detector when the first run is clean.
- A goroutine profile before and after, or the Go 1.27 `goroutineleak` profile, when a leak is suspected.
- A cancellation test that asserts the work stops and the goroutine exits.
- The Go version, `GOMAXPROCS`, and whether cgo and a C compiler were available for `-race`.

Never report a race or leak test as passed unless it ran. A clean race run proves only that the exercised paths had no detected race.

## Sources

- The Go Memory Model (June 6, 2022): data races, happens-before, channel and lock synchronisation. Accessed 2026-12-08. https://go.dev/ref/mem
- Data Race Detector: `-race`, supported platforms, `GORACE`, documented overhead. Accessed 2026-12-08. https://go.dev/doc/articles/race_detector
- Go 1.27 release notes: `goroutineleak` profile generally available. Accessed 2026-12-08. https://go.dev/doc/go1.27
- Go 1.26 release notes: goroutine-leak profile experiment and `errors.AsType`. Accessed 2026-12-08. https://go.dev/doc/go1.26
- Go specification: channel types, `select`, goroutine creation and `context` usage conventions. Accessed 2026-12-08. https://go.dev/ref/spec
