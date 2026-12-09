# Failure modes

## Hangs

| Symptom | Likely cause | Check |
|---|---|---|
| Caller never returns after a callback API | Continuation resumed zero times | Audit every path; add a resume-once wrapper |
| App freeze with no crash | Blocking call on the main actor | Look for file I/O, locks or long CPU work inside `@MainActor` code |
| Task group never finishes | A child awaits forever | Add per-child timeouts; log start/finish |
| Deadlock between actors | Mutual `await` cycle | Draw the call graph; break one direction |
| `for await` never ends | `AsyncStream` continuation not finished | Finish on every exit path, including cancellation |

## Crashes and traps

- **Double resume** of a continuation: a checked continuation traps. Ensure exactly one resume.
- **Force unwrap inside a task**: the crash surfaces on a background thread. Replace with an error path.
- **Actor state assumption after `await`**: state changed during suspension. Re-validate.
- **Main-thread checker violation**: UI touched off the main actor. Annotate or hop.

## Races and lost updates

- Two actor methods read-modify-write across an `await` and interleave. Keep the critical section synchronous or use a transaction-like method.
- `@unchecked Sendable` hides a real race. Add a stress test with concurrent access.
- Global mutable `static var` without isolation. Use a global actor or a lock with a documented invariant.
- Shared class instance passed between tasks. Convert to an actor or make it immutable.

## Leaks and runaway work

- A stored `Task` captures `self`; the object never deallocates until the task ends.
- A task is started on every appearance and never cancelled, so duplicates pile up.
- Unbounded `group.addTask` for a large input exhausts memory.
- `AsyncStream` buffers grow without a bound when the consumer is slower than the producer.

## Cancellation that does not cancel

Cancellation is a flag, not a kill signal. A task that never checks it runs to completion. Add checks around expensive loops, before retries, and at every resource acquisition. Use `withTaskCancellationHandler` for cleanup of external resources.

## Migration stalls

| Symptom | Cause | Move |
|---|---|---|
| Warning count stops falling | A boundary type is non-`Sendable` and everything depends on it | Fix the shared model first |
| Hundreds of UI warnings | No `@MainActor` on the UI layer | Annotate the owning types once |
| Dependency floods warnings | Third-party module not annotated | `@preconcurrency import`, recorded as temporary |
| Errors appear only in release or CI | Different language mode or checking level | Compare `SWIFT_VERSION` and `SWIFT_STRICT_CONCURRENCY` |
| Fix causes new errors elsewhere | Isolation changed for a shared type | Migrate its callers in the same change or keep a compatibility wrapper |

## Reporting

When a simulator, SDK or dependency is missing, report the exact command, the version requested and what was verified instead. Do not claim a concurrency test ran if it was skipped or timed out.
