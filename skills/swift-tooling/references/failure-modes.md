# Failure modes

## SwiftPM

| Failure | Detection | Recovery |
|---|---|---|
| Manifest syntax error | `Package.swift` fails to parse | Check the tools version and the exact API for that version |
| Unresolved dependency | `swift package resolve` reports a version conflict | Read the constraint chain; align ranges; remove a transitive pin |
| Product not found | `no such module` at build time | Depend on the product, not the package; check the product name |
| Duplicate package versions | `show-dependencies` shows two majors | Align constraints; check transitive dependencies |
| Lockfile silently updates | Working tree changes after build | Review `Package.resolved` diff; pin or commit deliberately |
| `unsafeFlags` rejected | Error when consumed as a dependency | Remove it from library targets |
| Resource missing at runtime | `Bundle.module` returns nothing | Check `.process` versus `.copy` and the resource path |
| Plugin or macro target not built | Expansion missing | Check target type, dependency and product wiring |

## Xcode

| Failure | Detection | Recovery |
|---|---|---|
| Wrong scheme | Tests pass for code not shipped | `xcodebuild -list`; choose the shipping scheme |
| Wrong destination | "Unable to find a destination" or a different device used | `xcrun simctl list devices available`; pass an exact destination |
| Workspace ignored | Missing modules that exist in the workspace | Use `-workspace`, not `-project` |
| Build setting surprise | A setting differs from the project file | `xcodebuild -showBuildSettings`; check xcconfig inheritance |
| Signing failure | "No signing certificate" in CI | `CODE_SIGNING_ALLOWED=NO` for build-only jobs; real signing only in release |
| Debug-only success | Release crashes or behaves differently | Reproduce in release; remove `#if DEBUG` assumptions and undefined behaviour |
| Stale derived data | Impossible errors after a branch switch | Clean derived data and rebuild |

## Tests

| Failure | Detection | Recovery |
|---|---|---|
| Tests not discovered | Zero tests run | Check test target membership, `XCTestCase`, `test` prefix, `@Test`, and the test plan |
| Async test hangs | CI times out | Add a timeout; find an unresumed continuation or unawaited task |
| Flaky in parallel | Intermittent failure | Find shared global state; isolate or serialise those tests |
| Passes in isolation, fails in suite | State leak | Reset singletons and filesystem between tests |
| Coverage high but branches untested | Number without error-path coverage | Read per-file coverage; add failure-path tests |
| UI test needs a device that is absent | Destination error | Skip with a reason; do not report a pass |

## Lint and format

| Failure | Detection | Recovery |
|---|---|---|
| CI lint differs from local | Tool version or config path differs | Pin the version; pass the config explicitly |
| Formatting churn hides a real diff | Whole-file rewrite | Format in a separate commit |
| Rule disabled without reason | Config diff with no explanation | Justify, or fix the code |

## Interop

| Failure | Detection | Recovery |
|---|---|---|
| Bridging header not found | Swift cannot see ObjC symbols | Check the header path, search paths and target membership |
| Nullability mismatch | Unexpected optionals in Swift | Add `NS_ASSUME_NONNULL` or explicit annotations |
| ObjC selector collision | Duplicate symbol or wrong method called | Rename with `@objc(customName:)` |
| Swift class not visible to ObjC | Runtime "unknown class" or compile error | Subclass `NSObject`, mark `@objc`, check the generated header |
| C pointer lifetime | Crash or corruption after return | Copy into owned storage; never store an unowned pointer |

## Reporting

When a simulator, SDK, package or tool is unavailable, report the exact command and the missing piece, and state what was verified instead. Never report a build, test, lint run or coverage result that was not produced.
