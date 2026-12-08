---
name: kotlin-coroutines
description: "Use when Kotlin concurrent work misbehaves or its lifetime is unclear: a scope or job leaks, a coroutine never resumes, cancellation is ignored, Flow emits the wrong values or never completes, shared state races, or an exception disappears. Covers structured concurrency, dispatchers, cooperative cancellation, supervisorScope, cold versus hot Flow, state sharing and coroutine exception policy, verified against the project's kotlinx.coroutines version."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: kotlin
  category: languages
  kind: capability
---

# Kotlin coroutines

## Purpose and activation

Produce a coroutine change whose lifetime, dispatcher, cancellation and failure behaviour are explicit and testable. The hard part of Kotlin concurrency is rarely the syntax; it is knowing who owns the work, when it stops, and what happens when one part fails.

Activate when:

- a coroutine leaks, hangs, keeps a process alive, or never resumes;
- cancellation is ignored, a `finally` block blocks, or a timeout does not stop work;
- Flow does not emit, emits twice, loses values, or a hot flow is mistaken for a cold one;
- shared mutable state is updated from several coroutines and updates are lost;
- an exception vanishes, crashes the wrong scope, or is caught at the wrong level;
- a design needs to choose a scope, dispatcher, supervision policy or Flow sharing strategy.

Do not activate merely because the word `suspend` appears. A pure language question about lambdas or generics belongs to `kotlin-language`.

## When not to use

- **Type-system, extension, delegation or inline-function questions:** use `kotlin-language`.
- **Gradle dependency, compiler flag, test framework or source-set configuration:** use `kotlin-tooling`.
- **Android lifecycle owners (`viewModelScope`, `lifecycleScope`) or main-thread rules:** use `android-architecture` or `android-ui`; this skill covers the coroutine mechanics they rely on.
- **Spring reactive or blocking integration:** use `spring-boot-web`; this skill covers the Kotlin coroutine layer.
- **JVM thread pools, virtual threads or GC effects:** use `java-jvm`.
- **General concurrency design independent of Kotlin:** use `software-engineering-concurrency`.
- **Testing strategy beyond a coroutine test:** use `testing`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Library version | `kotlinx-coroutines-core`, `-test`, `-android`, `-jdk8`/`-slim` in the catalog or build file; Kotlin version it was built against. |
| Dependencies | Flow operators in use, `kotlinx-coroutines-reactive`, `-rx2`, `-guava`, Mutiny/Reactor adapters, `kotlinx-serialization` in streams. |
| Scopes | Where scopes are created and cancelled: application, request, view model, activity, service, `runBlocking` in `main` or tests. |
| Dispatchers | `Default`, `IO`, `Main`, `Unconfined`, custom dispatchers, and which layer sets them. |
| Error policy | `CoroutineExceptionHandler`, `supervisorScope`/`SupervisorJob`, `try/catch`, `runCatching`, framework handlers. |
| Flow usage | Cold `Flow`, `StateFlow`, `SharedFlow`, `channelFlow`, `callbackFlow`, `shareIn`/`stateIn` strategies. |
| Tests | `runTest`, `TestDispatcher`, `StandardTestDispatcher`/`UnconfinedTestDispatcher`, virtual time, Turbine. |
| Acceptance | The observable guarantee: a test that cancels and asserts cleanup, a flow emission sequence, a scope that completes. |

At authoring time (2026-12-08) kotlinx.coroutines 1.11.0 is the latest release (2026-05-08), built against Kotlin 2.2.20. Kotlin 2.5.0 is the latest stable Kotlin. Verify the pair in the project; do not assume the newest library is installed.

## Workflow

1. **State the outcome and the owner.** Who starts the work, who can cancel it, and what must be true at the end (joined, cancelled, cleaned up)?
2. **Capture a baseline.** Run the failing test or a minimal reproduction. Record which scope survives and which exception is observed.
3. **Map the structure.** Draw the scope tree: parent scope → job → child coroutines. Mark `Job`, `SupervisorJob`, `coroutineScope` and `supervisorScope` boundaries.
4. **Classify the defect.** Lifetime, dispatcher/blocking, cancellation cooperation, Flow semantics, shared state, or exception policy. Load the matching reference.
5. **Apply the smallest structural fix.** Usually one of: give the work an owner, remove a blocking call from a suspending path, call `ensureActive()`/`isActive` in loops, use the right Flow type, replace lost updates with `update`, or move the catch to the correct level.
6. **Preserve cancellation.** Never swallow `CancellationException`; rethrow it. Use `withContext(NonCancellable)` only for short, bounded cleanup.
7. **Verify with a deterministic test.** Use `runTest` and virtual time; assert cancellation, emission order, final state and that no child remains active.
8. **Report.** State the scope tree before and after, the dispatcher, the exception policy, the test evidence and what was not exercised (for example, real device timing).

### Decision points

| Question | Default | When to deviate |
|---|---|---|
| `launch` or `async`? | `launch` for side effects, `async` for results | Use `async` only where the result is awaited or the deferred is supervised |
| `coroutineScope` or `supervisorScope`? | `coroutineScope` for all-or-nothing work | `supervisorScope` when independent children must survive a sibling failure |
| `StateFlow` or `SharedFlow`? | `StateFlow` for state, `SharedFlow` for events | `SharedFlow` with replay for event streams; avoid events in `StateFlow` |
| `flowOn` or `withContext`? | `flowOn` for upstream context | `withContext` for a single suspend function, not inside `flow {}` emission |
| `collect` or `collectLatest`? | `collect` for ordered effects | `collectLatest` when only the newest value matters |
| Catch where? | At the boundary that can report or recover | `CoroutineExceptionHandler` only for root coroutines |

## Correctness, security and operations

- **Structured concurrency is the default.** A child outlives its parent only by design. `GlobalScope` is a delicate API; use it only for process-lifetime work and opt in deliberately.
- **Cancellation is cooperative.** Suspending functions check automatically; tight loops and blocking calls do not. Add `ensureActive()` or `yield()` in CPU loops, and use `runInterruptible`/dispatcher IO for blocking work.
- **Never swallow `CancellationException`.** A broad `catch (e: Throwable)` that does not rethrow breaks cancellation and leaks the job. Catch specific exceptions, or rethrow cancellation.
- **Dispatchers must match the work.** Never block `Dispatchers.Default` or `Main`; move blocking IO to `Dispatchers.IO`. Do not hard-code a dispatcher in library code; accept a context or inject it.
- **Exceptions follow the hierarchy.** `launch` failures propagate to the parent and cancel siblings; `async` stores them in `Deferred`. Under `supervisorScope`, each child must handle its own failure.
- **Flow is cold unless it is not.** `flow {}` runs per collector; `StateFlow`/`SharedFlow` are hot. `stateIn`/`shareIn` decide when upstream work starts and stops.
- **Shared mutable state needs one of three answers:** confine it to one coroutine, use atomics/`update`, or protect it with a mutex or a single-threaded dispatcher. A plain `var` across coroutines is a race.
- **Bound buffers and concurrency.** Unbounded channels, unlimited `flatMapMerge` and per-value launches turn a latency problem into memory growth.
- **Cleanup must be short and idempotent.** Close sockets, files, cursors and subscriptions in `finally`; do not suspend indefinitely there.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Leaked coroutine | Process or test never exits; active job after scope end | Find the unowned `launch`/`GlobalScope`; tie it to a cancellable scope |
| Cancellation ignored | Work continues after `cancel()` | Remove blocking calls, add `ensureActive()`, rethrow `CancellationException` |
| Swallowed cancellation | `catch (Throwable)` logs and continues | Catch specific types; rethrow cancellation |
| Blocked dispatcher | UI or `Default` stalls under load | Move blocking calls to `Dispatchers.IO` or `runInterruptible` |
| Flow collected twice | Upstream side effect runs per collector | Convert with `shareIn`/`stateIn` or make the upstream pure |
| Lost state updates | Counter or state lower than expected under load | Use `MutableStateFlow.update {}` or an atomic, not read-modify-write on `value` |
| Exception in `supervisorScope` lost | Child fails silently | Give each child its own handler or `async` + `await` |
| `flow {}` context switch error | `IllegalStateException` on `withContext` around `emit` | Use `flowOn` for upstream or `channelFlow` for concurrent emission |
| Timeout does not stop work | `withTimeout` throws but a child keeps running | Ensure the timed block is cooperatively cancellable; join children |
| Test hangs or is flaky | Real delays, nondeterministic order | Use `runTest`, inject a `TestDispatcher`, advance virtual time, assert with Turbine |

When a dispatcher, Android main loop or real-time behaviour cannot be exercised, say so and report the deterministic evidence that was collected instead.

## Verification and completion criteria

```bash
./gradlew test
./gradlew :module:jvmTest        # or the relevant target
```

Prefer a focused coroutine test:

- `runTest { ... }` with a `TestDispatcher`; assert that a cancelled job is `isCancelled`, that `finally` ran, and that no child is active.
- For Flow: collect into a list with virtual time, assert the exact sequence, completion and failure; `Turbine` when the project uses it.
- For shared state: run many concurrent updates and assert the final value.
- For exception policy: assert which handler saw the exception and that the scope survived or failed as intended.

Complete when:

- the scope tree and ownership are stated;
- the dispatcher for blocking work is justified;
- cancellation is tested, not assumed;
- Flow type (cold/hot) and sharing strategy are stated;
- the exception policy is explicit and tested;
- the project's tests pass with the recorded versions, or the failure is reported;
- remaining risk (timing, platform main loop, load) is listed and no unrun check is claimed as passed.

## Related first-party skills

- `kotlin` — family entry point when the task also spans language or build concerns.
- `kotlin-language` — type-system questions that interact with `Flow`, sealed state hierarchies or inline suspend lambdas.
- `kotlin-tooling` — adding the coroutines dependency, test dispatcher setup, compiler flags.
- `android-architecture`, `android-ui` — `viewModelScope`, `lifecycleScope`, main-thread collection.
- `spring-boot-web` — coroutine controllers and reactive integration.
- `software-engineering-concurrency` — general concurrency reasoning independent of Kotlin.
- `testing`, `testing-integration` — strategy beyond the coroutine-specific test.
- `java-jvm` — JVM threads, virtual threads and blocking behaviour underneath.

## External recommendations

None. No external-skills catalog entry applies. The `kotlinx.coroutines` API reference and the Kotlin coroutine guides are authoritative.

## Sources

- Kotlin documentation, *Coroutines* overview (checked 2026-12-08): https://kotlinlang.org/docs/coroutines-overview.html
- Kotlin documentation, *Flows* (checked 2026-12-08; cold vs hot, operators, exception transparency, `shareIn`/`stateIn`): https://kotlinlang.org/docs/coroutines-flow.html
- Kotlin documentation, *Coroutine exceptions handling* (checked 2026-12-08; supervision, aggregation, `CoroutineExceptionHandler`): https://kotlinlang.org/docs/exception-handling.html
- kotlinx.coroutines 1.11.0 release (checked 2026-12-08; released 2026-05-08, built against Kotlin 2.2.20): https://github.com/Kotlin/kotlinx.coroutines/releases/tag/1.11.0
- Kotlin documentation, *Configure a Gradle project* (checked 2026-12-08; coroutines dependency examples use 1.11.0): https://kotlinlang.org/docs/gradle-configure-project.html

## Reference map

| File | Load when |
|---|---|
| [Structured concurrency](references/structured-concurrency.md) | Choosing scopes, jobs, dispatchers, supervision or exception policy |
| [Cancellation and cooperative checks](references/cancellation.md) | Work continues after cancel, timeouts, blocking calls or cleanup |
| [Flow and shared state](references/flow.md) | Cold versus hot flows, operators, sharing, state updates and concurrency |
| [Failure modes](references/failure-modes.md) | Diagnosing a leak, hang, lost exception or flaky test |
| [Sources](references/sources.md) | Checking a version or which page supports a claim |
