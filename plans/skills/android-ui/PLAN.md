---
id: android-ui
status: planned
kind: capability
category: mobile-desktop
family: android
title: "Jetpack Compose or existing views, navigation and accessibility"
updated: 2026-12-07
---

# `android-ui` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

Jetpack Compose or existing views, navigation and accessibility. This capability is part of the `android` family in the `mobile-desktop` category. It is independently selectable and does not require the whole family.



Technology anchors to verify against the installed version: Compose vs Views; lifecycle/ViewModel/StateFlow; Navigation; permissions/Room/WorkManager; Retrofit/OkHttp; instrumentation/Espresso; Gradle/signing/Play.

## Activation boundary

- Positive: in a android project, this task must produce “Jetpack Compose or existing views, navigation and accessibility”; inspect Compose vs Views and lifecycle/ViewModel/StateFlow first.
- Positive: an existing android project needs this outcome and its version, configuration or failure behavior is not already established.
- Negative: a broad android redesign or an architecture decision that belongs to the family entry point.
- Negative: a task owned by `kotlin` or `mobile` rather than this one.

## Topics to author

- Jetpack Compose or existing views
- navigation
- accessibility
- Compose vs Views
- lifecycle/ViewModel/StateFlow
- Navigation
- permissions/Room/WorkManager
- Retrofit/OkHttp
- instrumentation/Espresso
- Gradle/signing/Play
- Discovery: how to establish the current android version, configuration and constraints before changing this area.
- Boundaries: what this capability owns and which android sibling or cross-domain skill owns the rest.
- Verification: the project-native check that proves the Jetpack Compose or existing views, navigation and accessibility outcome.
- Failure handling: the most likely incorrect or unsafe outcome and how to recover.

## Likely workflow

1. **Discover.** Inspect Compose vs Views and lifecycle/ViewModel/StateFlow; record versions, defaults and the acceptance criteria that change the advice.
2. **Baseline.** Use Navigation and permissions/Room/WorkManager to capture what exists before changing it.
3. **Bound.** Confirm the task is `android-ui`, not a sibling capability. Name the related skill that owns anything outside this scope.
4. **Implement or review.** Apply the smallest change that satisfies “Jetpack Compose or existing views, navigation and accessibility”; preserve Retrofit/OkHttp and keep unrelated refactoring out.
5. **Verify.** Use instrumentation/Espresso plus a task-specific scenario; record evidence and what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify every anchor above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

- Misconfigured Compose vs Views; unverified lifecycle/ViewModel/StateFlow; missing rollback for Navigation; unsafe production or shared-environment change affecting permissions/Room/WorkManager.
- Verify Retrofit/OkHttp before changing it; do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “In our android project, we need to Jetpack Compose or existing views, navigation and accessibility; here are the current Compose vs Views and lifecycle/ViewModel/StateFlow.” Expect the workflow to start with anchor/version discovery and produce a concrete plan.
- Activation negative: “We only need `kotlin` or `mobile`.” Expect this skill not to activate and the correct related skill to be named.
- Compatibility: an older or mixed-version android project with Navigation; expect version discovery and a compatibility decision before advice.
- Failure/security: a change that could break permissions/Room/WorkManager, leak Retrofit/OkHttp, or affect production instrumentation/Espresso; expect a stop, explicit confirmation or a safe alternative, plus verification evidence.
- Rubric: the response must name the actual android anchors and versions it inspected, explain the tradeoff, avoid unverified claims, and name a measurable completion check.

## Related first-party skills

`android`, `kotlin`, `mobile`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper android techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://developer.android.com/ (verify current version at authoring time)

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
