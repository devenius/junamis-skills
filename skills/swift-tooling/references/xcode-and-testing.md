# Xcode and testing

## Xcode project discovery

```bash
xcodebuild -version
xcodebuild -showsdks
xcodebuild -list -workspace App.xcworkspace
xcodebuild -showBuildSettings -scheme App | rg 'SWIFT_VERSION|DEPLOYMENT_TARGET|PRODUCT_BUNDLE_IDENTIFIER'
xcrun simctl list devices available
```

- Prefer a workspace when a project uses SwiftPM or CocoaPods; `-project` ignores workspace dependencies.
- A scheme selects targets, configuration, test action and launch action. Tests can pass for a target that is not shipped.
- `-showBuildSettings` is the ground truth for the effective value of a setting, after inheritance and xcconfig.
- Destinations are exact: an unavailable simulator name makes `xcodebuild` fail or fall back to a different device. List installed runtimes first.

## Build settings that matter

| Setting | Why it matters |
|---|---|
| `SWIFT_VERSION` | Language mode per target; can differ across the app and extensions |
| `SWIFT_STRICT_CONCURRENCY` | Concurrency checking level |
| `*_DEPLOYMENT_TARGET` | Availability of APIs |
| `SWIFT_OPTIMIZATION_LEVEL` | Debug vs release behaviour |
| `ENABLE_TESTABILITY` | Whether tests can see internal symbols |
| `CODE_SIGNING_ALLOWED` / team | Whether a build needs signing |
| `OTHER_SWIFT_FLAGS` | Upcoming features, warnings-as-errors |
| `GCC_PREPROCESSOR_DEFINITIONS` / `SWIFT_ACTIVE_COMPILATION_CONDITIONS` | `DEBUG` and feature flags |

Use `.xcconfig` files for shared settings, but remember they are committed text: no secrets.

## XCTest

```swift
import XCTest
final class ParserTests: XCTestCase {
    func testRejectsEmptyInput() throws {
        XCTAssertThrowsError(try Parser().parse("")) { error in
            XCTAssertEqual(error as? ParseError, .empty)
        }
    }
    func testLoadsItem() async throws {
        let item = try await Loader().load(id)
        XCTAssertEqual(item.id, id)
    }
}
```

- Test discovery depends on the class inheriting `XCTestCase` and methods starting with `test`.
- Async tests are `async throws`; add timeouts so hangs fail.
- `XCTSkip` documents an unavailable destination instead of silently passing.
- UI tests need a booted simulator and are slower; isolate them from unit tests.

## Swift Testing

```swift
import Testing

@Suite("Parser")
struct ParserTests {
    @Test("rejects empty input", arguments: ["", "   "])
    func rejectsEmpty(_ input: String) {
        #expect(throws: ParseError.self) { try Parser().parse(input) }
    }

    @Test(.disabled("needs simulator"))
    func deviceOnly() { ... }
}
```

- Declarative `@Test`/`@Suite` functions with `#expect` and `#require`.
- Parameterised tests via `arguments:`.
- Traits such as tags, time limits and disabled conditions.
- XCTest and Swift Testing can coexist; check the test plan for how each is run.
- Availability depends on the Xcode and Swift toolchain; confirm before migrating.

## Test plans and coverage

- Test plans configure parallelisation, timeouts, sanitizers, language and region, and which tests run.
- Coverage is a tool, not a target: read per-file numbers and uncovered error paths.
- Reproduce flaky tests by running them repeatedly, in parallel and in isolation before changing code.

## Linting and formatting

| Tool | Config | Typical command |
|---|---|---|
| SwiftLint | `.swiftlint.yml` | `swiftlint lint --strict` |
| SwiftFormat | `.swiftformat` | `swiftformat --lint .` |
| swift-format | `.swift-format` | `swift format lint --recursive .` (confirm subcommand for your toolchain) |

- Pin tool versions in CI; a newer rule set can fail an unchanged tree.
- Do not disable a rule to make a diff green without a reason.
- Formatting and linting are separate: formatting rewrites, linting reports.

## Objective-C and C interoperability

- A bridging header exposes Objective-C to Swift in an app target; SwiftPM uses a target with mixed sources or a C target with a module map.
- `@objc` exposes Swift members to Objective-C; the type must be compatible (often an `NSObject` subclass).
- Nullability annotations (`nonnull`, `nullable`, `NS_ASSUME_NONNULL_BEGIN`) determine Swift optionality.
- Swift errors bridge to `NSError` when the error conforms appropriately; Objective-C error pointers import as `throws`.
- Verify both directions: an ObjC call from Swift and a Swift call from ObjC.

## CI alignment

Compare, in this order: Xcode version, Swift version, destination, lockfile, architecture and signing. Most "works locally" failures are one of those five.
