---
name: rust-async
description: "Use when Rust code involves futures, async/await, a Tokio runtime, spawned tasks, Send or 'static errors, pinning, cancellation, timeouts, select!, channels or backpressure. Covers how futures are polled, how tasks are owned and stopped, how blocking work leaves the runtime, and how to bound concurrency without leaking memory."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: rust
  category: languages
  kind: capability
---

# Rust async

## Purpose and activation

Use this skill to make asynchronous Rust correct under load: every future has a poll path, every task has an owner and an exit, every queue is bounded, and cancellation is deliberate rather than accidental.

The outcome is a change or review that states the runtime, task ownership, cancellation path, blocking strategy and backpressure bound, and verifies them with a timeout or cancellation test.

Activate when:

- a task hangs, leaks, or keeps running after its caller is gone;
- `tokio::spawn` fails with `Send` or `'static` errors;
- a `select!` loop is unfair, starves a branch, or cancels work mid-update;
- blocking I/O or CPU work runs on an async worker;
- an unbounded channel or unbounded spawn grows memory under load;
- a runtime is chosen, configured, or nested incorrectly;
- a `JoinHandle`, `AbortHandle` or cancellation token is designed or reviewed.

Deactivate when the task is only about ownership types with no async execution model (`rust-language`), or only about Cargo features and test runners (`rust-tooling`).

## When not to use

- **Ownership, lifetimes, trait bounds, error enums or smart pointers outside async:** use `rust-language`.
- **Runtime feature flags, workspace layout, clippy/fmt gates or MSRV:** use `rust-tooling`.
- **HTTP routing, extractors, middleware or framework-specific async behaviour:** use `rust-web` or `rust-web-*` (planned).
- **Async database transactions and pooling:** use `database` or `database-*` for the data decision; keep the Rust task seam thin.
- **Threads, `std::sync` primitives or rayon-style parallelism without async:** this is standard concurrency; use `rust-language` for the type-level reasoning and general engineering guidance for the design.
- **General test strategy:** use `testing` or `testing-*`.
- **A live incident:** stabilise and roll back with `reliability-*` first.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Runtime | `tokio`, `async-std`, `smol`, `embassy` in `Cargo.toml`; version; enabled features (`rt`, `rt-multi-thread`, `macros`, `time`, `sync`, `net`, `fs`, `signal`). |
| Entry point | `#[tokio::main]` or an explicit `Builder`; flavour (`multi_thread` default, or `current_thread`); `worker_threads`; `enable_all` versus selective drivers. |
| Tasks | Every `tokio::spawn`, `spawn_blocking`, `spawn_local`, `JoinSet`, `JoinHandle`, `AbortHandle`; whether handles are stored, awaited or dropped. |
| Cancellation | `select!` branches, `timeout`, `CancellationToken` (from `tokio-util`, not `tokio`), `Drop` implementations, `abort()` calls, shutdown signals. |
| Channels | `mpsc` capacity, `oneshot`, `broadcast`, `watch`, `Semaphore`, `Notify`; which are bounded and which can grow. |
| Blocking | File I/O, `std::sync::Mutex`, `thread::sleep`, CPU-heavy loops, synchronous clients, DNS, compression. |
| Dependencies | `tokio-util`, `futures`, `tower`, `tracing`, `async-trait`; duplicated runtime versions. |
| Tests | `#[tokio::test]`, paused time (`start_paused`), `timeout` assertions, `JoinSet` drain, loom or Miri for the concurrency-sensitive parts. |
| Acceptance | The observable guarantee: a task exits on cancel, a queue stays bounded, a shutdown completes within N seconds, no blocking call on the worker. |

At authoring time (2026-12-08) Tokio's latest release is 1.54.1 (2026-10-21), with MSRV 1.85 for the 1.54 line; LTS lines are 1.51.x and 1.53.x (MSRV 1.71). Rust stable is 1.100.1. Do not assume these are installed.

## Workflow

1. **Restate the lifetime.** What starts the work, who owns it, what stops it, and what must happen to in-flight work on shutdown or error?
2. **Discover the runtime.** Record the runtime, flavour, features and entry point. A `current_thread` runtime has different rules from `multi_thread`.
3. **Map the task graph.** For each spawned task: owner, handle, cancellation source, exit condition, and what it holds across `.await`.
4. **Classify the defect.** Use the table below and name whether it is polling, bounds, pinning, cancellation, blocking or backpressure.
5. **Apply the smallest fix.** Prefer scoping a value over changing runtimes; prefer a bounded channel over an ad-hoc semaphore; prefer structured concurrency over detached tasks.
6. **Verify.** Add a test with `timeout` and a cancellation case. Use paused time for timer logic. Drain tasks and assert they finished.
7. **Report.** State the runtime facts, the task ownership change, the cancellation path, the bound chosen, evidence, and what was not tested.

### Defect classification

| Class | Evidence | Typical fix |
|---|---|---|
| Polling/waker | Future returns `Pending` but never wakes; hand-written `Future` | Store and call the `Waker`; delegate `poll` to inner futures |
| `Send` bound | Error points at a value held across `.await` | Drop the value before the await; use a `Send` type; scope the guard |
| `'static` bound | Spawned task borrows a local | `move` + owned data; `Arc` for sharing; structured `join` instead of spawn |
| Pinning | `Pin`/`Unpin` error when polling a future by reference | `tokio::pin!`, `Box::pin`, or poll owned futures |
| Cancellation | Work continues after the branch is dropped, or a partial write is left | Make the future cancel-safe; use a cancellation token; finish the critical section |
| Blocking | Latency spikes, worker starvation, watchdog stalls | `spawn_blocking`, `block_in_place` (multi-thread only), or a dedicated thread |
| Backpressure | Unbounded memory, growing queue depth, OOM | Bounded `mpsc`, `Semaphore` permits, bounded spawn |

## Correctness, security and operations

- **Futures are lazy.** Nothing runs until polled or spawned. A loop that creates futures without awaiting or spawning does nothing; a loop that spawns without a bound queues without limit.
- **`.await` is a yield point.** Any value held across it becomes part of the task state and must satisfy the task's `Send` bound if the task is spawned on a multi-thread runtime. Do not hold `std::sync::MutexGuard`, `RefCell` borrows, or non-`Send` handles across `.await`.
- **Cancellation is dropping.** Dropping a future stops it at its last await point; `Drop` runs. Side effects already performed are not rolled back. A future is cancel-safe only if the documentation says so; `select!` drops the losing branches.
- **Dropping a `JoinHandle` detaches the task.** It keeps running. Keep the handle, or use `abort()` and await the handle, or use a `JoinSet` and drain it.
- **`select!` is biased by fairness, not by declaration.** Tokio randomises branch order by default. Use it for I/O multiplexing, not for cancellation of non-cancel-safe work without a guard.
- **Timeouts must be real.** `tokio::time::timeout` wraps a future and returns `Err` on expiry, dropping the inner future. Combine with cancellation tokens for work that must be told to stop rather than merely dropped.
- **Blocking is not async.** A blocking call on a worker thread stalls other tasks on the same thread. `spawn_blocking` moves it to the blocking pool, which is bounded and should not be used for unbounded work.
- **Bound every queue and every fan-out.** Use `mpsc::channel(capacity)`, `Semaphore`, or a fixed `JoinSet` limit. Backpressure is the only reliable protection against overload.
- **Shutdown is a protocol.** Signal → stop accepting → cancel or drain → await tasks with a deadline → force abort → report. Test it.
- **Do not nest runtimes.** `block_on` inside async context panics; use `.await` or `spawn_blocking`.
- **Security:** treat channel messages and task panics as untrusted boundaries; a panicked task returns `Err` from its `JoinHandle` and does not crash the runtime. Do not log secrets in task spans.

Version-dependent advice: `tokio::select!` fairness, `JoinSet` APIs, `CancellationToken` in `tokio-util`, `spawn_blocking` behaviour, runtime metrics, `#[tokio::test(start_paused = true)]`, and `async` closures all depend on the crate and compiler version. Confirm them from the lockfile and documentation.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Hung task | Test timeout; no log progress | Add `timeout`, inspect for a never-woken future, blocking call, or awaited channel with no sender |
| `future is not Send` | Compile error at spawn | Find the value held across `.await`; scope it; replace `Rc`/guard with a `Send` alternative |
| Task leak | `JoinHandle` dropped; memory or connection count grows | Track ownership; abort or cancel; drain with `JoinSet` |
| Lost cancellation | Work continues after request ends | Pass a `CancellationToken`, check it at await points, and await the task's exit |
| Double send / partial state | `select!` cancels mid-transaction | Make the operation cancel-safe or run it in a guarded critical section |
| Worker starvation | Latency for unrelated tasks; watchdog | Move blocking work out; reduce per-task CPU; consider `block_in_place` only on multi-thread |
| Deadlock | Two tasks wait on each other's locks or channel capacity | Never hold a lock across an await to another lock; order acquisitions; use timeouts |
| Unbounded growth | Queue depth and RSS rise | Bound the channel and the spawn rate; drop or reject with a defined policy |
| Panic in task | `JoinHandle` returns `Err(JoinError)` | Handle it; do not `unwrap` blindly; decide whether to restart |
| Runtime shutdown hangs | Process does not exit | Abort remaining tasks; do not await detached work forever; add a shutdown deadline |

When the runtime, target or dependency is unavailable, stop and report the exact command. Never claim a test, timeout run or benchmark passed when it was not executed.

## Verification and completion criteria

```bash
cargo tree -i tokio
cargo check --all-targets
cargo test --all-targets
cargo test -- --nocapture          # when diagnosing
cargo clippy --all-targets -- -D warnings
# targeted evidence, when in scope
cargo test my_cancellation_test -- --exact
```

In tests, prefer `#[tokio::test(start_paused = true)]` for timer logic, wrap uncertain work in `tokio::time::timeout`, and assert that spawned tasks have finished before the test ends.

Complete when:

- the runtime, flavour, features and entry point are recorded;
- every spawned task has a named owner, cancellation source and exit condition;
- the defect class is named and the fix is the smallest one that addresses it;
- blocking work is off the async workers, or the gap is explained;
- queues and fan-out are bounded with a stated policy;
- a timeout/cancellation test exists and passes, or is reported as not run;
- shutdown has a deadline and a forced-abort path;
- remaining risk and the next check are listed.

## Related first-party skills

- `rust` — family entry: toolchain, edition, MSRV and routing when the problem is mixed.
- `rust-language` — ownership, lifetimes, traits, `Pin` types, error handling and smart pointers that async code builds on.
- `rust-tooling` — Tokio feature flags, workspace layout, clippy/fmt gates, nextest and MSRV.
- `rust-web` and `rust-web-*` (planned) — HTTP-specific async behaviour; load only if present.
- `database`, `database-*` — async pools, transactions and query behaviour behind the task.
- `testing`, `testing-*` — test strategy beyond the Rust runner.
- `observability-*` — spans, metrics and SLOs for running tasks.
- `software-engineering` — general change discipline.

## External recommendations

None. `catalog/external-skills.yaml` has no verified Rust or async-runtime entry as of 2026-12-08. The Tokio documentation and Rust standard library documentation are the authorities. No external skill is required, bundled or silently applied.

## Sources

- Tokio on crates.io: 1.54.1 (2026-10-21), MSRV 1.85, LTS lines. Accessed 2026-12-08. https://crates.io/crates/tokio
- Tokio tutorial: Spawning — tasks, `JoinHandle`, `Send` and `'static` bounds. Accessed 2026-12-08. https://tokio.rs/tokio/tutorial/spawning
- Tokio tutorial: Select — `select!`, cancellation by dropping, pinning. Accessed 2026-12-08. https://tokio.rs/tokio/tutorial/select
- Tokio tutorial: Channels — channel types, bounded capacity, backpressure. Accessed 2026-12-08. https://tokio.rs/tokio/tutorial/channels
- Tokio topic: Bridging with sync code — runtime flavours, `block_on`, `spawn_blocking`. Accessed 2026-12-08. https://tokio.rs/tokio/topics/bridging
- Rust release notes: 1.100.1 (2026-11-27). Accessed 2026-12-08. https://doc.rust-lang.org/stable/releases.html
- The Rust Edition Guide: edition 2024 changes affecting async captures and temporaries. Accessed 2026-12-08. https://doc.rust-lang.org/edition-guide/

## Reference map

| File | Load when |
|---|---|
| [Async model](references/async-model.md) | Explaining futures, polling, wakers, pinning and the `Send`/`'static` rules behind an error |
| [Cancellation and backpressure](references/cancellation-and-backpressure.md) | Designing shutdown, `select!` loops, timeouts, bounded queues and overload behaviour |
| [Failure modes](references/failure-modes.md) | Diagnosing a hang, leak, deadlock or runtime panic and deciding how to report it |
| [Sources](references/sources.md) | Checking which Tokio or Rust page supports a claim, or recording versions |
