# Concurrency model

## async/await

```swift
func load(_ id: UUID) async throws -> Item {
    let data = try await fetch(id)
    return try decode(data)
}
```

- `await` is a potential suspension point. State can change while suspended.
- `async` functions run on an executor; they are not automatically on the main thread.
- `async let` starts a concurrent child for a fixed fan-out and is awaited later:

```swift
async let profile = fetchProfile(id)
async let settings = fetchSettings(id)
let (p, s) = try await (profile, settings)
```

If the enclosing scope exits early, the children are awaited and cancelled.

## Structured concurrency

A task has children. The parent does not return until children finish, and cancellation propagates down.

- Prefer structured forms: `async let`, `withTaskGroup`, `withThrowingTaskGroup`, `withDiscardingTaskGroup`.
- Unstructured `Task {}` detaches lifetime from the current scope; someone must store and cancel it.
- `Task.detached` also drops actor inheritance and priority; use it only when you mean it.

```swift
let results = try await withThrowingTaskGroup(of: Item.self) { group in
    for id in ids { group.addTask { try await load(id) } }
    var out: [Item] = []
    for try await item in group { out.append(item) }
    return out
}
```

Bound the number of child tasks when `ids` is large; add at most N and await one before adding the next.

## Cancellation

Cancellation is cooperative:

```swift
try Task.checkCancellation()
if Task.isCancelled { cleanup(); return }
```

- `task.cancel()` sets the flag and resumes cancellable awaits.
- Cancellation-aware APIs throw `CancellationError`.
- Use `withTaskCancellationHandler(operation:onCancel:)` to release resources when cancelled.
- Always finish an `AsyncStream` continuation, especially on cancellation, or the consumer never ends.
- A cancelled task can still ignore cancellation and run to completion; that is a bug in the task body.

## AsyncSequence

```swift
for try await line in url.lines { ... }
```

- Iteration is sequential; do not mutate shared state without isolation.
- `AsyncStream` bridges callbacks; its continuation buffers according to the configured policy.
- Breaking out of a `for await` loop cancels the underlying sequence where the sequence supports it.

## Bridging callbacks with continuations

```swift
func fetchLegacy() async throws -> Data {
    try await withCheckedThrowingContinuation { continuation in
        legacyFetch { result in
            continuation.resume(with: result)   // exactly once
        }
    }
}
```

- Every path must resume exactly once: success, failure and early return.
- `withUnsafeContinuation` drops the runtime double-resume check; prefer the checked form.
- Wrap the callback API in one place rather than at every call site.

## Main actor and UI

- `@MainActor` on a view model, view or function guarantees main-thread execution.
- `await MainActor.run { ... }` hops for a small region; prefer annotating the owning type.
- SwiftUI `.task {}` is tied to view lifetime and cancels when the view disappears; a manually stored `Task` needs explicit cancellation.
- `nonisolated` members run off the main actor; they must not touch UI or main-actor state.

## Testing async code

- Mark async test functions `async` (XCTest) or use Swift Testing's async `@Test`.
- Add timeouts so a hang fails instead of blocking CI.
- Assert the cancellation path, not only the success path.
- For UI code, assert main-actor isolation where the framework allows it.

## Performance notes

- A suspension is not free but is cheap; do not replace clear code with manual threads.
- Excessive actor hops serialise work. Measure before splitting.
- Blocking work (file I/O, locks, long CPU loops) must leave the cooperative pool.
- Unbounded task creation is a memory risk; bound it.
