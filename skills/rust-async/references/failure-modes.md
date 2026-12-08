# Async failure modes

## Hangs

| Signal | Cause | Recovery |
|---|---|---|
| Test never returns | Awaited future never wakes | Wrap in `timeout`; check for an awaited channel with no sender, a lock held elsewhere, or a hand-written future that drops the waker |
| `select!` loop spins | A branch is always ready and starves the rest | Use `biased;` deliberately, add a yield, or move the hot branch to its own task |
| Shutdown never completes | Detached task or blocking shutdown | Keep handles; abort and await; add a deadline |
| `block_on` panics inside async | Nested runtime | `.await` instead; `spawn_blocking` for sync code |

## Compile-time bounds

| Error | Cause | Recovery |
|---|---|---|
| `future cannot be sent between threads safely` | Non-`Send` value across `.await` | Scope it to drop before the await; use a `Send` type |
| `borrowed data escapes outside of ...` | Spawned task borrows a local | `move`, own the data, or `Arc` |
| `cannot borrow ... as mutable` in `select!` | Future polled after completion or borrowed twice | Pin once, disable completed branches, use `&mut` consistently |
| `FnMut` not satisfied | `async` closure captures mutably across calls | Use `async move` per call or restructure |

## Runtime behaviour

| Symptom | Cause | Recovery |
|---|---|---|
| Memory growth | Unbounded channel, spawn without limit, or tasks never removed from a map | Bound the queue, cap concurrency, remove completed entries |
| Latency spikes | Blocking call on a worker, lock contention, or long CPU section | `spawn_blocking`; shorten critical sections; yield or split CPU work |
| Lost work | Cancelled non-cancel-safe future, or detached task killed at process exit | Make the critical section cancel-safe; await handles during shutdown |
| Data corruption | Shared mutable state without proper synchronisation | Use `Mutex`/`RwLock`/atomics correctly; verify with loom or targeted concurrency tests |
| Task panics | `unwrap`, index, channel closed unexpectedly | Handle `JoinError`; do not discard the result of `.await` on a `JoinHandle` |
| Timer tests are flaky | Real time and scheduling | `start_paused = true`, assert on virtual time |
| Runtime metrics missing | Feature not enabled | Check Tokio features and the metrics API for that version |

## Blocked or unverified work

Report:

- the runtime and Tokio version;
- the exact command that hangs or fails;
- the task graph you mapped and which handle you could not explain;
- what you tested (timeout, cancellation, load bound) and what you did not;
- whether a race, leak or deadlock remains possible.

Never claim a timeout test, stress test or benchmark passed without its output. A passing single run does not prove the absence of a race; state that explicitly.
