# Concurrency and isolation

Load when adopting async/await, actors or Swift 6 language mode, or when isolation diagnostics block the work.

## The model

- **Task**: a unit of asynchronous work. Structured tasks have a parent and are cancelled with it.
- **Actor**: protects mutable state; access is serialized. `@MainActor` is the main-thread actor.
- **Isolation domain**: the actor (or nonisolated context) a declaration belongs to.
- **Sendable**: a type that can safely cross isolation domains. Value types with `Sendable` members are checked structurally; classes need care.
- **async/await**: suspension points; the function does not block a thread while suspended.

Swift 6 language mode enforces these rules at compile time. Swift 5 mode with strict concurrency warns. Both are valid during migration; record which target is in which mode.

## Structured first

```swift
func loadDashboard() async throws -> Dashboard {
    async let profile = profileService.load()
    async let orders = orderService.recent()
    return try await Dashboard(profile: profile, orders: orders)
}
```

Use `withTaskGroup` when the number of children is dynamic. Prefer these over detached tasks: cancellation and errors propagate.

Unstructured tasks:

```swift
private var refreshTask: Task<Void, Never>?

func refresh() {
    refreshTask?.cancel()
    refreshTask = Task { [weak self] in
        await self?.reload()
    }
}

deinit { refreshTask?.cancel() }
```

Any `Task { }` must have an owner that cancels it. In SwiftUI, prefer `.task` and `.task(id:)`, which are cancelled when the view disappears or the id changes.

## Main actor

- UI state and view models that drive views: `@MainActor`.
- Long I/O: not on the main actor.
- Hop with `await MainActor.run { }` or an isolated method; never `DispatchQueue.main.sync` from the main thread.
- `nonisolated` for pure helpers and for functions that only touch `Sendable` inputs.

```swift
@MainActor
@Observable
final class FeedModel {
    private(set) var items: [Item] = []
    private let service: FeedService

    init(service: FeedService) { self.service = service }

    func refresh() async {
        do { items = try await service.fetch() }   // awaits off-actor, resumes on actor
        catch { items = [] }
    }
}
```

An `await` inside a `@MainActor` type does not block the main thread; the actor is released while suspended. Do not wrap long synchronous work in a main-actor method.

## Actors for shared mutable state

```swift
actor TokenStore {
    private var token: String?
    func set(_ token: String?) { self.token = token }
    func current() -> String? { token }
}
```

- Keep actor methods small; do not await inside while holding a logical invariant you assume is atomic.
- Reentrancy: an actor can interleave other calls at an `await`. Re-read state after awaiting.
- Pass `Sendable` values across. For database objects, pass identifiers or value snapshots.

## Sendable

- Structs/enums whose stored properties are `Sendable` are `Sendable` automatically.
- `final class` with immutable `let` properties of `Sendable` types can conform.
- Mutable reference types should be isolated by an actor, not marked `@unchecked Sendable`.
- `@unchecked Sendable` is a promise that you must justify, document and test. Search for it in review.

## Migration strategy

1. Turn on strict concurrency per target (not the whole workspace at once) and record the warning count.
2. Fix boundary types first: models crossing from networking/persistence into UI.
3. Mark UI-bound types `@MainActor`; mark shared mutable stores as actors.
4. Replace callbacks/Combine with async where it reduces complexity, not everywhere at once.
5. Do not enable Swift 6 mode for a target until its warnings are resolved or explicitly triaged.

```bash
# Settings that matter
xcodebuild -showBuildSettings -scheme <scheme> |
  rg 'SWIFT_VERSION|SWIFT_STRICT_CONCURRENCY|SWIFT_UPCOMING_FEATURE'
```

## Common traps

| Trap | Why it bites | Fix |
|---|---|---|
| `Task.detached` to escape an isolation error | Loses priority, task-local values and cancellation | Use structured tasks or a properly isolated actor |
| `@MainActor` on everything | Serializes work that should run in parallel; hides the real boundary | Isolate the UI surface only |
| Awaiting inside a loop that mutates shared state | Reentrancy interleaves other calls | Snapshot state, compute, then commit once |
| Blocking a `DispatchQueue` with semaphores | Deadlock and thread explosion | Use async/await end to end |
| Assuming task priority ordering | Priority is a hint, not a guarantee | Use explicit sequencing where order matters |
| Capturing `self` strongly in a long task | Retain cycle or stale state | Capture weakly or tie to the owner's lifecycle |

## Verification

- Build with the intended strict-concurrency setting and report warnings per target.
- Unit-test cancellation: start work, cancel, assert no state update.
- Use a test clock for delays and timeouts.
- Run Thread Sanitizer on device/simulator for suspicious shared state.
- Record what only a device or Instruments session could confirm.
