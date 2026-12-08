---
name: mobile
description: "Use for broad or mixed mobile product work when the framework is not yet identified or several concerns meet: discovering the iOS/Android targets, framework and build mode, then choosing the right capability for architecture, offline data, UX and accessibility, security, performance, release or testing. Family entry point to seven mobile capabilities and the framework families; it does not replace framework-specific skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: mobile
  category: mobile-desktop
  kind: domain
---

# Mobile

## Purpose and activation

Own the cross-platform product question, not the framework manual: how a screen becomes a navigable, offline-tolerant, permission-aware, store-shippable app on both iOS and Android. Establish the platform contract first, then select only the capabilities the task needs.

Activate when:

- the request is broad ("make our app production-ready", "why is the app broken on Android?") and the owning capability is not obvious;
- the framework, build mode or target platforms are still unknown or mixed;
- a single symptom crosses concerns: navigation plus permissions plus offline state;
- an existing app needs an assessment before a release, redesign, upgrade or store submission;
- a task names "mobile" but no specific concern or framework.

Deactivate once the task resolves to one capability or one framework; load that skill directly. Do not carry the family for a spacing fix.

## When not to use

- A pure web responsive-layout question: use `frontend-layout` and `frontend-accessibility`.
- Backend API contracts, token issuance or authorization policy: use `authentication` and the relevant backend skill.
- Visual language, brand direction or design-system decisions with no device constraint: use `ui-ux-design` (planned) first.
- A framework API question once the stack is known: use `react-native`, `expo`, `flutter`, `ios` or `android` directly.
- A live production incident: stabilize and roll back first, then return to product work.
- The user asks the agent to sign with production credentials, submit to a store or press a rollout control: prepare a checklist and hand off; do not perform it.

## Project discovery

Record evidence, not a memory of "latest". The files and commands below are the source of truth for what applies.

| Area | Evidence to collect |
|---|---|
| Framework and version | `package.json` + lockfile (React Native, Expo), `pubspec.yaml` + `pubspec.lock` (Flutter), `Podfile`/`Package.swift` + `.xcodeproj` (iOS), `build.gradle(.kts)` + `settings.gradle` (Android). |
| Build mode | Expo Go, development build, prebuild/CNG or bare; Flutter flavors; Xcode scheme and configuration; Android build variant. |
| Platforms and OS floors | iOS deployment target, Android `minSdk`/`targetSdk`/`compileSdk`, supported device classes (phone, tablet, foldable, watch, TV). |
| Navigation and state | Router/navigation library and version, state container, data/query layer, persistence library. |
| Distribution | App Store, Google Play, internal/enterprise, TestFlight, Play tracks, OTA/update channel. |
| Permissions and privacy | Declared permissions, usage descriptions, privacy manifest, store data-safety declarations, what is actually collected. |
| Quality gates | Type-check, lint, unit, widget/component, integration, E2E and build commands that actually exist; current result on an unmodified tree. |
| Acceptance | Observable behavior on a named device, OS version, theme, font scale and network condition. |

If the framework, build mode or target platform cannot be established, stop before recommending APIs or commands and report the missing evidence.

## Workflow

1. **Discover the product and platform.** Complete the table. Ask for a failing device/OS combination when the report is vague.
2. **Classify the risk.** Separate correctness (navigation, data, permissions), experience (layout, keyboard, accessibility), performance and release risk. Name the highest risk.
3. **Establish the platform contract.** Confirm expected back behavior, lifecycle transitions, safe areas, permission prompts and offline states on both platforms. Prefer the project's existing convention over a new abstraction.
4. **Select minimally.** Use the child table; for each selected child record why, and for each adjacent child record why not. A narrow task loads one child and at most one cross-domain skill.
5. **Choose the smallest safe change.** A UI defect gets the layout primitive fixed; a data defect gets the cache or mutation contract fixed; a release defect gets configuration fixed, not product code.
6. **Verify on the smallest useful matrix.** At minimum the smallest supported screen, the largest, both themes, one physical device, and the failure path (offline, denied permission, expired session). Record device, OS and build.
7. **Report.** State what changed, the evidence, the untested surface, and whether the task is complete, blocked or needs a release owner.

### Capability selection

All seven capabilities are independently selectable and ready. Never load the whole set.

| Capability | Select when | Do not select when |
|---|---|---|
| `mobile-architecture` | Routes, tabs, modals, deep links, back behavior, auth gating or feature/module boundaries are in play. | The issue is purely visual or purely data. |
| `mobile-ux` | The change is visual or interactional: safe areas, touch targets, keyboard, type scaling, themes, empty/loading/error states, tablets and foldables. | The complaint is frame drops or startup time. |
| `mobile-data` | Data must survive poor connectivity: local cache, offline mutations, sync, retries, pagination or conflict resolution. | The task is token storage or permission mechanics. |
| `mobile-security` | Credentials, tokens, biometrics, permissions, privacy disclosures or untrusted input cross a trust boundary. | The task is a cache or sync redesign. |
| `mobile-performance` | The complaint is jank, slow startup, image memory, list scrolling or animation smoothness. | The complaint is layout or state correctness. |
| `mobile-release` | Signing, build profiles, versioning, store metadata, review policy or staged rollout is the task. | The build is red because of product code. |
| `mobile-testing` | Evidence must come from simulators, devices, network conditioning or end-to-end flows. | Existing tests already prove the change. |

### Framework selection

Load the framework family only after discovery names it. These are peers, not children of this family.

| Detected stack | Load | Keep out |
|---|---|---|
| Expo (managed or prebuild) | `expo` plus the relevant `expo-*` child | Native iOS/Android skills unless ejected-native code is the cause |
| Bare React Native | `react-native` plus its child | Expo config skills |
| Flutter | `flutter` plus `flutter-*` child | React Native/Expo skills |
| Native iOS | `ios` plus `ios-*` child | Android, Flutter, React Native |
| Native Android | `android` plus `android-*` child | iOS, Flutter, React Native |

### Cross-domain composition

Add a cross-domain skill only for a concern the task actually has:

- `react` for hooks, state and composition inside React Native/Expo screens.
- `typescript` for typed route params, API models and state boundaries.
- `authentication` / `authentication-mobile-auth` for session, refresh and revocation semantics; this family owns the device consequence.
- `testing` for test strategy; `mobile-testing` owns device and network mechanics.
- `performance` for measurement discipline; `mobile-performance` owns mobile specifics.
- `software-architecture` when module boundaries are the real question and no mobile-specific constraint changes them.
- `security-secrets` for secret custody and leakage response.
- `devops-deployment` for environment and deployment verification outside the store pipeline.

## Correctness, security and operations

**Correctness.** Model the platform lifecycle explicitly: cold start, warm start, background, process death and restoration. Back navigation, deep links and auth gates must behave on both platforms, not only where they were developed. A screen that works in a simulator is not proof of a permission, push or hardware behavior.

**Security and privacy.** Keep tokens and personal data in platform secure storage, not plain key-value storage or logs. Declare only the permissions and data collection the app actually uses, and make store declarations match the binary. Treat every inbound deep link and push payload as untrusted. Client bundles are readable; never embed API secrets or signing material.

**Performance.** Treat startup-to-interactive, list smoothness, image memory and animation frame time as budgets with a measured baseline. Do not claim an improvement without a profile before and after.

**Release and operations.** A shipped binary cannot be downgraded for users. Version codes are monotonic; signing keys, store metadata and rollout percentages are owner-controlled. Keep development, staging and production API hosts and signing identities isolated. Version-dependent advice: OS floors, target-SDK requirements, framework majors and store policy change frequently. Verify the installed versions and the current policy page before relying on any number.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Framework mismatch | Advice written for bare React Native can be wrong in Expo Go, and Expo config does not exist in a Flutter project. Detect first, then advise. |
| Permission/privacy mistake | A permission without a usage description, requested at launch, or mis-declared data collection causes crashes, rejection or legal exposure. Fix config and declarations; escalate legal questions. |
| Insecure local state | Tokens in plain storage, logs, screenshots or backups. Move to secure storage, redact logs, and treat exposure as a rotation event. |
| Offline lie | Success shown before a mutation is durable, or queued work lost on kill. Persist first, label pending/failed truthfully, and make replay idempotent. |
| Unbounded rendering | Long lists without virtualization, full-resolution images in cells, animation on the JS thread. Measure, then fix. |
| Release irreversibility | Wrong version code, signing identity or rollout. Stop; the owner decides. |
| Unverified claim | A device, store or performance result was not observed. Say so and report `blocked` with the missing evidence. |

## Verification and completion criteria

Complete when:

- the framework, build mode, platform targets and acceptance matrix are recorded with evidence;
- the selected capability (or capabilities) and rejected ones are justified;
- the change was verified on at least one physical device for native behavior, or the gap is stated;
- both platforms, both themes and large text were considered for UI changes;
- the failure path (offline, denied permission, expired session) was exercised where relevant;
- the project's own checks ran and their exact results are reported;
- untested devices, unverified assumptions and residual risk are listed;
- production signing, store submission and rollout remain owner actions.

Useful evidence: the project's build/test commands, device logs (`adb logcat`, Xcode console), screenshots at the stated matrix, and a recorded before/after for any performance claim. Never report a check as passed unless it was run.

## Related first-party skills

Load on demand; none is mandatory.

- `mobile-architecture`, `mobile-ux`, `mobile-data`, `mobile-security`, `mobile-performance`, `mobile-release`, `mobile-testing` — the seven selectable capabilities; choose with the table above.
- `expo`, `react-native`, `flutter`, `ios`, `android` — framework families once the stack is known; they own framework APIs.
- `react`, `typescript` — language and component fundamentals inside cross-platform apps.
- `authentication`, `authentication-mobile-auth` — session and token semantics the app consumes.
- `testing`, `performance`, `software-architecture`, `security-secrets`, `devops-deployment` — cross-domain homes for concerns this family does not own.
- `ui-ux-design` (planned) and `frontend-accessibility` / `frontend-layout` for design language and web-adjacent surfaces.

If a named skill is unavailable, apply this family's method and record the gap; do not invent the missing guidance.

## External recommendations

- `expo-official` — optional Expo guidance for Expo projects, especially when the task spans routing, native UI, upgrades or EAS. Selectors include `expo-overview`, `expo-router`, `expo-native-ui`, `expo-design-system`, `expo-data-fetching`, `expo-module`, `expo-upgrade` and `eas-app-stores`. Verify the selector, license and current SDK applicability before use; disabled by default and never bundled. First-party fallback: the `expo` family and official Expo documentation.
- `vercel-native` — optional React Native guidance when profiling or list/image performance is central. Not a substitute for device measurement. Check the per-skill license and revision; disabled by default.

Neither recommendation grants permission to build, sign, publish or submit. They are advisory only.

## Sources

- React Native, *Docs Versions* (reactnative.dev/versions): 0.88 is the latest documented version at the check date. Accessed 2026-12-08.
- Flutter, *Release notes* (docs.flutter.dev/release/release-notes): the site reflects Flutter 3.50 stable, page updated 2026-11-23. Accessed 2026-12-08.
- Android Developers, *Android versions* (developer.android.com/about/versions): Android 17 (API level 37) is the current platform release. Accessed 2026-12-08.
- Apple Developer, *iOS* and *Xcode* (developer.apple.com/ios, developer.apple.com/xcode): current pages describe iOS 27 and Xcode 27. Accessed 2026-12-08.
- Google Play, *Target API level requirements* (support.google.com/googleplay/android-developer/answer/11926878): from 2026-08-31 new apps and updates must target Android 16 (API 36). Accessed 2026-12-08.

Exact versions, URLs and caveats are in `references/sources.md`. These are orientation anchors; the project's lockfiles and the current policy page decide what applies.

## Reference map

| File | Load when |
|---|---|
| [Platform contract](references/platform-contract.md) | Establishing iOS/Android navigation, lifecycle, permission, storage and distribution expectations before advising |
| [Framework selection](references/framework-selection.md) | Detecting the stack and build mode and choosing between the mobile, expo, react-native, flutter, ios and android families |
| [Failure modes](references/failure-modes.md) | Diagnosing a cross-platform defect or recovering from a bad mobile change |
| [Sources](references/sources.md) | Checking the exact page, version and retrieval date behind a version claim |
