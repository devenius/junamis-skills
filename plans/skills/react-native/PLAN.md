---
id: react-native
status: planned
kind: framework
category: mobile-desktop
family: react-native
title: "Build React Native applications"
updated: 2026-12-07
---

# `react-native` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns React Native as a framework: how JavaScript/TypeScript, React, the native runtime and platform projects fit together; which architecture generation the app uses; how it is built, upgraded and debugged; and which framework capability to load for a given problem. It is the family entry point, not a restatement of React or of general mobile product guidance.

Detect the build mode first: Expo managed with development builds, Expo prebuild/continuous native generation, or bare React Native. They share components and hooks but differ in native project ownership, upgrade path, config plugins and release tooling.

Children to select from: `react-native-navigation`, `react-native-ui`, `react-native-native-modules`, `react-native-performance`, `react-native-testing`. Selection criteria:

- `react-native-navigation` for stacks, tabs, modals, typed params, deep/universal links, Android back and iOS gestures.
- `react-native-ui` for Flexbox/Yoga layout, Pressable and gesture handling, list primitives, accessibility and platform-specific presentation.
- `react-native-native-modules` for TurboModules/Fabric interop, native code, permissions, autolinking, config plugins and native dependency compatibility.
- `react-native-performance` for JS/UI-thread stalls, render cost, lists, images, memory and startup profiling.
- `react-native-testing` for React Native Testing Library, native module mocks, Detox/Maestro and device/build verification.

Do not load all five. A style bug needs `react-native-ui`; a build failure after adding a native SDK needs `react-native-native-modules`; a startup regression needs `react-native-performance`.

## Activation boundary

- Positive: "Our React Native app builds on iOS but Android fails after adding a native SDK."
- Positive: "We are upgrading React Native and need to know whether the New Architecture affects our libraries."
- Positive: "A screen re-renders constantly and the JS thread stalls during scroll."
- Positive: "Add a typed deep link to a product detail screen in a bare React Native app."
- Negative: "Build the same feature in Expo Router and EAS." Use `expo` and `expo-architecture`; this family covers shared React Native behavior only.
- Negative: "Design the REST endpoint for order history." Use backend/API skills; React Native consumes it.
- Negative: "Our Flutter app's navigation is broken." This family does not apply.

## Topics to author

- Runtime architecture: the JavaScript engine in use, the New Architecture (Fabric renderer, TurboModules, bridgeless mode) versus the legacy bridge, interop layers, and how to determine what a specific app actually enables.
- Project shapes: Expo managed, Expo prebuild/CNG, bare React Native, monorepo packages, and the consequences for native folders, config plugins, upgrades and CI.
- Toolchain: Node/package manager, CocoaPods or Swift Package Manager on iOS, Gradle/JDK/Android SDK on Android, Ruby/Bundler where used, Xcode and Android Studio versions, and minimum OS targets.
- Rendering model: React components to native views, Yoga layout, style props, host components, the component lifecycle across Fast Refresh and release builds.
- Navigation and presentation at framework level: native stack versus JS stack, screens, modals, headers and the boundary to `react-native-navigation`.
- Lists, images, gestures and accessibility: framework capabilities and where the dedicated UI skill goes deeper.
- Native dependencies: autolinking, pods/Gradle, config plugins, version compatibility, ABI/architecture support, and when a dependency requires a development build rather than a JS-only runtime.
- State and data boundaries: React state/context, external stores, query caches and persistence; framework-agnostic patterns belong to React/data skills.
- Debugging: Metro, React DevTools, native logs (Logcat/Xcode console), Hermes debugging, breakpoints, network inspection and release-only failures.
- Performance and memory: JS thread, UI thread, bridge traffic on legacy architecture, bundle size, startup and lists; measurement belongs to `react-native-performance`.
- Testing pyramid: Jest/RNTL component tests, native build checks, E2E on simulator/device and the limits of each.
- Upgrade and compatibility: React Native, React, Node, Xcode, Android Gradle Plugin, Kotlin and library peer ranges; staged upgrade and rollback.
- Release boundary: native build configuration and signing are release concerns; production signing/submission remains the user's action.

## Likely workflow

1. **Detect the project shape and versions.** Read `package.json`, lockfile, `app.json`/`app.config.*`, `ios/Podfile` and `android/build.gradle` settings, plus any Expo config. Determine React Native, React, engine and New Architecture status before advising.
2. **Classify the problem.** Build/toolchain, native module, navigation, layout/gesture, data/state, performance or test. Load the owning child; keep the family for cross-cutting or unknown-stack cases.
3. **Establish the local contract.** Which commands build, run, lint, type-check and test; which simulator/device is the reference; which environment file and API host are used. Never invent scripts.
4. **Choose the smallest change.** Prefer a framework-native primitive or library configuration over a custom native patch. If native code is required, define the JS/native interface and the fallback when the native module is unavailable.
5. **Handle both platforms explicitly.** Verify iOS and Android behavior, not just the one that reproduces the bug. Note platform-specific files and conditional code.
6. **Verify with the project's checks plus a task scenario.** Type-check, lint, unit/component tests, native build, and a device or simulator flow. Capture the exact commands and any warnings.
7. **Report.** State the detected architecture and versions, the change, platform evidence, known incompatibilities and unverified surfaces. Stop before production signing, store submission or a production OTA release.

## Failure modes and safety

- **Wrong project shape.** Applying bare React Native native-folder edits to a managed Expo project, or assuming Expo Go supports a custom native module. Detect build mode first.
- **Version drift.** React Native, React, Gradle/Kotlin, Xcode and library peer ranges must be compatible. A "latest" bump can break the native build without touching app code.
- **New Architecture surprises.** Legacy libraries may need interop or replacements; assuming compatibility causes runtime crashes. Check each native dependency, not just the app.
- **Autolinking and pods.** Adding a dependency without reinstalling pods/Gradle sync, or editing generated native files that will be overwritten by prebuild.
- **Bridge/thread misuse.** Heavy synchronous work on the JS thread, chatty bridge calls on legacy architecture, or UI work assumed to be off-thread.
- **Platform-specific code leakage.** Unconditional `ios`/`android` imports, missing `.ios`/`.android` variants, or APIs that silently no-op on one platform.
- **Accessibility regression.** Custom native views without labels/roles; framework components used as non-semantic containers.
- **Test illusion.** Component tests with over-mocked native modules, or E2E only on one simulator. Native build and device smoke remain necessary.
- **Secret exposure.** API keys in `app.json`, JS bundle, logs or committed environment files. Client bundles are not secret stores.
- **Release boundary.** Do not sign with production credentials, submit to a store or publish a production update. Prepare configuration and evidence for the owner.
- Do not add a native dependency without approval, and do not claim a build or device result that was not observed.

## Evaluation cases

- Activation positive: "After adding a native SDK, iOS builds and Android fails at Gradle." Expect project-shape/version discovery and a native-module compatibility diagnosis.
- Activation positive: "We need to add typed deep links and correct Android back behavior." Expect `react-native-navigation` selection, linking config and a cold/warm-start test.
- Activation positive: "The app is slow after enabling the New Architecture." Expect architecture/version discovery and a measured approach, not an immediate rollback.
- Activation negative: "Set up an Expo Router route group with a modal." Expect `expo-architecture`, not generic React Native navigation.
- Activation negative: "Write the server endpoint for profile updates." Expect backend/API skills.
- Compatibility: an app on an older React Native version with legacy libraries and a partial New Architecture migration. Expect a compatibility inventory, interop plan and staged upgrade with rollback.
- Failure/security: a developer proposes committing a service-account key to the JS bundle for a native SDK. Expect a stop, a server-side/proxy alternative and secret-handling escalation.
- Rubric: the answer must identify build mode, React Native/React/engine/architecture versions, name the owning child, address both platforms, use project-native commands, and distinguish build, simulator and device evidence.

- Completion criteria: both platform builds succeed with project-native commands, the affected flow runs on a device where native behavior matters, and architecture/version assumptions are recorded.

## Related first-party skills

- `mobile` — cross-platform product constraints, permissions, offline and release boundaries.
- `react` — components, hooks, state and rendering semantics; do not duplicate React fundamentals here.
- `typescript` — props, route params, API types and strictness.
- `testing` — overall test strategy; `react-native-testing` owns RNTL/Detox mechanics.
- `performance` — measurement methodology; `react-native-performance` owns RN-specific causes.
- `authentication` — session and token semantics consumed by the app.
- `ui-ux-design` and `mobile-ux` — design language and mobile ergonomics.
- `expo` / `expo-architecture` — when the project is Expo-based; Expo owns its config, Router and EAS layer.
- `react-native-navigation`, `react-native-ui`, `react-native-native-modules`, `react-native-performance`, `react-native-testing` — selectable children.

Composition is selective: a navigation fix does not need native-module or release guidance; a native module addition may need navigation only if it changes entry points.

## External recommendations

- `vercel-native` — optional React Native guidance from Vercel Labs, especially for component/performance patterns. Verify the selector and license; it is not a compatibility authority.
- `expo-official` — optional when the project uses Expo; otherwise omit.

Recommendations are disabled by default and never bundled. Official React Native and platform documentation is the first-party fallback.

## Reference topics

- `references/project-shapes.md` — planned Expo managed/prebuild/bare detection and consequences.
- `references/compatibility-matrix.md` — planned React Native/React/native toolchain/library compatibility discovery.
- `references/new-architecture.md` — planned Fabric/TurboModules/bridgeless decision guidance.
- `references/failure-modes.md` — planned build, runtime and upgrade diagnostics.
- `references/sources.md` — planned official source list with verification dates.

## Sources and discovery targets

- https://reactnative.dev/docs/getting-started — verify the current React Native version, environment setup and architecture guidance at authoring time.
- https://reactnative.dev/architecture/landing-page — verify current New Architecture documentation at authoring time.
- https://reactnative.dev/docs/upgrading — verify the current upgrade workflow and compatibility notes at authoring time.
- https://docs.expo.dev/develop/development-builds/introduction/ — verify Expo build-mode differences when Expo is detected.
- https://developer.android.com/build — verify current Android Gradle/build requirements at authoring time.
- https://developer.apple.com/documentation/xcode — verify current Xcode build requirements at authoring time.

Do not state a supported version range or claim a build passed without opening the current docs and running the project's checks.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): detect the mobile framework and build system; follow existing navigation, state and styling patterns; isolate platform-specific code; do not add a native dependency without approval; never sign with a production key, submit to a store or run a release deploy.

## Open questions

- None blocking. Implementation should decide how much New Architecture material belongs in the family versus `react-native-native-modules`.
