---
name: swift-tooling
description: "Use for the Swift build and test path: SwiftPM manifests, products and targets, dependency resolution and lockfiles, Xcode projects, schemes, build settings and destinations, XCTest and Swift Testing, SwiftLint/SwiftFormat/swift-format configuration, code coverage, and Objective-C/C interoperability. Discovers the toolchain, package graph and scheme before changing anything."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: swift
  category: languages
  kind: capability
---

# Swift tooling

## Purpose and activation

Use this capability when the code is fine but the path from source to verified artifact is not: a manifest that will not resolve, an Xcode scheme that builds the wrong target, tests that pass locally but not in CI, a lint gate that blocks a pull request, or an Objective-C header that breaks the Swift build.

The outcome is a reproducible build and test command, with the toolchain, package graph, scheme and destination recorded, and the result reported honestly as passed, failed or not run.

Activate when:

- `Package.swift` is added or changed, or resolution fails;
- `Package.resolved` drifts or a dependency version is duplicated;
- an Xcode project, workspace, scheme, build setting or destination is wrong;
- XCTest or Swift Testing does not run, is flaky, or needs coverage;
- a linter or formatter reports errors or is not configured;
- a bridging header, module map, `@objc` member or C API fails to build;
- CI and local builds disagree;
- a release configuration differs from debug in a way that matters.

## When not to use

- **Language semantics, optionals, generics, macros' expansion logic:** use `swift-language`.
- **Actor isolation, `Sendable`, task groups or cancellation:** use `swift-concurrency`.
- **App UI, signing, TestFlight, Keychain, entitlements:** use `ios` / `ios-release` / `ios-platform`.
- **Server deployment, containers, CI infrastructure:** use `devops-*`, `docker` or `github-actions`.
- **Test strategy beyond the Swift runners:** use `testing` or `testing-*`.
- **The broad "which Swift concern is this":** start with `swift`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Toolchain | `swift --version`; `xcodebuild -version`; `xcode-select -p`; `xcrun --find swift`. |
| Manifest | `// swift-tools-version:` line, package name, platforms, products, targets, dependencies, swiftSettings, plugins, macro targets. |
| Resolution | `Package.resolved` versions and revisions; `swift package show-dependencies`; duplicated majors. |
| Xcode | `.xcodeproj` or `.xcworkspace`, schemes (`xcodebuild -list`), configurations, `SWIFT_VERSION`, deployment targets, signing settings, test plans. |
| Dependencies | Source packages, binary XCFrameworks, CocoaPods (`Podfile.lock`) if a workspace, vendored code. |
| Tests | XCTest targets, Swift Testing usage, test plans, parallelisation, timeouts, coverage settings, simulator runtimes. |
| Lint/format | `.swiftlint.yml`, `.swiftformat`, `.swift-format`, plugin declarations, CI commands. |
| Interop | Bridging header path, module maps, `@objc`, C targets, generated interfaces. |
| CI commands | Exact build/test/lint invocations, Xcode version, destination, caching. |
| Acceptance | The green build, the passing test suite, the clean lint run, or the resolved graph. |

## Workflow

1. **Restate the outcome.** "`swift test` passes on macOS and the iOS simulator with the committed lockfile" is an outcome.
2. **Discover** the toolchain, manifest, scheme and destination. Capture baseline build/test output before editing.
3. **Classify** with the table below.
4. **Reproduce with the real command**, not an approximation. Copy the CI command and destination.
5. **Change one thing.** Manifest, scheme, setting or dependency revision; not all at once.
6. **Resolve deliberately.** After dependency changes, run resolution and review the `Package.resolved` diff.
7. **Run the narrow check first**, then the full suite: `swift build`, `swift test`, then `xcodebuild test` for the app.
8. **Verify both configurations** when the change can behave differently in debug and release.
9. **Report** the toolchain, graph, scheme/destination, commands run and their real results.

### Classification

| Evidence | Class | Move |
|---|---|---|
| Manifest parse or resolution error | SwiftPM | Fix tools version and declaration syntax; resolve |
| Duplicate dependency versions | Graph | Inspect `show-dependencies`; align constraints or remove a transitive pin |
| `no such module` | Target/scheme | Check target dependency and scheme, then resolution |
| Tests not discovered | Test target | Check `testTarget`, file membership, `@Test`/`XCTestCase`, test plan |
| Simulator or destination missing | Xcode | `xcrun simctl list`, `xcodebuild -showsdks`, choose an installed destination |
| Lint errors | Style gate | Read the rule; fix code or justify a config change |
| Bridging header failure | Interop | Fix imports, module maps, nullability |
| Works locally, fails in CI | Environment | Compare Xcode version, destination, lockfile, architecture |

## Correctness, security and operations

- **Pin what you ship.** Commit `Package.resolved` for apps, record the Xcode version, and build releases with the lockfile.
- **Manifest changes are code.** Review the resolved graph, not just the diff of `Package.swift`.
- **Duplicate transitive packages** can cause ambiguous symbols or unexpected version selection; inspect the graph.
- **Schemes and destinations are part of the test.** A test that runs on the wrong target proves nothing.
- **Test plans control parallelism, timeouts, sanitizers and coverage.** Read them instead of assuming defaults.
- **Lint and format configs are shared contracts.** Change a rule only with a reason, not to make a diff green.
- **Interop is an ownership boundary.** Objective-C and C APIs need nullability, memory and error-convention checks in both directions.
- **Binary dependencies are supply chain.** Record origin, checksum and update path.
- **Secrets do not belong in build settings or committed xcconfig files.** Check before logging build settings.
- **Signing identities and provisioning are release concerns.** Prepare; do not submit with production credentials.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Unresolvable manifest | `swift package resolve` error | Check tools version, URL/product spelling, platform constraints |
| Lockfile drift | `swift build` updates `Package.resolved` | Review and commit intentionally, or pin |
| `no such module` | Compile error | Target dependency → scheme → resolution, in that order |
| Scheme builds the wrong target | Tests pass for unused code | `xcodebuild -list`; select the shipping scheme |
| Destination unavailable | `xcodebuild` destination error | List simulators/SDKs and pick an installed one |
| Flaky parallel tests | Intermittent failure | Isolate shared state; disable parallelisation for those tests or fix the race |
| Coverage misleading | High number with untested branches | Read per-file coverage; do not treat the total as proof |
| Lint gate fails in CI only | Different SwiftLint/SwiftFormat version or config path | Pin the tool version and config |
| Bridging header breaks | Swift cannot see an ObjC symbol | Check header search paths, module map and nullability |
| Debug works, release crashes | Optimisation exposes undefined behaviour or a `#if DEBUG` dependency | Reproduce in release; remove the debug-only assumption |
| Binary framework architecture mismatch | Linker error | Build the right slices; check `lipo -info` |

When a simulator, SDK, package or tool is unavailable, stop and report the exact command and the missing piece.

## Verification and completion criteria

```bash
swift --version
xcodebuild -version
swift package describe
swift package show-dependencies
swift package resolve
swift build
swift test
swift test --enable-code-coverage
xcodebuild -list -workspace App.xcworkspace
xcodebuild -scheme App -destination 'platform=iOS Simulator,name=<device>' build test
# lint/format only when the project declares them
swiftlint lint --strict
swiftformat --lint .
```

Complete when:

- the toolchain, manifest tools version, resolved graph and scheme/destination are recorded;
- the failing command is reproduced with the real configuration;
- the fix is verified with the same command, in debug and release where relevant;
- the lockfile diff is reviewed and committed deliberately;
- tests pass, or failures are reported with logs;
- lint/format results are reported, not assumed;
- interop changes are verified in both directions or the gap is named;
- unrun checks and unavailable destinations are listed.

## Related first-party skills

- `swift` — family entry.
- `swift-language` and `swift-concurrency` — when a build error is really a language or isolation error.
- `ios`, `ios-release`, `ios-platform` — app targets, signing, submission.
- `testing`, `testing-unit`, `testing-integration` — test design beyond the Swift runners.
- `devops-ci-cd`, `github-actions-*` — pipeline mechanics.
- `package-managers`, `package-managers-other-ecosystems` — dependency policy beyond SwiftPM.
- `security-supply-chain` and `security-secrets` — dependency provenance and secret handling.

## External recommendations

None. `catalog/external-skills.yaml` has no verified Swift entry as of 2026-12-08; SwiftPM documentation and Apple's Xcode documentation are the authorities.

## Sources

- Swift Package Manager documentation. Accessed 2026-12-08. https://docs.swift.org/latest/documentation/packagemanagerdocs/
- Xcode 27 release notes. Accessed 2026-12-08. https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes
- Xcode 27.2 release notes. Accessed 2026-12-08. https://developer.apple.com/documentation/xcode-release-notes/xcode-27_2-release-notes
- Apple Developer releases: Xcode 27.2 (27B52) 2026-10-29; 27.3 RC 2026-12-07. Accessed 2026-12-08. https://developer.apple.com/news/releases/
- Swift.org install and release table: Swift 6.4.x line, current download 6.4.3 (2026-11-20). Accessed 2026-12-08. https://www.swift.org/install/macos/
- `swiftlang/swift` releases: 6.4.3 (2026-11-20). Accessed 2026-12-08. https://github.com/swiftlang/swift/releases

## Reference map

| File | Load when |
|---|---|
| [SwiftPM](references/swiftpm.md) | Manifest structure, targets and products, dependencies, resolution, resources and plugins |
| [Xcode and testing](references/xcode-and-testing.md) | Schemes, build settings, destinations, XCTest versus Swift Testing, coverage and linting |
| [Failure modes](references/failure-modes.md) | Diagnosing resolution, scheme, test, lint and interop failures |
| [Sources](references/sources.md) | Checking the version context behind a claim |
