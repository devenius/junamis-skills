# Isolation, Sendable and migration

## The isolation model

An **isolation domain** is an actor, a global actor (such as `@MainActor`) or the nonisolated context. Mutable state should belong to exactly one domain. Access from another domain is asynchronous (`await`) and must pass a sendability check.

| Construct | Kind | Notes |
|---|---|---|
| `actor` | Reference type | Protects its own mutable state; reentrant at `await` |
| `@MainActor` | Global actor | Main thread for UI and main-bound state |
| `@globalActor` | Custom global actor | Define with a shared singleton |
| `nonisolated` | Opt out | Member touches no isolated state, or handles its own synchronisation |
| `isolated` parameter | Isolation passed in | Useful to generic helpers that must run on the caller's actor |
| `sending` parameter | Ownership transfer | The value crosses a boundary and the caller gives it up |

## Actors

```swift
actor Cache {
    private var storage: [String: Data] = [:]
    func value(for key: String) -> Data? { storage[key] }
    func insert(_ data: Data, for key: String) { storage[key] = data }
}
```

- Cross-actor calls are `await`ed and can interleave with other calls.
- Never assume state from before an `await` is still valid after it.
- A synchronous actor method runs without suspension; prefer them for invariant-preserving operations.
- Actor reentrancy is the cause of many "impossible" state bugs; re-validate after each suspension.

## Sendable

`Sendable` marks a type safe to cross isolation domains.

Safe by construction:

- value types whose stored properties are all sendable (`struct`, `enum`);
- immutable classes of sendable state, or classes that synchronise internally;
- actors (their isolated state is protected);
- functions marked `@Sendable`.

Conformances:

- Automatic for eligible structs/enums and frozen types; check the diagnostic.
- A class with mutable state is not automatically sendable. Make it immutable, isolate it, or make it an actor.
- `@unchecked Sendable` promises safety without compiler proof. It must carry a written invariant and be tested under concurrency.
- `@preconcurrency import` downgrades errors from a not-yet-annotated dependency to warnings. It is a temporary migration tool with a named owner.

## Global values

`static var` mutable state is a classic race. Options:

- `static let` immutable value;
- `@MainActor static var` when main-bound;
- a global actor;
- `nonisolated(unsafe) static var` only with external synchronisation and justification.

## Strict-concurrency migration

Run it incrementally; do not flip the whole repository at once.

1. **Record the baseline.** Compiler and Xcode version, mode, checking level and warning count per module.
2. **Choose the order.** Leaf modules first, then shared models, then UI. Boundary types unblock everything after them.
3. **Raise checking one notch.** Minimal → targeted → complete, or enable individual upcoming features. Fix all warnings before moving on.
4. **Start at the boundaries.** Make model types value types or immutable; mark UI types `@MainActor`; convert shared mutable types to actors.
5. **Bridge legacy callbacks** with continuations rather than carrying callbacks inward.
6. **Use `@preconcurrency` deliberately** for dependencies you cannot change, with a note to remove it.
7. **Review each escape hatch.** `@unchecked Sendable`, `nonisolated(unsafe)` and `@preconcurrency` should be rare, commented and tested.
8. **Switch the target to Swift 6 mode** only when it is warning-clean, then keep it clean in CI.
9. **Record the result.** Modules migrated, remaining warnings, known non-sendable dependencies.

## Diagnostic decoder

| Message | Meaning | Fix |
|---|---|---|
| `actor-isolated ... can not be referenced from a nonisolated context` | Cross-domain access without `await` | `await` it, mark `nonisolated`, or move the caller |
| `main actor-isolated ... call in a synchronous nonisolated context` | UI call off the main actor | `@MainActor` the caller or `await MainActor.run` |
| `capture of 'x' with non-Sendable type` | Value crosses domains | Make it sendable, copy fields, or isolate it |
| `task-isolated value ... passed as strongly transferred` | Ownership ambiguity | Give the value one owner; avoid raw pointers |
| `sending 'x' risks causing data races` | Transfer violation | Stop using the value after the call, or restructure |
| `non-sendable type ... cannot cross actor boundary` | Class shared between actors | Convert to actor, immutable value, or synchronised type |
| `@MainActor` unnecessary / call to main-actor function from async | Over-annotation | Remove it where nothing main-bound is touched |

## Compatibility notes

- Swift 5 mode keeps these as warnings by default; Swift 6 mode promotes them to errors. The same code can build in one target and fail in another.
- Behaviour of defaults and specific flags changes between releases. Do not quote a flag spelling from memory; read the project's settings and the release notes for the installed toolchain.
- Dependencies may lag behind the app's language mode. Plan for `@preconcurrency` at the import boundary rather than downgrading the app.
