# Failure modes

## Lifetimes

| Symptom | Likely cause | Check | Fix |
|---|---|---|---|
| Test process never exits | `GlobalScope`, unjoined `launch`, non-daemon thread | Active jobs at test end | Own the scope; `cancelAndJoin` |
| Request keeps running after client leaves | Scope not tied to the request | Who cancels the scope? | Pass the request scope; install cancellation |
| Android work survives screen | Wrong `lifecycleScope`/`viewModelScope` | Which scope started it? | Use the lifecycle-appropriate scope |
| Parent finishes before child cleanup | `cancel()` without `join()` | `job.isActive` after cancel | `cancelAndJoin()` |

## Cancellation

| Symptom | Likely cause | Fix |
|---|---|---|
| `cancel()` seems ignored | CPU loop or blocking call | `ensureActive()`, `yield()`, `runInterruptible` |
| Cleanup hangs | Suspending in `finally` without `NonCancellable` | Short `withContext(NonCancellable)` block |
| Cancellation logged as an error | Broad catch | Rethrow `CancellationException` |
| `runCatching` hides cancel | It catches `Throwable` | Inspect and rethrow cancellation |

## Dispatchers

| Symptom | Likely cause | Fix |
|---|---|---|
| UI jank | Blocking on `Main` | Move to `IO`; keep `Main` for UI updates |
| `Default` starvation | JDBC, file, socket work | `Dispatchers.IO` |
| Test flakiness | Real dispatchers and delays | Inject `TestDispatcher`; `runTest` |
| Thread confinement broken | Shared mutable state across dispatchers | Confine, atomics or `Mutex` |

## Flow

| Symptom | Likely cause | Fix |
|---|---|---|
| Upstream runs twice | Cold flow, two collectors | `shareIn`/`stateIn` |
| `IllegalStateException` on emit | `withContext` around `emit` inside `flow {}` | `flowOn`, or `channelFlow` |
| Exception escapes `catch` | Thrown by collector | `try/catch` around `collect` |
| Last value lost | `conflate`/`collectLatest` | Use `collect` or a buffer |
| Duplicate events | Event in `StateFlow` | `SharedFlow` |
| Missing state update | In-place mutation of a state object | Immutable `copy` + `update` |
| Lost increments | Non-atomic read-modify-write | `MutableStateFlow.update` or atomics |

## Exceptions

| Symptom | Likely cause | Fix |
|---|---|---|
| Whole scope dies for one child | Plain `Job`/`coroutineScope` | `supervisorScope`, or catch in the child |
| `supervisorScope` child fails silently | Supervisor isolates, nobody observes | `await()` the `Deferred` or add a handler |
| Handler never called | Handler on a child, not the root | Install on the root; remember `async` stores the exception |
| Exception logged twice | Handler plus framework handler | Choose one policy |

## Verification discipline

If a symptom cannot be reproduced deterministically, do not "fix" it by guessing. Record the dispatcher, the scope tree, the coroutine library version and the observed trace, then add a `runTest` reproduction before changing code. Never report a coroutine test as passing unless it ran.
