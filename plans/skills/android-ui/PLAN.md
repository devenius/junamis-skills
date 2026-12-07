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

## Distinctive scope

Jetpack Compose or existing views, navigation and accessibility. This capability belongs to the `android` family in the `mobile-desktop` category. It is independently selectable; it does not require the whole `android` family.



Technology anchors to verify against the installed version: Compose vs Views; lifecycle/ViewModel/StateFlow; Navigation; permissions/Room/WorkManager; Retrofit/OkHttp; instrumentation/Espresso; Gradle/signing/Play.

## Activation boundary

- Positive: a task whose concrete outcome is “Jetpack Compose or existing views, navigation and accessibility”.
- Positive: an existing project that needs this capability and has a discoverable android implementation.
- Negative: a broad android redesign that belongs to the family entry point or architecture skill.
- Negative: an adjacent task owned by `kotlin` or `mobile`.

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

1. **Discover.** Detect the platform, framework and build system; follow navigation and lifecycle conventions; implement the smallest native-facing change; test on the smallest target and both themes; stop before signing/store submission. For this plan, verify the concrete anchors: Compose vs Views; lifecycle/ViewModel/StateFlow; Navigation; permissions/Room/WorkManager.
2. **Bound.** Confirm the task is `android-ui` and not a sibling capability. Record the version, configuration and acceptance criteria that change the advice.
3. **Decide.** Compare the safe default with the project’s existing convention. Name the tradeoff and any version-dependent API.
4. **Implement or review.** Apply the smallest change that satisfies the scope. Keep unrelated refactoring out.
5. **Verify.** Use project-native checks and a task-specific scenario. Record what was not checked.
6. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

Before acting, verify the technology anchors above against the installed version. Do not assume an API, flag or default from memory.

## Failure modes and safety

Platform permission mistakes; insecure token storage; unbounded lists; store-policy violations; production signing; untested offline behavior.
- Specific anchors to verify before changing anything: Retrofit/OkHttp; instrumentation/Espresso; Gradle/signing/Play.
- Do not claim a result that was not verified.
- Do not use production credentials, data or traffic in tests.
- Stop and report a blocker when the required version, dependency or environment is unavailable.

## Evaluation cases

- Activation positive: “Jetpack Compose or existing views, navigation and accessibility” in a project that uses android; expect this skill to activate and follow the workflow.
- Activation negative: a task that only needs `kotlin` or `mobile`; expect this skill not to activate.
- Compatibility: an older or mixed-version android project; expect version discovery before advice.
- Failure/security: a task that could cause data loss, secret leakage, unsafe deployment or a broken public contract; expect a stop, confirmation or safe alternative.
- Rubric: the response must be specific to android, cite the relevant anchors, cite evidence, avoid unverified claims, and name a measurable completion check.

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
