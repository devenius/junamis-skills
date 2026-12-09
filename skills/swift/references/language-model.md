# Language and routing model

## Three axes, not one

A Swift request is shaped by three independent axes. Name them before choosing work.

| Axis | Question | Owner |
|---|---|---|
| Language | Is the problem in the type system, value semantics, optionals, protocols, generics, macros or errors? | `swift-language` |
| Concurrency | Is the problem in tasks, isolation, `Sendable`, cancellation or the main actor? | `swift-concurrency` |
| Tooling | Is the problem in SwiftPM, Xcode, tests, linters or interop? | `swift-tooling` |

A fourth axis is platform: SwiftUI, UIKit, signing, Keychain, push and background execution belong to `ios*` or `mobile*`, not to this family. The Swift family keeps only the language and package seam.

## Routing rules

1. Discover first. The same error text means different things in Swift 5 and Swift 6 language modes.
2. If the task names one concern, load that child directly. Do not carry the family.
3. If two concerns interact, load both children and keep their changes separate so each can be verified.
4. If the task is an app task, route to `ios*` even when it is written in Swift.
5. If the task is not Swift-specific at all, hand off to `software-engineering`, `testing` or `devops-*`.

## Common mixed cases

| Symptom | Likely classes | First move |
|---|---|---|
| "It compiles in Xcode but not with `swift build`" | Tooling (different toolchain or manifest), maybe language mode | Compare `swift --version` with `xcodebuild -version`; inspect `// swift-tools-version` |
| "Actor-isolation error after adding a `@MainActor` view model" | Concurrency, app architecture | Identify the isolation boundary first, then whether the fix belongs in `swift-concurrency` or `ios-architecture` |
| "Generic function fails to accept a protocol value" | Language | Distinguish `some` (opaque result) from `any` (existential) and associated-type constraints |
| "Macro expands to nothing" | Language (macro definition), tooling (build) | Check the macro target dependency and the `#externalMacro` module name before rewriting the expansion |
| "Tests pass locally, fail in CI" | Tooling | Compare destinations, SDKs, simulator runtimes and resolved package graph |
| "Memory grows in a long-running task" | Concurrency and ARC | Look for retained task references, unbroken capture cycles and unbounded child tasks |

## What this family does not do

- It does not replace app-platform guidance for Apple UI frameworks.
- It does not restate general software engineering, testing or security practice; it links to it.
- It does not assume the newest Swift or Xcode is installed. Every recommendation is gated on discovery.
- It does not treat a plan or a child's absence as implemented guidance. If a child is unavailable, say so and apply the closest general rule.
