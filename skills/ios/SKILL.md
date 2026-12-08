---
name: ios
description: "Use for broad or mixed iOS work: identifying the installed Xcode, iOS SDK, Swift language mode and deployment target; deciding SwiftUI versus UIKit; checking Swift Package Manager or CocoaPods; reading project structure and signing setup; and selecting the right iOS capability. Family entry point to ios-ui, ios-architecture, ios-platform and ios-release; it does not replace them or the cross-platform mobile, Swift or testing skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ios
  category: mobile-desktop
  kind: framework
---

# iOS

## Purpose and activation

Treat iOS as a platform with several independent axes, not one framework. A request is shaped by at least: the Xcode and iOS SDK installed, the Swift language mode and concurrency checking, the deployment target, whether the app is SwiftUI or UIKit, how dependencies are managed, and which Apple capabilities the app uses. The recurring failure is advice that assumes the newest SDK while the project must still build on an older deployment target, or a Swift 6 concurrency error diagnosed as a UI bug.

The outcome is a scoped iOS change with a recorded toolchain and deployment target, a named UI stack, the smallest useful child skill, and verification on the destination that actually matters.

Activate when:

- the request names iOS or an Apple platform but the concern is not yet clear ("our iOS app is fragile", "make this production-ready");
- Xcode/SDK, Swift language mode, deployment target, SwiftUI/UIKit and dependency-manager concerns interact;
- a change may cross the app, extension, widget or background boundary;
- a project is migrating between SwiftUI and UIKit, between SPM and CocoaPods, or between Swift language modes;
- the same symptom could belong to architecture, platform capability, UI or release setup.

Deactivate once the task resolves to one capability; load that child directly. Do not carry the family for a color change.

## When not to use

- Pure Swift language or package work outside an app: use `swift` (planned) or `swift-language` (planned).
- Swift Concurrency design in isolation: use `swift-concurrency` (planned); use `ios-architecture` when app state, lifecycle and actor isolation interact.
- A screen's layout, navigation or accessibility: use `ios-ui`.
- App/module structure, state ownership or dependency injection: use `ios-architecture`.
- Keychain, persistence, notifications, background tasks, deep links or permissions: use `ios-platform`.
- Signing, TestFlight, App Store review or phased release: use `ios-release`.
- Cross-platform product strategy, offline rules, mobile security or UX that is not Apple-specific: use `mobile` and its children.
- Test strategy that is not iOS-specific: use `testing`.
- The user asks the agent to sign with production credentials, submit to App Store Connect or release to customers: prepare and hand off; see `ios-release`.

## Project discovery

Establish these before giving version-specific advice. Record the evidence, not a memory of "latest iOS".

| Area | Evidence to collect |
|---|---|
| Toolchain | `xcodebuild -version` and `xcode-select -p`; the active developer directory may be Command Line Tools rather than Xcode. As of 2026-12-08 the current stable is Xcode 27.2 (27B52), released 2026-10-29, requiring macOS Tahoe 26.6+. |
| SDK | `xcodebuild -showsdks`; Xcode 27.2 carries the iOS 27.2 SDK. The SDK is not the deployment target. |
| Swift | `swift --version` plus the project's `SWIFT_VERSION` build setting and any `SWIFT_STRICT_CONCURRENCY` / upcoming-feature flags. Xcode 27.2 ships the Swift 6.4 compiler; language modes Swift 6, 5, 4.2 and 4 are selectable. |
| Deployment target | `IPHONEOS_DEPLOYMENT_TARGET` per target and configuration; minimum OS on simulators/devices. Xcode 27.2 supports deployment targets iOS 15–27. |
| UI stack | Imports and file mix: `import SwiftUI` vs `import UIKit`, `@main` App/Scene vs `UIApplicationDelegate`/`SceneDelegate`, hosting controllers, representables. |
| Dependencies | `Package.swift`, `Package.resolved`, `Podfile`, `Podfile.lock`, `.xcworkspace` vs `.xcodeproj`, vendored frameworks, binary XCFrameworks. |
| Project shape | Targets, schemes, test plans, extensions, widgets, app groups, build configurations, generated vs committed project files (XcodeGen, Tuist, Bazel). |
| Capabilities | Entitlements, `Info.plist` usage strings, `PrivacyInfo.xcprivacy`, associated domains, push, background modes, Keychain sharing. |
| Signing | Team ID, bundle identifiers, automatic vs manual signing, provisioning profile type, certificate identities (`security find-identity -v -p codesigning`). |
| Checks | Exact build, test and lint commands; the current result on an unmodified tree; simulator and device destinations. |
| Acceptance | Observable behavior and the destination where it must be observed: simulator, physical device, TestFlight build or App Store build. |

If the toolchain, deployment target or UI stack cannot be established, stop before recommending APIs or commands. Report the missing evidence.

## Workflow

1. **Restate the outcome.** One or two sentences: what must be true for the user, on which iOS version and device class, and how it will be observed.
2. **Discover the platform state.** Complete the table above. Capture a baseline `xcodebuild -version`, `xcodebuild -showsdks` and a clean build/test result before editing.
3. **Classify the task.** UI, architecture/concurrency, platform capability, release, or cross-platform product. Name the single outcome that defines done.
4. **Select minimally.** Use the child table below. For each selected child record why it is needed; for each adjacent child record why it is not. A narrow task loads one child and at most one cross-domain skill.
5. **Decide the boundary.** State whether the change is app code only, or touches extensions, entitlements, background modes, privacy declarations, signing or the deployment target. Those boundaries change what can ship together.
6. **Preserve compatibility.** Check availability (`@available`, `#available`) against the deployment target before using a newer API. Do not raise the deployment target as an incidental fix.
7. **Implement or review.** Apply the smallest change that satisfies the outcome; keep unrelated refactoring out.
8. **Verify on the real destination.** Use the project's own build/test commands and the simulator or device that matches the claim. A simulator pass is not evidence for push, Keychain sharing, background execution or performance.
9. **Report.** State toolchain, deployment target, UI stack, changed files, evidence, untested devices and whether the work is complete or blocked. Stop before production signing or submission.

### Child selection

All four children are independently selectable. Never load all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `ios-ui` | SwiftUI/UIKit views, layout, navigation, animation, accessibility, Dynamic Type or HIG conformance shape the task. | The problem is state ownership or data flow behind the view. | `ios-architecture` |
| `ios-architecture` | App/module structure, MVVM/TCA/UDF choice, dependency injection, Swift Concurrency isolation, lifecycle or persistence boundaries shape the task. | The question is a single view's appearance. | `ios-ui` |
| `ios-platform` | Notifications, background tasks, Keychain, files, deep links, permissions, privacy manifests, widgets/extensions or URLSession networking are central. | The integration point is only a signing or capability-entitlement question. | `ios-release` |
| `ios-release` | Signing, provisioning, build numbers, TestFlight, App Store metadata/review, privacy declarations, phased release or rollback are central. | The build is red because of app code or a missing capability entitlement. | `ios-platform` |

### Cross-domain composition

Add a cross-domain skill only for a concern the task actually has:

- `mobile` for cross-platform product, offline, permission and release constraints that are not Apple-specific.
- `mobile-architecture`, `mobile-data`, `mobile-ux`, `mobile-performance`, `mobile-security`, `mobile-testing`, `mobile-release` for the generic version of a concern; the iOS child owns the Apple adaptation.
- `frontend-accessibility` for accessibility principles (perceivable, operable, understandable, robust); `ios-ui` owns VoiceOver, Dynamic Type and HIG specifics.
- `frontend-layout` for general layout reasoning; `ios-ui` owns SwiftUI/UIKit layout mechanics.
- `testing` for test strategy, `testing-unit`, `testing-integration`, `testing-end-to-end`, `testing-visual` for generic technique; `ios-release` owns XCTest/XCUITest and device specifics.
- `swift` (planned) and `swift-concurrency` (planned) for language and concurrency semantics that are not app-specific.

## Correctness, security and operations

**Correctness.** Distinguish SDK, deployment target and language mode: they move independently. Use `#available` for APIs newer than the deployment target. Swift 6 language mode makes concurrency violations compile errors; Swift 5 mode with strict concurrency makes them warnings. Do not "fix" an isolation error by adding `@MainActor` everywhere or by marking types `@unchecked Sendable`; first establish the intended isolation boundary.

**Project generation.** If the `.xcodeproj` is generated (XcodeGen, Tuist, Bazel), edit the source spec and regenerate; direct project edits are overwritten. Check whether `Package.resolved` and `Podfile.lock` are committed before changing dependency versions.

**Security and privacy.** Never put secrets in `Info.plist`, `UserDefaults` or the bundle; use the Keychain with an appropriate accessibility class. Declare only permissions and data collection the app uses, and keep `PrivacyInfo.xcprivacy`, `Info.plist` usage strings, entitlements and App Store Connect privacy answers consistent with the binary.

**Operations.** Keep development, TestFlight and production signing identities, bundle IDs and API environments isolated. A build result is evidence only when the exact scheme, configuration, destination and artifact are named.

Version-dependent advice: as of 2026-12-08, Xcode 27.2 / iOS 27.2 SDK / Swift 6.4 compiler are current; Xcode 27.3 and iOS 27.3 are release candidates. App Store uploads must target iOS 13+ (since 2026-09-09) and be built with Xcode 26+ using the iOS 26 SDK+ (since 2026-04-28). Verify both the installed toolchain and the current requirements page before relying on these.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| `xcodebuild` fails on a fresh shell | Check `xcode-select -p`; it may point at Command Line Tools. Select the Xcode app, then retry. |
| SDK mistaken for deployment target | Read `IPHONEOS_DEPLOYMENT_TARGET` and use `#available`; do not raise the target to silence a compile error without the owner's decision. |
| Swift 6 concurrency wall | Identify the isolation boundary, fix the model boundary, and migrate target-by-target; do not spray `@MainActor` or `@unchecked Sendable`. |
| Generated project overwritten | Move the change into the generator spec and regenerate. |
| CocoaPods and SPM mixed | Determine which workspace is opened and which lockfile owns each dependency; deintegrate deliberately, not by deleting files. |
| SwiftUI/UIKit idiom mismatch | Establish the owning screen and the lifecycle; bridge through `UIHostingController` or `UIViewRepresentable` instead of mixing paradigms in one file. |
| Capability works in simulator only | Permissions, push, Keychain sharing and background tasks need a signed device build; retest there. |
| Privacy rejection or mismatch | Reconcile usage strings, privacy manifest, entitlements and App Store Connect answers; escalate legal questions instead of guessing. |
| Unverified build/store claim | Report exactly what was run and what was not. Never present a conditional guess as observed evidence. |

## Verification and completion criteria

Run the project's own commands and record exact output. Typical evidence, adjusted to the project:

```bash
xcodebuild -version
xcodebuild -showsdks
swift --version
xcodebuild -showBuildSettings -scheme <scheme> | rg 'IPHONEOS_DEPLOYMENT_TARGET|SWIFT_VERSION|PRODUCT_BUNDLE_IDENTIFIER'
xcodebuild build -scheme <scheme> -destination 'platform=iOS Simulator,name=<device>'
xcodebuild test -scheme <scheme> -destination 'platform=iOS Simulator,name=<device>'
```

Add the task-specific check: a device build for permissions, push, Keychain or background behavior; a clean archive for signing work; an internal TestFlight build for release work; an accessibility audit for UI work.

Complete when:

- the Xcode, SDK, Swift language mode and deployment target are recorded with evidence;
- the UI stack and dependency manager are established;
- the selected child and deliberately rejected children are justified;
- availability is handled for the deployment target;
- privacy, capability and signing implications are addressed or explicitly deferred;
- the relevant checks ran and their results are reported;
- untested devices, unverified assumptions and residual risk are listed;
- production signing and App Store submission remain owner actions.

## Related first-party skills

Load on demand; none is mandatory. If a named skill is absent in the installed set, apply this family's method and record the gap.

- `ios-ui`, `ios-architecture`, `ios-platform`, `ios-release` — selectable children, chosen with the table above.
- `mobile` and `mobile-architecture`, `mobile-data`, `mobile-ux`, `mobile-performance`, `mobile-security`, `mobile-testing`, `mobile-release` — cross-platform product concerns; this family owns only the Apple adaptation.
- `frontend-accessibility`, `frontend-layout`, `frontend-navigation` — general interface principles when the question is not Apple-specific.
- `swift` (planned), `swift-language` (planned), `swift-concurrency` (planned), `swift-tooling` (planned) — language, concurrency and package semantics.
- `testing` and its children — test strategy; `ios-release` owns XCTest/XCUITest and device specifics.
- `security-secrets` — secret custody and leakage response.
- `devops-deployment` — deployment verification when CI/CD is the actual concern.

## External recommendations

None. `catalog/external-skills.yaml` lists no iOS- or Swift-specific external recommendation as of 2026-12-08. Do not install, copy or bundle external guidance; use Apple's documentation, the Swift project, and this family's children instead.

## Sources

- Apple, *SDK and system requirements* (Xcode 27.2, Swift 6.4 compiler, iOS 27.2 SDK, deployment targets iOS 15–27): https://developer.apple.com/support/xcode. Accessed 2026-12-08.
- Apple, *Releases* (Xcode 27.2 build 27B52 on 2026-10-29; iOS 27.2; Xcode 27.3 RC and iOS 27.3 RC on 2026-12-07): https://developer.apple.com/news/releases/. Accessed 2026-12-08.
- Apple, *Xcode 27 Release Notes*: https://developer.apple.com/documentation/Xcode-Release-Notes/xcode-27-release-notes. Accessed 2026-12-08.
- Apple, *Upcoming requirements* (target iOS 13+ since 2026-09-09; Xcode 26+/iOS 26 SDK+ since 2026-04-28): https://developer.apple.com/news/upcoming-requirements/. Accessed 2026-12-08.
- Swift.org, *Install Swift* (6.4.3): https://www.swift.org/install/. Accessed 2026-12-08.
- CocoaPods, *Releases* (1.17.0, 2026-07-06): https://github.com/CocoaPods/CocoaPods/releases. Accessed 2026-12-08.
- The project's installed Xcode, SDK, `Package.resolved`/`Podfile.lock` and build settings are authoritative for what applies.

## Reference map

| File | Load when |
|---|---|
| [Platform landscape](references/platform-landscape.md) | Establishing Xcode/SDK/Swift/deployment target, choosing SwiftUI vs UIKit, or deciding SPM vs CocoaPods |
| [Child selection](references/child-selection.md) | Mapping a mixed request to one iOS child plus optional cross-domain skills |
| [Failure modes](references/failure-modes.md) | Diagnosing toolchain, project-generation, concurrency, signing or simulator-vs-device confusion |
| [Sources](references/sources.md) | Checking the exact Apple/Swift page, version and retrieval date behind a claim |
