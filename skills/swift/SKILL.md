---
name: swift
description: "Use when a Swift task is broad or mixed: discovering the installed Swift toolchain, Xcode and language mode (Swift 5 vs 6); choosing between language design, concurrency and package/Xcode tooling; or when a failure crosses value semantics, isolation and build boundaries. Family entry point that routes to swift-language, swift-concurrency or swift-tooling, and to ios* for app concerns, without loading every child."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: swift
  category: languages
  kind: language
---

# Swift

## Purpose and activation

Use this family to turn a vague Swift request into a scoped, verifiable change. Swift behaviour is decided by three things that are usually discovered separately: the toolchain and language mode, the concurrency model in force, and the package or Xcode build that produces the artifact. This entry point establishes those facts, classifies the problem, and selects the smallest child that can finish it.

The outcome is a decision or change that names the Swift and Xcode versions, the language mode, the platform deployment targets and the package/Xcode boundary, and is checked with the project's own commands. Never state a version-dependent API, attribute or default from memory.

Activate when:

- the task says "Swift" but not which concern ("make this idiomatic", "why does this not compile", "review this package");
- several concerns interact, such as an actor-isolation error inside a target that is also built with an older language mode;
- a new package, target, module or platform boundary must be chosen;
- the same symptom could be language, concurrency or tooling (compiles in Xcode but fails under `swift build`, or passes debug but warns under strict concurrency);
- a review must separate a language guarantee from a concurrency or build assumption;
- the work touches an Apple app and it is unclear whether it belongs to Swift or to the iOS/mobile platform skills.

Deactivate once the task resolves to one concern; load that capability directly instead of carrying the family.

## When not to use

- **Optionals, value/reference semantics, protocols, generics, result builders, macros or error handling:** use `swift-language`.
- **async/await, task groups, actors, isolation, `Sendable`, cancellation or strict-concurrency migration:** use `swift-concurrency`.
- **SwiftPM, Xcode schemes and build settings, XCTest/Swift Testing, linters, formatters or Objective-C interoperability:** use `swift-tooling`.
- **App screens, navigation, signing, TestFlight, Keychain, push or background modes:** use `ios` and its children (`ios-ui`, `ios-architecture`, `ios-platform`, `ios-release`), or `mobile` for cross-platform product concerns.
- **Server-side Swift framework behaviour:** use the matching backend skill if present; otherwise apply general service rules and record the gap.
- **Test strategy beyond the Swift runners:** use `testing` or a `testing-*` skill.
- **Container, pipeline, rollout or infrastructure:** use `devops-*`, `docker` or `kubernetes`.
- **A general refactor, review or delivery decision:** use `software-engineering` or `software-engineering-code-review`.
- **A live incident:** stabilise with `reliability-*` first.

## Project discovery

Record evidence before recommending anything. Every later claim inherits these facts.

| Area | Evidence to collect |
|---|---|
| Toolchain | `swift --version`; `xcodebuild -version` and `xcode-select -p` when Xcode is involved; `swiftly` or installed toolchains; CI and container toolchains separately. |
| Language mode | `SWIFT_VERSION` build setting, `swiftLanguageModes`/`swiftLanguageMode` in `Package.swift`, and any upcoming-feature flags such as strict-concurrency toggles. Swift 5 and Swift 6 modes coexist in one repository. |
| Concurrency checking | `SWIFT_STRICT_CONCURRENCY` level (minimal, targeted, complete) and whether the code is in Swift 6 mode. Record existing warnings before changing anything. |
| Platform targets | `IPHONEOS_DEPLOYMENT_TARGET`, `MACOSX_DEPLOYMENT_TARGET`, `platforms:` in the manifest, and the oldest supported OS. The SDK version is not the deployment target. |
| Build system | `Package.swift` with its `// swift-tools-version:` line, `Package.resolved`, `.xcodeproj`/`.xcworkspace`, schemes, test plans, and any generator (XcodeGen, Tuist, Bazel). |
| Layout | Executable and library targets, test targets, macro and plugin targets, resources, `@main` entry points, extensions and app targets. |
| Dependencies | Direct and transitive packages, pinned revisions, binary XCFrameworks, path dependencies and duplicated versions. |
| Interop | Bridging header, `@objc` members, `NSObject` subclasses, C modules, nullability annotations, generated bindings. |
| Commands | Exact `swift build`, `swift test`, `xcodebuild build`/`test`, lint and format commands, destinations and configurations used in CI; the current result on an unmodified tree. |
| Acceptance | The observable guarantee: a failing test that passes, a clean strict-concurrency build, a warning-free lint run, a binary that launches on a named simulator or OS. |

If the toolchain, language mode or deployment target cannot be established, stop before recommending APIs or flags.

## Workflow

1. **Restate the outcome.** One or two sentences: what must be true for the user, on which platforms, and how it will be observed. "The package builds in Swift 6 mode with no data-race warnings and its tests pass on macOS and iOS simulator" is an outcome.
2. **Discover.** Complete the table above. Capture a baseline build, test and warning count with the project's own commands before editing.
3. **Classify.** Use the failure-class table below. A mixed request is normal at family level; name each class and its owner.
4. **Select minimally.** Load one child unless the evidence genuinely spans two. Never load all three because the repository is written in Swift.
5. **Bound the change.** Apply the smallest change that satisfies the outcome. Keep language, concurrency and build changes separate where possible so each can be verified independently.
6. **Preserve compatibility.** Check `@available`/`#available` against the deployment target, and `#if swift(>=...)`/`#if compiler(>=...)` before using newer syntax. Do not raise the deployment target or language mode as an incidental fix.
7. **Verify at the real edge.** Run the project's build and tests for each supported platform and language mode; a simulator pass is not evidence for device-only behaviour.
8. **Report.** State the toolchain, language mode, deployment targets and package facts, the selected child, the evidence produced, and what remains unverified.

### Failure-class selection

| Class | Evidence | Capability | Typical deliverable |
|---|---|---|---|
| Language semantics | Type-checker error, optional misuse, protocol/generic constraint, macro expansion failure, unhandled error | `swift-language` | Smaller type, clearer protocol, precise generic constraint, typed error, regression test |
| Concurrency | Actor-isolation error, `Sendable` warning, task hang, lost cancellation, main-thread violation | `swift-concurrency` | Correct isolation boundary, `Sendable` conformance with justification, cancellation path, timeout test |
| Build/tooling | Manifest resolution failure, scheme or destination mismatch, test runner issue, lint/format gate, interop link error | `swift-tooling` | Fixed manifest, pinned toolchain, correct scheme/destination, reproducible build evidence |
| App/platform | UIKit/SwiftUI, signing, entitlements, Keychain, push, background execution dominates | `ios` / `ios-*`, `mobile` / `mobile-*` | Delegate the platform decision; keep the Swift seam thin |
| General engineering | Process, review or refactoring discipline, not Swift | `software-engineering` | Hand off; do not invent a Swift-specific cause |

If a child is unavailable, apply this family's rules and the closest reference, state which specialist guidance is missing, and do not present the fallback as equivalent.

## Correctness, security and operations

- **Value semantics are a design tool.** Prefer `struct` and `enum` for model types; reach for `class` or `actor` only for identity, shared mutation or lifetime. Understand copy-on-write before assuming a copy is free.
- **The type system is the first test.** Make invalid states unrepresentable (enum with associated values, newtype, non-optional invariants) before adding runtime checks.
- **Optionals are not an error channel.** Use `guard let`/`if let` for absence and `throws`/`Result` for failure; do not force-unwrap in library code without a proven invariant.
- **Isolation is a safety property.** Never silence a concurrency diagnostic with `@unchecked Sendable` or `nonisolated(unsafe)` without a written justification and a test that exercises the shared state.
- **ARC has cost and cycles.** Watch closure captures and delegate properties; verify with Instruments or the memory graph rather than guessing.
- **Interop crosses an ownership boundary.** Objective-C and C APIs need explicit nullability, memory-management and error-convention checks before changing them.
- **Pin the toolchain for reproducibility.** A committed `Package.resolved`, a recorded Xcode version and a CI toolchain avoid "works on my machine".
- **Treat dependencies as supply chain.** Review added packages, keep lockfile diffs visible, and prefer pinned versions over floating branches.
- **Do not use production credentials, data or traffic in tests.**

Version-dependent advice: language mode, strict-concurrency defaults, typed throws, noncopyable types, macro support, package manifest APIs and Swift Testing availability all depend on the toolchain and mode. Confirm both before asserting.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Toolchain differs from the project's expectation | Build uses syntax the CI compiler rejects, or Xcode and `swift` disagree | Record both versions; align deliberately or pin with a toolchain file; do not silently raise the requirement |
| Language mode mismatch | A target builds in Swift 6 mode while a dependency is Swift 5 | Read each target's mode; migrate incrementally; do not flip the whole repo at once |
| Strict-concurrency warning treated as noise | Warnings suppressed rather than fixed | Fix isolation or `Sendable` at the boundary; suppress only with documented justification |
| Manifest resolution drift | `swift build` resolves a different graph than the lockfile | Inspect `Package.resolved` and `swift package show-dependencies`; resolve and commit intentionally |
| Scheme or destination wrong | Tests pass for a target the user does not ship | List schemes and destinations; run the real one; report which was used |
| Bridging-header break | Objective-C symbols disappear from Swift | Check header imports, module maps and build settings; verify both directions |
| Retain cycle or leak | Memory grows, Instruments shows abandoned memory | Break the cycle with weak/unowned where justified; verify with the memory graph |
| Broad refactor for a narrow defect | Diff touches unrelated modules and cannot be verified | Bound the change; add a characterization test first |

When a toolchain, simulator, SDK, package or native dependency is unavailable, stop and report the blocker with the exact command attempted. Never claim a build, test, lint run or benchmark passed when it was not executed.

## Verification and completion criteria

Use the project's commands, not substitutes. Distinguish **passed**, **failed** and **not run**.

```bash
swift --version
xcodebuild -version          # when Xcode is the build system
xcode-select -p
swift package describe
swift package show-dependencies
swift build
swift test
xcodebuild -list -project App.xcodeproj
xcodebuild -scheme App -destination 'platform=iOS Simulator,name=<device>' test
```

Complete when:

- the toolchain, language mode, concurrency-checking level, deployment targets and build system are recorded;
- the failure class is named and the selected child (or fallback) is justified;
- the project's build and tests pass for the claimed platform and mode, or failures are reported honestly;
- a concurrency change has isolation reasoning and a test when task lifetime changes;
- an interop change is verified in both directions or the gap is named;
- version-gated advice cites the toolchain and language mode that support it;
- remaining risk and the next check are listed, and no unrun check is reported as passed.

## Related first-party skills

Children are independently selectable; never require all of them.

- `swift-language` — optionals, value and reference semantics, protocols, generics, result builders, macros, error handling and version-gated features.
- `swift-concurrency` — async/await, structured concurrency, actors and isolation, `Sendable`, task groups, cancellation and strict-concurrency migration.
- `swift-tooling` — SwiftPM, Xcode integration, XCTest and Swift Testing, linters/formatters, build configuration and Objective-C interoperability.
- `ios` and `ios-*` — app-level UI, architecture, platform capabilities and release; load when the work is an Apple app rather than the Swift language or package.
- `mobile` and `mobile-*` — cross-platform product, data, security and UX concerns.
- `software-engineering`, `software-engineering-code-review` — general change and review discipline.
- `testing`, `testing-*` — test strategy beyond the Swift runners.
- `observability` and `observability-*` — logging, metrics and tracing once the app is instrumented.

## External recommendations

None. `catalog/external-skills.yaml` has no verified Swift entry as of 2026-12-08. The Swift documentation, the Swift Programming Language book and Apple's Xcode documentation are the authorities. No external skill is required, bundled or silently applied.

## Sources

- Swift.org macOS install page and release table: Swift 6.4.2 (2026-10-29), 6.4.1 (2026-10-12), 6.4.0 (2026-09-14). Accessed 2026-12-08. https://www.swift.org/install/macos/
- `swiftlang/swift` release tags: Swift 6.4.3 released 2026-11-20. Accessed 2026-12-08. https://github.com/swiftlang/swift/releases
- Apple Developer releases: Xcode 27.2 (27B52) on 2026-10-29; Xcode 27.3 RC (27C47) on 2026-12-07. Accessed 2026-12-08. https://developer.apple.com/news/releases/
- Xcode 27 release notes: Xcode 27 includes Swift 6.4 and the iOS 27 family of SDKs; requires macOS Tahoe 26.6 or later. Accessed 2026-12-08. https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes
- Xcode 27.2 release notes. Accessed 2026-12-08. https://developer.apple.com/documentation/xcode-release-notes/xcode-27_2-release-notes
- The Swift Programming Language (canonical documentation). Accessed 2026-12-08. https://docs.swift.org/swift-book/
- Swift Package Manager documentation. Accessed 2026-12-08. https://docs.swift.org/latest/documentation/packagemanagerdocs/

Version caveat: 6.4.3 is the latest toolchain download on swift.org, while Xcode 27.2 bundles the 6.4 line. Patch releases can differ between the two, so always record the exact compiler reported by `swift --version` rather than the marketing version.

## Reference map

| File | Load when |
|---|---|
| [Language and routing model](references/language-model.md) | Classifying a mixed request, choosing among the three children, or deciding whether an app concern belongs to `ios*` |
| [Toolchain, language mode and versions](references/toolchain.md) | Establishing compiler, Xcode, language mode and deployment targets before recommending anything |
| [Failure modes](references/failure-modes.md) | Diagnosing a language, concurrency, build or interop failure and deciding how to recover or report a blocker |
| [Sources](references/sources.md) | Checking which version or release note supports a claim, or recording discovery evidence |
