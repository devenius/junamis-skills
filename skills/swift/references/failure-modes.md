# Failure modes

## Diagnostic order

1. Read the exact compiler message and the file/line. Swift errors often point at the consequence, not the cause.
2. Confirm the toolchain and language mode that produced it. The same code can be an error in Swift 6 mode and a warning in Swift 5 mode.
3. Decide the class: language, concurrency, tooling or platform.
4. Reduce to a minimal reproduction before changing production code.
5. Fix the boundary, not the symptom: do not add `!`, `try!`, `@unchecked Sendable` or `nonisolated(unsafe)` to silence a diagnostic you do not understand.

## Frequent failures

| Symptom | Common cause | Safe recovery |
|---|---|---|
| `value of optional type must be unwrapped` | Optional used where a value is required | `guard let`, `if let`, `??` with a real default, or restructure the API to avoid the optional |
| `generic parameter could not be inferred` | Ambiguous overload or an existential passed where a generic is required | Add type context, split the overload, or use `any` deliberately |
| `type does not conform to protocol` with a near-miss signature | Associated type or witness signature mismatch | Read the protocol requirement exactly; use a minimal conforming stub to isolate |
| `actor-isolated ... can not be referenced from a nonisolated context` | Cross-actor access without `await`, or wrong isolation attribute | See `swift-concurrency`; fix the boundary rather than removing the attribute |
| `capture of ... with non-Sendable type` | Value crosses an isolation domain | Make it `Sendable` with justification, or keep it within one domain |
| `no such module` | Missing target dependency, wrong scheme, or unresolved package | Check target dependencies, then resolution, then the scheme |
| Duplicate symbol at link time | Two targets define the same symbol, or a framework is linked twice | Inspect the dependency graph and linked libraries |
| Bridging header errors | Objective-C header not modular, missing import, conflicting nullability | Fix the header or module map; verify a Swift-to-ObjC call and an ObjC-to-Swift call |
| Tests pass locally, fail in CI | Different destination, SDK, simulator runtime or resolved graph | Reproduce with the CI destination and lockfile |
| Preview or simulator works, device fails | Architecture, entitlement, signing or availability difference | Build and run for the real destination |

## Retain cycles and lifetime bugs

- A closure stored on `self` that captures `self` strongly is the classic cycle. Use `[weak self]` only when the object may deallocate; use `unowned` only when lifetime is proven.
- A `Task` that captures `self` keeps it alive until the task finishes. Long-lived tasks need an explicit cancellation point.
- `AsyncStream` continuations must be finished or the consumer hangs forever.
- Verify with the memory graph or Instruments; do not declare a leak fixed from reading code alone.

## Reporting blocked work

When a toolchain, SDK, simulator, package or native library is missing, report:

- the exact command attempted and its output;
- what was verified instead;
- what remains unverified and which check would close it.

Never describe an unexecuted build, test or benchmark as passing.
