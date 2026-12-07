---
id: ios
status: planned
kind: framework
category: mobile-desktop
family: ios
title: "Build native iOS applications"
updated: 2026-12-07
---

# `ios` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Build native iOS applications. This framework is part of the `ios` family in the `mobile-desktop` category. It is a family entry point that selects children and relevant cross-domain capabilities.

Children to select from: `ios-ui`, `ios-architecture`, `ios-platform`, `ios-release`. The family must not require all of them.

Technology anchors to verify against the installed version: SwiftUI vs UIKit; state/lifecycle/observation; NavigationStack; Keychain/Core Data; URLSession; permissions/privacy; XCTest/XCUITest; signing/TestFlight.

## Activation boundary

- Positive: in a ios project, this task must produce “Build native iOS applications”; inspect SwiftUI vs UIKit and state/lifecycle/observation first.
- Positive: an existing ios project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad ios redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `mobile` or `swift` rather than this one.

## Topics to author

- SwiftUI or UIKit, navigation, layout and accessibility
- state, concurrency, lifecycle and dependency boundaries
- Keychain, persistence, networking and permissions
- XCTest, signing, TestFlight and store release
- SwiftUI vs UIKit
- state/lifecycle/observation
- NavigationStack
- Keychain/Core Data
- URLSession
- permissions/privacy
- XCTest/XCUITest
- signing/TestFlight
- state and lifecycle
- Keychain and persistence

## Likely workflow

1. **Discover.** Inspect SwiftUI vs UIKit and state/lifecycle/observation; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use NavigationStack and Keychain/Core Data to capture what exists before changing it.
3. **Bound.** Confirm the task is `ios`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Build native iOS applications”; preserve URLSession and keep unrelated refactoring out.
5. **Verify.** Use permissions/privacy plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured SwiftUI vs UIKit; unverified state/lifecycle/observation; missing rollback for NavigationStack; unsafe production or shared-environment change affecting Keychain/Core Data.
- Verify URLSession before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our ios project, we need to Build native iOS applications; here are the current SwiftUI vs UIKit and state/lifecycle/observation.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `mobile` or `swift`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version ios project with NavigationStack; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break Keychain/Core Data, leak URLSession, or affect production permissions/privacy; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual ios anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`mobile`, `swift`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper ios techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://developer.apple.com/documentation/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
