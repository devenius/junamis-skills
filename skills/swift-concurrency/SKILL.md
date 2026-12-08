---
name: swift-concurrency
description: "Use for Swift concurrency design and debugging: async/await, structured concurrency with async let and task groups, actors and actor isolation, @MainActor and global actors, Sendable checking, task cancellation and timeouts, AsyncSequence, and migrating a project from Swift 5 to Swift 6 strict concurrency. Discovers the language mode and concurrency-checking level before advising."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: swift
  category: languages
  kind: capability
---

# Swift concurrency

## Purpose and activation

Use this capability when work is asynchronous, concurrent or shared across isolation domains. Swift's model is built on structured tasks, actor isolation and sendability checks; most bugs come from breaking one of those three, not from forgetting `await`.

The outcome is a change that keeps tasks structured (or explicitly unstructured with an owner), keeps mutable state isolated, passes `Sendable` checks with justified exceptions, and cancels cleanly. The language mode and strict-concurrency level are recorded first because the same code is a warning in one mode and an error in another.

Activate when:

- code uses `async`/`await`, `Task`, `async let`, task groups or `AsyncSequence`;
- an actor-isolation error appears, or a type must cross an isolation boundary;
- a `@MainActor` annotation is missing, wrong or over-applied;
- data races, `Sendable` warnings or "task-isolated value" errors block a build;
- a task hangs, leaks, never cancels, or updates UI off the main thread;
- a project is migrating from Swift 5 mode to Swift 6 mode or raising its strict-concurrency level;
- a callback API must be bridged to async with continuations.

## When not to use

- **Optionals, protocols, generics, macros, error design:** use `swift-language`.
- **Package manifests, Xcode settings, test runners:** use `swift-tooling`.
- **SwiftUI/UIKit lifecycle and UI state ownership:** use `ios-architecture` or `ios-ui`; this capability owns the isolation mechanics.
- **Server-side web framework behaviour:** use the matching backend skill.
- **Language-agnostic concurrency theory:** use `software-engineering-concurrency`.
- **The broad "what kind of Swift problem is this":** start with `swift`.
- **A deadlock in a database or distributed system, not Swift tasks:** use the relevant backend or reliability skill.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Toolchain | `swift --version`; Xcode version when building an app. |
| Language mode | `SWIFT_VERSION` or `swiftLanguageModes`; Swift 5 versus 6. |
| Concurrency checking | `SWIFT_STRICT_CONCURRENCY` (minimal, targeted, complete) and any upcoming-feature flags. |
| Baseline warnings | Build and count existing concurrency warnings; do not mix them with new ones. |
| Isolation model | Existing `@MainActor` annotations, global actors, actors, `nonisolated`, `@preconcurrency` imports, `@unchecked Sendable`. |
| Runtime | Platform minimums (main-actor behaviour and task APIs vary), SwiftUI versus UIKit, server framework and its event loop. |
| Dependencies | Which imported modules are not yet `Sendable`-annotated; `@preconcurrency` import use. |
| Tests | XCTest versus Swift Testing; whether async tests are `@MainActor`; any timeout helper. |
| Acceptance | The warning that must disappear, the hang that must stop, or the isolation rule that must hold. |

## Workflow

1. **Restate the outcome.** "The view model updates UI only on the main actor and the refresh task cancels when the view disappears" is an outcome.
2. **Discover** the mode, checking level and existing isolation. Capture a baseline build with warning counts.
3. **Classify** the problem with the table below.
4. **Draw the isolation diagram.** List each mutable state value and which actor owns it. Most fixes become obvious.
5. **Choose the smallest structure.** `async let` for a fixed fan-out, a task group for dynamic fan-out, an actor for shared mutable state, `@MainActor` for UI, a continuation for a legacy callback.
6. **Add cancellation.** Every long task needs a check (`Task.isCancelled`, `try Task.checkCancellation()`) or a cancellation handler.
7. **Fix sendability at the boundary.** Prefer making the value truly immutable or transferring ownership over `@unchecked Sendable`.
8. **Test under stress.** Use async tests, timeouts and, for UI, the main-actor assertion. A test that never awaits the task proves nothing.
9. **Report.** State mode, isolation decisions, cancellation behaviour, tests run and what was not verified on device.

### Classification

| Evidence | Class | Move |
|---|---|---|
| "can not be referenced from a nonisolated context" | Isolation | `await` the actor, mark the member `nonisolated`, or move the call |
| "capture of non-Sendable type" | Sendability | Make it immutable/value, isolate it, or transfer it with a `sending` boundary |
| UI update off main thread | Isolation | `@MainActor` the UI-touching type or hop with `await MainActor.run` |
| Task hangs forever | Lifetime | Check continuation finish, cancellation handling and `await` cycles |
| Memory grows with tasks | Retention | Break `self` captures, cancel on teardown, bound child tasks |
| "task-isolated value passed as strongly transferred" | Sendability/ownership | Restructure so the value has one owner; avoid raw pointers across domains |
| Warnings only after raising the level | Migration | Fix per module, keep the old level until clean |

### Safe defaults

| Need | Default choice | Alternative when |
|---|---|---|
| Run one async operation | `await` a function | Nothing else |
| Fan out a fixed set | `async let` | Task group when the count is dynamic |
| Fan out a dynamic set | `withThrowingTaskGroup`, bounded | `TaskGroup` when no child throws |
| Protect shared mutable state | `actor` | `@MainActor` when the state is main-bound |
| Update UI | `@MainActor` type or method | `await MainActor.run` for a tiny region |
| Legacy callback | checked continuation | `AsyncStream` when the callback fires many times |
| Fire-and-forget work | `Task {}` stored and cancellable | `Task.detached` only with a stated reason |
| Wait with a limit | `withTimeout` helper built on task groups | Platform timeout APIs when verified |

## Correctness, security and operations

- **Structured by default.** A child created in a task group or `async let` is awaited and cancelled with its parent. Unstructured `Task {}` and `Task.detached` must have an owner that can cancel them.
- **`Task {}` inherits actor isolation and priority; `Task.detached` does not.** Choose deliberately.
- **Actors are reentrant.** State can change across every `await` inside an actor method. Re-check invariants after resuming; do not assume a snapshot is still valid.
- **`@MainActor` is for UI and main-thread-bound state**, not a blanket fix. Over-applying it serialises unrelated work.
- **`Sendable` is a proof.** A struct of immutable value types can be `Sendable`; a class needs justification (immutable, internally locked, or `@unchecked` with a written invariant).
- **`@unchecked Sendable` and `nonisolated(unsafe)` are escape hatches.** Each needs a comment naming the invariant and a test exercising concurrent access.
- **Continuations must resume exactly once.** A path that returns without resuming hangs the caller; a double resume traps.
- **Cancellation is cooperative.** Setting `isCancelled` does not stop work; code must check. `withTaskCancellationHandler` handles resource cleanup.
- **Do not block a cooperative thread.** Synchronous file I/O, locks or long CPU work inside an async function starve the pool; move them off the executor.
- **Unbounded child tasks are memory leaks under load.** Bound fan-out.
- **Do not use production credentials or traffic in tests.**

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Isolated member accessed without `await` | Compiler error | Add `await`, or make the member `nonisolated` if it touches no state |
| `@MainActor` removed to silence an error | UI updates off-main | Keep the actor; move the expensive work out instead |
| Non-`Sendable` value captured in a task | Warning/error at the closure | Convert to a value type, copy the needed fields, or isolate the access |
| Continuation never resumed | Caller hangs | Audit every path (success, failure, early return); resume once |
| Task never cancelled on teardown | Work continues after the view or request ends | Store the task and cancel in `onDisappear`/`deinit`/shutdown; add a timeout |
| Actor deadlock | Two actors await each other | Break the cycle; never await one actor while holding another's isolation in a loop |
| Priority inversion | Low-priority task holds a lock a high-priority task needs | Use actor isolation or priority-aware primitives |
| Blocking call in async context | Thread pool starvation, hangs | Move to a dedicated thread/executor or a synchronous context |
| Migration never finishes | Warning count flat | Migrate one module at a time, fix sendability of the boundary types first |

When the required SDK, simulator or dependency is unavailable, stop and report the exact command and version gap.

## Verification and completion criteria

```bash
swift --version
swift build
swift test
swift test --filter <ConcurrencyTests>
xcodebuild -scheme App -destination 'platform=iOS Simulator,name=<device>' test
```

Complete when:

- the language mode and strict-concurrency level are recorded;
- every mutable state value has a named owner (actor, main actor, or local task);
- no new `@unchecked Sendable`, `nonisolated(unsafe)` or `@preconcurrency` was added without a written justification;
- long-running tasks have a cancellation path and a test or timeout proving it;
- continuations are proven to resume exactly once on every path;
- tests exercise the concurrent case, not only the happy path;
- the build is clean at the claimed level, or remaining warnings are listed;
- unverified platforms are named.

## Related first-party skills

- `swift` — family entry for mixed or unidentified concerns.
- `swift-language` — optionals, generics, error handling and value semantics that concurrency builds on.
- `swift-tooling` — manifests, build settings, test configuration.
- `ios` / `ios-architecture` / `ios-ui` — app lifecycle, state ownership and UI.
- `software-engineering-concurrency` — language-agnostic concurrency concepts.
- `backend-resilience` and `observability` — timeouts, retries and instrumentation in server contexts.

## External recommendations

None. `catalog/external-skills.yaml` has no verified Swift entry as of 2026-12-08; the Swift Concurrency Migration Guide and the Swift book are the authorities.

## Sources

- The Swift Programming Language, Concurrency chapter. Accessed 2026-12-08. https://docs.swift.org/swift-book/documentation/the-swift-programming-language/concurrency/
- Swift Concurrency Migration Guide (source repository). Accessed 2026-12-08. https://github.com/swiftlang/swift-migration-guide
- Swift.org install and release table: Swift 6.4.x line, current download 6.4.3 (2026-11-20). Accessed 2026-12-08. https://www.swift.org/install/macos/
- `swiftlang/swift` releases: 6.4.3 (2026-11-20). Accessed 2026-12-08. https://github.com/swiftlang/swift/releases

## Reference map

| File | Load when |
|---|---|
| [Concurrency model](references/concurrency.md) | Writing async code: tasks, structured concurrency, groups, cancellation, sequences and continuations |
| [Isolation and Sendable](references/isolation.md) | Actors, global actors, isolation boundaries, sendability, and the strict-concurrency migration |
| [Failure modes](references/failure-modes.md) | Diagnosing hangs, races, leaks, deadlocks and migration stalls |
| [Sources](references/sources.md) | Checking the version context behind a claim |
