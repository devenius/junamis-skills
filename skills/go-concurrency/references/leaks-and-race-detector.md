# Leaks and the race detector

## When to load this reference

Load this when goroutine count or memory grows, a process hangs, a test is flaky under load, or the race detector reports a conflict.

## 1. Diagnose a leak from stacks

A leaked goroutine is blocked on something that can never complete: a channel with no receiver, a mutex held forever, a `WaitGroup` that never reaches zero, or a network read with no deadline.

```bash
go tool pprof http://127.0.0.1:6060/debug/pprof/goroutine?debug=2
# or, in a test:
pprof.Lookup("goroutine").WriteTo(os.Stderr, 2)
```

Read the stacks for the blocking primitive and the goroutine's creation site. A growing count of the same stack is the signature.

| Stack shows | Likely cause | Fix |
|---|---|---|
| `chan send` | No receiver, or receiver returned early | Buffer the exit path, select on `ctx.Done()`, or drain |
| `chan receive` | Channel never closed and no value sent | Close on shutdown or select on cancellation |
| `sync.runtime_Semacquire` | Mutex held by a goroutine that returned or deadlocked | Find the missing unlock; avoid I/O under the lock |
| `sync.runtime_Semacquire` on `WaitGroup` | `Done` count never reaches zero | Pair every `Add`; use `defer wg.Done()` |
| `net.Read` / `net.Write` | No deadline, peer gone | Set a deadline or pass a context-aware client |
| `time.Sleep` | Loop with no cancellation | Select on `ctx.Done()` or use a ticker with `Stop` |

Go 1.27 makes the `goroutineleak` profile generally available through `runtime/pprof` and `/debug/pprof/goroutineleak`. It uses reachability to identify goroutines blocked on concurrency primitives that cannot become unblocked. It does not catch every leak, especially those reachable through globals, so treat it as one signal.

## 2. Reproduce under the race detector

```bash
go test -race ./...
go test -race -run 'TestName' -count=100 ./pkg
GORACE="halt_on_error=1 log_path=/tmp/race" go test -race ./pkg
go run -race ./cmd/app
```

- `-race` requires cgo and, on non-Darwin systems, a C compiler. Confirm the platform is supported by the official list before promising a run.
- The official guide documents roughly 5–10× memory and 2–20× execution-time overhead for a typical program; treat that as documentation, not a measurement of this code.
- The detector finds races only on executed paths. A clean unit-test run does not prove the service is race-free.
- `GORACE` options include `halt_on_error`, `exitcode` (default 66), `log_path`, `strip_path_prefix` and `history_size`.
- Build-tag the rare test that cannot run under `-race` with `//go:build !race`, and document why. Do not exclude whole packages to make CI green.

## 3. Read a race report

A report names two conflicting accesses, the goroutines that performed them, and where those goroutines were created.

1. Identify the memory location and the two stacks.
2. Decide which access is unsynchronised: usually a shared field, map, slice or connection.
3. Establish a happens-before edge with a mutex, channel, `Once` or atomic, or remove the sharing.
4. Re-run the same scenario under `-race`; a fix without a reproducing test is unverified.
5. Check for a second race nearby; fixing one access often reveals another.

Common causes:

- a loop variable captured by a goroutine (pre-Go 1.22 semantics, or a variable declared outside the loop);
- a shared `err` variable written by several goroutines;
- an unprotected global map or cache;
- a `bool` or counter read and written without an atomic or lock;
- unsynchronised send and close on the same channel.

## 4. Test design for concurrency

- Use `t.Cleanup` to cancel contexts and wait for goroutines; a test that returns while a goroutine runs is itself a leak.
- Use `t.Context()` (Go 1.24+) for a context cancelled after the test.
- Assert on observable results, not on sleeps. If timing is unavoidable, use a bounded wait with a clear failure message.
- `testing/synctest` can make concurrent tests deterministic on supported versions; verify its status before relying on it.
- Run a stress loop (`-count`) for cancellation and shutdown paths; a single pass is weak evidence.
- Keep a goroutine-count assertion in at least one lifecycle test, or compare profiles before and after.

## 5. Reporting

State:

- the exact command and packages run;
- whether `-race` was available and on which platform;
- the stack or report that identified the leak or race;
- the change that established synchronisation or an exit path;
- what was not exercised, such as a production-only path or a platform without race support.

Never claim a race or leak test passed when it did not run, and never present a profile from another machine as this program's result.

## Sources

- Data Race Detector: usage, report format, `GORACE`, requirements and documented overhead. Accessed 2026-12-08. https://go.dev/doc/articles/race_detector
- The Go Memory Model: data-race definition and happens-before. Accessed 2026-12-08. https://go.dev/ref/mem
- Go 1.27 Release Notes: `goroutineleak` profile generally available. Accessed 2026-12-08. https://go.dev/doc/go1.27
- Go 1.26 Release Notes: goroutine-leak profile experiment and example. Accessed 2026-12-08. https://go.dev/doc/go1.26
- `runtime/pprof` and `net/http/pprof` package documentation. Accessed 2026-12-08. https://pkg.go.dev/runtime/pprof
