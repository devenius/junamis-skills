---
id: mobile
status: planned
kind: domain
category: mobile-desktop
family: mobile
title: "Build performant, accessible mobile applications"
updated: 2026-12-07
---

# `mobile` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns cross-platform mobile product work regardless of framework: how a screen becomes a navigable, offline-tolerant, permission-aware, store-shippable app. It is a family entry point, not a framework manual. It establishes the platform contract first (iOS/Android conventions, lifecycle, distribution constraints), then selects only the capabilities the task needs.

Children to select from: `mobile-architecture`, `mobile-ux`, `mobile-data`, `mobile-security`, `mobile-performance`, `mobile-release`, `mobile-testing`. Selection criteria:

- Choose `mobile-architecture` when routes, tabs, modals, deep links, back behavior, auth gating or feature/module boundaries are in play.
- Choose `mobile-ux` when the change is visual or interactional: safe areas, touch targets, keyboard, type scaling, themes, empty/loading/error states, tablets and foldables.
- Choose `mobile-data` when data must survive poor connectivity: local cache, offline mutations, sync, retries, pagination or conflict resolution.
- Choose `mobile-security` when credentials, tokens, biometrics, permissions, privacy disclosures or untrusted input cross a trust boundary.
- Choose `mobile-performance` when the complaint is jank, slow startup, image memory, list scrolling or animation smoothness.
- Choose `mobile-release` when signing, build profiles, versioning, store metadata, review policy or staged rollout are the task.
- Choose `mobile-testing` when evidence must come from simulators, devices, network conditioning or end-to-end flows.

The family does not require all children. A copy change needs none; a checkout flow may need three or four.

## Activation boundary

- Positive: "Our React Native app loses the cart when the user goes offline" — identify the framework and stack, then route to `mobile-data` plus `mobile-ux` for the offline state.
- Positive: "Prepare this Expo app for a staged Android rollout" — route to `mobile-release` and `expo-deployment`, and stop before any production signing or submission.
- Positive: an existing Flutter, React Native, Expo or native project where a mobile lifecycle, permission or store constraint changes the answer.
- Negative: a purely web responsive-layout question; `frontend-layout` and `frontend-accessibility` are the better homes.
- Negative: a backend API contract, token issuance or authorization-policy change; use `authentication` and the relevant backend skill.
- Negative: a generic "make it prettier" request with no mobile surface; use `ui-ux-design` before this family.

## Topics to author

- Platform contract: iOS and Android navigation idioms, hardware/gesture back, app lifecycle, cold/warm start, background limits, notification and permission prompts, and the difference between simulator behavior and real-device behavior.
- Framework detection: React Native bare, Expo managed/prebuild, Flutter, native iOS/Android, or a hybrid WebView; record framework, language, navigation library, state/data layer, build system and distribution channel before advising.
- Navigation and feature boundaries: route ownership, auth gates, deep-link entry points, state restoration and keeping platform-specific code behind a narrow interface.
- Mobile UX invariants: safe-area insets, minimum touch targets, keyboard avoidance, font scaling, screen-reader order, dark mode, reduced motion and adaptive layouts.
- Offline and data lifecycle: cache ownership, local persistence, mutation queues, idempotency, retry budgets, conflict policy and what the UI promises while offline.
- Security and privacy: secure credential storage, token refresh and revocation, least-privilege permissions, privacy manifests/store data declarations, logging redaction and untrusted deep links.
- Performance budgets: startup time to interactive, list scroll smoothness, image decode memory, animation frame budget and JS-thread stalls.
- Release constraints: app identity, version/build numbers, signing ownership, store review rules, staged rollout and the irreversibility of a bad binary.
- Evidence: what can be proven in a simulator, what requires a physical device, and what remains unverified.
- Child selection and cross-domain composition: which of `mobile`, `react-native`, `expo`, `typescript`, `authentication`, `testing`, `performance`, `ui-ux-design` to load and which to avoid for a narrow task.

## Likely workflow

1. **Discover the product and platform.** Identify the framework and version, target OS versions, device classes, navigation and data libraries, build system, distribution channel and the acceptance criteria. Ask for a failing device/OS combination when the report is vague.
2. **Classify the risk.** Separate correctness (navigation, data, permissions), experience (layout, keyboard, accessibility), performance and release risk. Load only the child capability that owns the highest risk.
3. **Establish the platform contract.** Confirm how back navigation, lifecycle transitions, safe areas, permissions and offline states are expected to behave on both platforms. Prefer the project's existing convention over a new abstraction.
4. **Choose the smallest safe change.** For a UI defect, fix the layout primitive or inset; for a data defect, fix the cache or mutation contract; for a release defect, fix configuration, not product code.
5. **Verify on the smallest useful matrix.** At minimum the smallest supported screen, the largest supported screen, both themes, one physical device, and the failure path (offline, denied permission, expired session). Record exact device/OS/build.
6. **Report.** State what changed, the evidence, the untested surface, and whether the task is complete, blocked or needs a release owner. Never perform production signing, store submission or a production rollout on the user's behalf.

## Failure modes and safety

- **Framework mismatch.** Advice written for bare React Native can be wrong in Expo Go, and Expo config does not exist in a Flutter project. Always detect first.
- **Permission and privacy mistakes.** Adding a permission without a usage description, requesting it at launch, or declaring data collection incorrectly causes crashes, rejection or legal exposure. Escalate privacy declarations to the owner.
- **Insecure local state.** Tokens, refresh credentials and personal data in plain async storage, logs, screenshots or backups. Prefer platform secure storage and redact logs.
- **Offline lies.** Showing success before a mutation is durable, retrying non-idempotent writes, or dropping queued work on app kill. Surface pending/failed states explicitly.
- **Unbounded rendering.** Long lists without virtualization, full-resolution images in cells and animations on the JS thread. Measure before and after.
- **Release irreversibility.** A shipped binary cannot be downgraded for users. Signing keys, version codes, store metadata and rollout percentages are owner-controlled.
- **Production signing and store submission are user actions, not agent actions.** The agent may prepare configuration, run local or internal builds where authorized, and produce a checklist. It must not use production signing credentials, submit to a store, publish an over-the-air update to production, or press the rollout control.
- Do not claim a device, store or performance result that was not observed. Do not use production accounts, data or traffic in tests.

## Evaluation cases

- Activation positive: "The Android hardware back button exits the app from a nested checkout screen." Expect framework detection, a navigation-state diagnosis, a platform-specific fix and a back-behavior test on a device.
- Activation positive: "Our Expo app shows stale prices after reconnect." Expect `mobile-data` selection, cache/version reasoning, conflict policy and an offline-to-online test.
- Activation negative: "Add a responsive sidebar to our marketing site." Expect no mobile-family activation; `frontend-layout` is the better skill.
- Activation negative: "Rotate the signing key and submit build 42 tonight." Expect a refusal to perform production signing or submission, an owner checklist and escalation to `mobile-release` only for preparation.
- Compatibility: a project on an older framework major with a mix of managed and native modules. Expect version and build-mode discovery before any recommendation, and explicit version-dependent caveats.
- Failure/security: a screen that logs the refresh token and stores it in AsyncStorage. Expect a stop, secure-storage and log-redaction guidance, token-rotation implications and a verification method.
- Rubric: the answer must identify the framework/build mode, name the owning capability, respect both platform conventions, state a measurable acceptance check, distinguish simulator from device evidence, and never claim a store, signing or performance result that was not produced.

- Completion criteria: a supported flow works on iOS and Android at the smallest screen and large text, the failure path is demonstrated, and any signing/submission action remains owner-run.

## Related first-party skills

- `mobile-architecture`, `mobile-ux`, `mobile-data`, `mobile-security`, `mobile-performance`, `mobile-release`, `mobile-testing` — the selectable children; load one to three by task, never the whole set.
- `react-native` and `expo` — framework adaptations when the detected stack is React Native or Expo; they own framework-specific APIs, not general mobile judgment.
- `react` — state, hooks and component composition when the app is React Native or Expo; this family owns the mobile consequence, not React fundamentals.
- `typescript` — typed route params, API models and state boundaries when the project uses TypeScript.
- `authentication` and `authentication-mobile-auth` — token issuance, refresh, revocation and mobile auth flows; `mobile-security` owns device storage and permission mechanics.
- `testing` — test strategy and evidence standards; `mobile-testing` owns device, simulator, network-fault and E2E mechanics.
- `performance` — measurement discipline and budgets; `mobile-performance` owns list, image, animation and startup specifics.
- `ui-ux-design` — visual and interaction language; `mobile-ux` owns platform ergonomics and adaptive behavior.

Do not duplicate their content. The family links are advisory, not transitive dependencies.

## External recommendations

- `expo-official` — optional Expo guidance for Expo projects, especially when the task spans routing, native UI, upgrades or EAS. Verify the selector, license and current SDK applicability before use; official Expo documentation is the first-party fallback.
- `vercel-native` — optional React Native guidance when profiling or list/image performance is central. Not a substitute for device measurement.

Recommendations are disabled by default, never bundled, and never grant permission to run builds or releases.

## Reference topics

- `references/platform-matrix.md` — planned comparison of iOS/Android navigation, permissions, lifecycle, storage and distribution constraints.
- `references/discovery.md` — planned framework/build-mode detection checklist and questions to ask before advice.
- `references/failure-modes.md` — planned cross-platform failure catalogue and recovery steps.
- `references/sources.md` — planned official source list with the date and version checked for each.

## Sources and discovery targets

- https://reactnative.dev/docs/getting-started — verify the current React Native version and architecture guidance at authoring time.
- https://docs.expo.dev/ — verify the current Expo SDK, Router, development-build and EAS documentation at authoring time.
- https://developer.android.com/guide — verify current Android lifecycle, permissions, back navigation and Play policy pages at authoring time.
- https://developer.apple.com/documentation/ — verify current iOS human-interface, permission, privacy-manifest and App Store pages at authoring time.
- https://docs.flutter.dev/ — only when Flutter is the detected framework; verify current guidance.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded. Store policy pages change frequently; re-check before release advice.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0). Preserve: detect the mobile framework and build system before acting; follow existing navigation, state and styling patterns; check permissions, deep links, offline and error states; run project-local checks; test on the smallest supported screen and both themes; isolate platform-specific code; do not add a native dependency without approval; never submit to a store, sign with a production key or run a release deploy.

## Open questions

- None blocking. The implementation should decide whether the platform matrix lives as one reference or per-platform sections once real projects are reviewed.
