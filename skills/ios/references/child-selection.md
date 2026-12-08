# Child selection

Load when a request mixes concerns and you need to choose one iOS child plus at most a small cross-domain set.

## Selection procedure

1. Name the deliverable in one sentence.
2. Identify the dominant concern: interface, code structure, platform capability, or shipping.
3. Pick the child that owns that concern.
4. Add a cross-domain skill only if a second concern is real and not covered by the child.
5. Record why each rejected sibling is not needed.

Loading every child is an anti-pattern. So is using a child as a folder of links.

## Scenario table

| Request | Primary | Add | Why |
|---|---|---|---|
| "The list stutters while scrolling images." | `ios-ui` | `mobile-performance` | Rendering and layout first; measure on device before optimizing. |
| "We want to adopt Swift 6 concurrency in this feature." | `ios-architecture` | `swift-concurrency` (planned) | Isolation and state ownership are app-architecture decisions; language semantics belong to Swift. |
| "Move our tokens from UserDefaults to Keychain." | `ios-platform` | `mobile-security`, `security-secrets` | Keychain accessibility and migration; secret-handling policy. |
| "TestFlight build is rejected for missing privacy info." | `ios-release` | `ios-platform` | Submission workflow plus privacy manifest/usage-string correctness. |
| "Navigation is a mess after the redesign." | `ios-ui` | `frontend-navigation` | SwiftUI/UIKit navigation structure; general navigation principles. |
| "Should we use TCA or MVVM?" | `ios-architecture` | `software-architecture` | App-level tradeoff; general architecture method. |
| "Push notifications never arrive on device." | `ios-platform` | `ios-release` | Entitlement, APNs, permission and capabilities often span both. |
| "Our app is slow to launch." | `ios` | `mobile-performance`, then a child | Start broad: establish toolchain and architecture; narrow after measurement. |
| "Make the whole app production-ready." | `ios` | `mobile`, `mobile-security`, `mobile-testing` | Product-level scope; the family selects the iOS work. |
| "Dynamic Type breaks our checkout screen." | `ios-ui` | `frontend-accessibility` | SwiftUI/UIKit scaling plus accessibility principles. |
| "Widget and app disagree about saved data." | `ios-platform` | `ios-architecture` | App group, shared container and persistence boundary meet here. |
| "Migrate CocoaPods to SPM." | `ios` | `ios-release` if signing/CI changes | Toolchain and project shape first. |

## Boundary rules

- `ios-ui` owns presentation, navigation, animation and accessibility of the interface. It does not own the model or the network call behind it.
- `ios-architecture` owns module/app structure, state ownership, dependency injection, concurrency isolation, lifecycle and persistence boundaries. It does not own Apple capability wiring or signing.
- `ios-platform` owns Apple frameworks and system integration: notifications, background work, Keychain, files, deep links, permissions/privacy manifests, widgets/extensions, URLSession.
- `ios-release` owns producing and shipping a build: signing, provisioning, versioning, TestFlight, App Store metadata and review, privacy declarations, phased release and rollback.
- `mobile*` owns cross-platform product method. If the answer would be identical on Android, it belongs there; if it changes because of Apple APIs or review rules, it belongs here.

## Cross-domain picks that are usually wrong

- Loading `mobile` for every iOS task: it adds nothing when the concern is SwiftUI layout.
- Loading `testing` and `ios-release` together for a test-writing task: `testing` covers strategy, `ios-release` covers XCTest/XCUITest and device/CI specifics; use one.
- Loading `frontend` (web) wholesale for an iOS screen: prefer `frontend-accessibility`, `frontend-layout` or `frontend-navigation` only when the principle is platform-neutral.
- Loading `swift` for an app-structure question: language semantics are not architecture.

## Handoff sentence

When handing to a child, write: "Using `<child>` for `<concern>`; `<other>` is out of scope because `<reason>`." This keeps the boundary visible to the user and to the next agent.
