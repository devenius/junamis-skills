---
name: go-concurrency
description: "Use when Go concurrency is the problem or the design: goroutine lifetimes, channel ownership, select, context cancellation and deadlines, sync primitives, worker pools, leaks, or a data race. Produces a bounded, cancellable design with a race or leak test, and treats the race detector as evidence about exercised paths rather than a proof of correctness."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: go
  category: languages
  kind: capability
---

# Go concurrency

## Purpose and activation

Make concurrent Go work bounded, cancellable and observable. The capability owns the question that most concurrency bugs hide: who starts this goroutine, who can stop it, what happens when the caller disappears, and how much work is allowed to queue. The outcome is a design or fix with an explicit lifetime, a bound, and a test that exercises cancellation or contention.

Activate for:

- goroutine count or memory grows with traffic, or a service never becomes idle;
- a request hangs after the client disconnects;
- a channel send or receive blocks forever, or a program panics on send to a closed channel;
- `select` chooses a surprising case, spins on `default`, or ignores cancellation;
- a worker pool, fan-out/fan-in or rate-limited pipeline is being designed;
- `fatal error: concurrent map writes` or a data race is reported;
- shutdown waits forever or drops in-flight work;
- a test is flaky only under `-race` or under load.

This capability is independently usable. `go` is optional context, not a prerequisite.

## When not to use

- **Type, interface, error, slice or string semantics:** use `go-language`.
- **Builds, cross-compilation, profiling methodology, containers or deployment:** use `go-operations`.
- **HTTP handler and middleware contracts:** use `go-web` / `go-web-*` (planned).
- **Durable queue semantics, retries, dead-letter and exactly-once claims:** use `backend-background-work` or a queue skill; this capability owns execution, not delivery guarantees.
- **A measured CPU or latency problem with no concurrency defect:** profile first; the fix may be algorithmic.
- **A live incident with failing users:** stabilise and roll back with `reliability-*` first.
- **A general refactor:** use `software-engineering`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Toolchain and version | `go version`; the module's `go` directive; whether the code uses version-gated primitives or standard-library behaviour. |
| Process model | One process, multiple replicas, `GOMAXPROCS`, worker binary versus request path, who owns the listening socket. |
| Concurrency inventory | Every `go` statement, channel, mutex, `WaitGroup`, `Once`, pool, timer and background loop, with its owner and exit condition. |
| Cancellation | Where `context.Context` enters, how it is derived, which calls receive it, and what happens on client disconnect or shutdown. |
| Bounds | Maximum in-flight requests, worker count, queue depth, channel buffer, retry count and per-item deadline. |
| Shared state | Maps, slices, counters, caches and connection pools accessed by more than one goroutine. |
| Evidence | Existing goroutine or heap profiles, race-test results, timeout settings, logs around start and stop. |
| Acceptance | The observable guarantee: goroutines return to baseline, a cancelled request stops work, a race test is clean, shutdown completes within the deadline. |

The race detector requires cgo and, on non-Darwin systems, a C compiler. It supports a documented set of platforms; confirm the target is supported before promising a race run. A clean run covers only the paths that executed.

## Workflow

1. **Draw the lifetime.** For each goroutine: who starts it, what it waits on, who signals it to stop, and how the caller knows it has stopped. Unowned goroutines are the usual leak.
2. **Reproduce at the smallest scope.** One test, handler or command that shows the hang, growth, race or dropped work. Record the command and the observed goroutine count.
3. **Name the mechanism.** Blocked send/receive, missing cancellation, unbounded fan-out, lock contention, a copied lock, a nil channel, or a shutdown ordering bug. Do not change architecture before naming it.
4. **Choose the simplest primitive.** Prefer synchronous code; then a mutex for state, a channel for ownership or events, and atomics for simple counters. Do not use a channel as a mutex or a mutex as a queue.
5. **Bound the work.** Cap concurrency with a buffered-channel semaphore or a fixed worker pool, bound queue depth, and decide the rejection or backpressure policy.
6. **Propagate cancellation.** Derive from the caller's context, pass it to every blocking call, check `ctx.Err()`, and cancel on shutdown. Use `context.WithCancelCause` when the reason matters.
7. **Make teardown deterministic.** Stop accepting, cancel, wait with a deadline, close channels and dependencies, and define the exit code. Guard against a second signal.
8. **Test the failure path.** Cancel mid-flight, close a channel, saturate the pool, run under `-race`, and assert goroutines return. Report exactly what ran.

### Decision table

| Need | Prefer | Avoid |
|---|---|---|
| Protect a shared struct | `sync.Mutex`, smallest critical section | A channel used as a lock |
| Many readers, rare writes | `sync.RWMutex` only when reads dominate and are nontrivial | RWMutex for a two-field read |
| Wait for a fixed group | `sync.WaitGroup` with `Add` before launch | `Add` inside the goroutine |
| One-time setup | `sync.Once` or package init | Ad-hoc `bool` and polling |
| Transfer ownership or signal an event | Channel, closed by the sender | Shared flag plus sleep |
| Fan-out with error collection | `errgroup.Group` with `SetLimit` (`golang.org/x/sync`) | One goroutine per item, unbounded |
| Limit concurrent work | Buffered-channel semaphore or fixed workers | `go func()` per request |
| Simple counter or flag | `sync/atomic` typed value (Go 1.19+) | Mutex around one word without evidence |
| Periodic work | `time.Ticker` with explicit `Stop`, or a context-aware loop | `time.Sleep` inside a loop with no stop |
| Cancel on timeout | `context.WithTimeout`, always cancel | `time.After` in a hot loop without checking the version |

## Correctness, security, performance and operations

**Memory model and races**

- A data race is a write concurrent with a read or write, without synchronisation. Go guarantees sequential consistency only for race-free programs; a racy program may produce arbitrary values.
- Establish happens-before with a channel send/receive, channel close, mutex unlock/lock, `sync.Once`, or an atomic operation. Do not rely on timing, `runtime.Gosched` or a sleep.
- Do not copy a `sync.Mutex`, `RWMutex`, `WaitGroup` or `Once` after first use. `go vet` catches many copies.
- Concurrent map access is a race and usually a fatal runtime error. Protect, partition or use `sync.Map` only for its documented patterns.
- A nil channel blocks forever. Use it deliberately to disable a `select` case, never by accident.

**Channels and select**

- The sender closes a channel; receivers never close. Sending on a closed channel panics.
- Buffered channels decouple producer and consumer but are not unbounded. Choose a capacity from a measured or stated bound and define what happens when it is full.
- `select` with `default` is non-blocking and can spin. Use it for a deliberate try, not as a busy loop.
- A `select` that includes a `<-ctx.Done()` case is the standard cancellation path. Check `ctx.Err()` after the case to distinguish cancel from deadline.
- Close is a broadcast: closing a channel wakes every receiver with the zero value and `ok == false`. Use it for shutdown fan-out.

**Context, cancellation and shutdown**

- Accept `context.Context` as the first parameter of blocking work; do not store it in a struct or use `context.Background()` inside request scope.
- Always call the cancel function returned by `WithCancel`, `WithTimeout` or `WithDeadline`, even on the success path, to release resources.
- Propagate the context to HTTP, database, RPC, queue and filesystem calls. A child context that is never passed does not cancel anything.
- On shutdown, cancel the root context, stop accepting, wait for in-flight work with a bounded deadline, then force exit. Do not wait forever for a stuck goroutine.

**Worker pools and backpressure**

- A fixed pool with a bounded queue gives predictable memory and latency. An unbounded `go func()` per item is a denial-of-service vector.
- Decide the overload policy: block, reject with a clear error, shed low-priority work, or scale out. "Queue forever" is not a policy.
- `errgroup.Group` with `SetLimit` (from `golang.org/x/sync`) is a common fan-out tool; it cancels siblings on the first error when used with a derived context.
- A panic in a goroutine crashes the process unless recovered. Recover only at a boundary that logs, reports and decides whether to continue.

**Observability and security**

- Expose goroutine count, in-flight work, queue depth, worker saturation and cancellation counts. Alert on a trend agreed with the owner, not an invented threshold.
- Use the goroutine profile (`pprof.Lookup("goroutine")` or `/debug/pprof/goroutine`) and, on Go 1.27+, the `goroutineleak` profile to find blocked work.
- Do not expose `net/http/pprof` publicly. Profiles can contain request data and secrets.
- Never use concurrency to bypass authorization or rate limits; a race in a check-then-act sequence can grant access or double-spend. Use an atomic operation, transaction or lock with a documented invariant.

Version-dependent advice: typed atomics are Go 1.19+; `context.WithCancelCause` is Go 1.20+; `testing/synctest` has changed status across releases; the `goroutineleak` profile is generally available in Go 1.27. Confirm the installed version before relying on any of them.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Leaked goroutine blocked on send | Goroutine count rises with traffic; stack shows `chan send` | Add a buffered exit path, select on `ctx.Done()`, or ensure the receiver drains |
| Leaked goroutine blocked on receive | Stack shows `chan receive` | Close the channel on shutdown or select on cancellation |
| Send on closed channel | Panic with `send on closed channel` | Close only from the owner; coordinate with a `sync.Once` or a done channel |
| WaitGroup misuse | `Add` after `Wait`, negative counter panic, or hang | `Add` before starting; pair every `Done`; use `defer wg.Done()` |
| Copied lock | `go vet` copylocks; deadlock or lost mutual exclusion | Pass a pointer; keep the lock in a stable struct |
| Cancellation ignored | Client disconnects but work continues | Pass the request context to every blocking call; check `ctx.Err()` |
| Context stored in a struct | Cancellation is stale or never fires | Pass the context explicitly through the call chain |
| Unbounded fan-out | Memory and goroutines grow with input size | Fixed worker pool, bounded queue, overload policy |
| `select` busy loop | CPU spins at 100% with no progress | Remove `default` or add a blocking case; use a ticker for polling |
| Shutdown hang | Process never exits or is killed after the grace period | Bound the drain, cancel, close dependencies, force exit after the deadline |
| Race only in production | `-race` clean on tests but nondeterministic behaviour | Reproduce under realistic load with `-race`; do not claim the race run passed |

When a race or leak cannot be reproduced, say which path was not exercised and keep the diagnosis conditional. Never report a race or leak test as passed unless it ran.

## Verification and completion criteria

```bash
go version
go test ./...
go test -race ./...
GORACE="halt_on_error=1" go test -race ./path/to/pkg
go test ./path/to/pkg -run 'TestCancel' -count=100
go tool pprof http://127.0.0.1:6060/debug/pprof/goroutine   # user-run, local only
```

Complete when:

- every goroutine has a named owner, exit condition and cancellation path;
- concurrency, queue depth, buffer size and deadlines are bounded and stated;
- shared state has a synchronisation strategy that matches the Go memory model;
- a cancel, close, saturation or shutdown path is covered by a test;
- the race detector ran on the stated packages, or the target/platform limitation is reported;
- goroutine count returns to baseline in the exercised scenario, or the residual leak is documented;
- no unrun test, race run, profile or benchmark is reported as passed.

## Related first-party skills

- `go` — family entry point; load when the toolchain/module context or the concern boundary is unresolved.
- `go-language` — types, interfaces, errors and value semantics around the concurrent code.
- `go-operations` — profiling methodology, builds, containers and deployment.
- `go-web` / `go-web-*` (planned) — HTTP request lifetime, middleware and server shutdown.
- `backend-resilience` — timeout, retry, circuit-breaker and bulkhead policy above the runtime.
- `backend-background-work` — durable job semantics, retries and idempotency.
- `observability-*` — metrics, traces and dashboards for saturation and cancellation.
- `testing` / `testing-*` — test strategy, load and integration topology.
- `security` / `security-*` — check-then-act races that affect authorization or money.
- `software-engineering` — safe change and review discipline.

## External recommendations

None. The Go memory model, `go` command, race-detector documentation and standard-library package docs are the authorities; no external skill is required or bundled.

## Sources

- The Go Memory Model (June 6, 2022): data races, happens-before, channels, locks, `Once` and atomics. Accessed 2026-12-08. https://go.dev/ref/mem
- Data Race Detector: `-race`, `GORACE`, supported platforms, requirements and documented overhead. Accessed 2026-12-08. https://go.dev/doc/articles/race_detector
- Go specification, go1.27: channel types, `select`, goroutine creation and `go` statements. Accessed 2026-12-08. https://go.dev/ref/spec
- `go` command documentation: `-race`, `-count`, test flags and build modes. Accessed 2026-12-08. https://go.dev/cmd/go/
- Go 1.19 Release Notes: typed atomic values and revised memory model. Accessed 2026-12-08. https://go.dev/doc/go1.19
- Go 1.20 Release Notes: `context.WithCancelCause` and `Cause`. Accessed 2026-12-08. https://go.dev/doc/go1.20
- Go 1.27 Release Notes: `goroutineleak` profile generally available. Accessed 2026-12-08. https://go.dev/doc/go1.27
- `context`, `sync`, `sync/atomic` and `runtime/pprof` package documentation. Accessed 2026-12-08. https://pkg.go.dev/

## Reference map

| File | Load when |
|---|---|
| [Goroutines and channels](references/goroutines-and-channels.md) | Designing ownership, fan-out/fan-in, worker pools, select behaviour or channel close discipline |
| [Context and sync](references/context-and-sync.md) | Propagating cancellation, setting deadlines, choosing mutex versus atomic, or sequencing shutdown |
| [Leaks and race detector](references/leaks-and-race-detector.md) | Diagnosing growth, hangs, blocked stacks, flaky tests or a reported data race |
| [Sources](references/sources.md) | Checking which page, version or release note supports a concurrency claim |
