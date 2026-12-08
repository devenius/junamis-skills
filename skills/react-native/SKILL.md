---
name: react-native
description: "Use for broad or mixed React Native work: identifying the React Native, React, JavaScript engine and New Architecture state; distinguishing bare, Expo prebuild/continuous-native-generation and managed projects; diagnosing Metro or native build failures; planning upgrades; and selecting the right React Native capability. Entry point to five children; it defers Expo-specific config and release work to the expo skills and generic mobile method to the mobile skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: react-native
  category: mobile-desktop
  kind: framework
---

# React Native

## Purpose and activation

Treat React Native as a framework, not a component library: JavaScript/TypeScript and React run against a native runtime, which drives real platform views and native modules on iOS and Android. The framework owns the runtime generation, the project shape, Metro, the native dependency graph, upgrades and debugging. A capability child owns the narrow domain once the problem is classified.

The outcome is a scoped change with a recorded build mode, React Native/React/engine/architecture state, the owning child named, both platforms considered, and verification in the mode that actually ships.

Activate when:

- the request names React Native but the concern is not yet clear ("our RN app is flaky", "make this production-ready");
- build mode, architecture generation, Metro, native dependencies and an upgrade interact;
- a native build fails on one platform after a dependency or toolchain change;
- the same symptom could belong to navigation, UI, native modules, performance or testing;
- a project moves between Expo Go, a development build, Expo prebuild/CNG and bare React Native.

Deactivate once the task resolves to one capability: load that child directly and keep this family only for context.

## When not to use

- Expo SDK alignment, Router structure, config plugins, EAS or OTA only: use `expo`, `expo-architecture` or `expo-deployment`.
- Styling, layout, gestures, lists or accessibility only: use `react-native-ui` (with `frontend-layout`, `frontend-accessibility` when framework-agnostic).
- Stacks, tabs, modals, deep links or back behavior only: use `react-native-navigation`.
- Native module implementation, permissions, autolinking or codegen only: use `react-native-native-modules`.
- Profiling, startup, list or memory work only: use `react-native-performance` (with `performance-profiling` for method).
- Test design or device/E2E mechanics only: use `react-native-testing` (with `testing` for strategy).
- Cross-platform product, offline, release or privacy policy: use `mobile`, `mobile-data`, `mobile-release` or `mobile-security`.
- Flutter, native iOS/Android, or a web-only React app: use the platform family; React Native does not apply.
- Production signing, store submission or a production OTA release: prepare evidence and hand off; these remain owner actions.

## Project discovery

Establish this before giving version-specific advice. Record evidence, never a memory of "latest".

| Area | Evidence to collect |
|---|---|
| React Native | Resolved `react-native` version from the lockfile and `package.json`; `npx react-native --version` where the CLI exists. The 0.88 line is current at authoring time (0.88.1 released 2026-10-27); do not assume it is installed. |
| React | Installed `react` version. React Native 0.88 syncs React 19.3.0; npm `react` latest is 19.3.1 (2026-10-14). Mismatches break hooks and rendering. |
| Engine | Hermes versus JSC. Hermes is the default in modern templates; confirm from `android/gradle.properties`, the iOS build config and `global.HermesInternal` at runtime. |
| Architecture | New Architecture (Fabric renderer, TurboModules, bridgeless) versus legacy bridge. Check `newArchEnabled` in `android/gradle.properties`, `RCT_NEW_ARCH_ENABLED` in `ios/Podfile`, and a runtime log. It is on by default since 0.76. |
| Build mode | Bare React Native, Expo managed (Expo Go or development build), or Expo prebuild/CNG. `app.json`/`app.config.*`, `expo-dev-client`, `eas.json`, and whether `ios/`/`android/` exist and are committed. |
| Metro | `metro.config.js`, its `extends` target (`@react-native/metro-config` or `expo/metro-config`), resolver aliases, watch folders and any monorepo wiring. |
| Native deps | Libraries with iOS pods/Android Gradle code, config plugins, ABI/architecture needs, permissions, and whether each runs in Expo Go. |
| Toolchain | Node and package manager, CocoaPods/Bundler or Swift Package Manager, JDK, Android SDK/Gradle, Xcode, Ruby and minimum OS targets. |
| Checks | Exact type-check, lint, test, Metro bundle and both platform build commands, plus their current result on an unmodified tree. |
| Acceptance | The observable behavior and the environment in which it must be observed: Metro/Expo Go, development binary, release build, simulator or physical device. |

If the build mode, architecture or versions cannot be established, stop before recommending APIs or commands and report the missing evidence.

## Workflow

1. **Restate the outcome.** One or two sentences: what must be true for the user, on which platform(s), in which build mode, and how it will be observed.
2. **Discover the project state.** Fill the table above from files and commands. Capture a baseline build/test result before editing.
3. **Classify the problem.** Build/toolchain, native module, navigation, layout/gesture, data/state, performance or test. Name the single outcome that defines done.
4. **Select minimally.** Use the child table. For each child chosen, record why; for adjacent children, record why not. A narrow task loads one child and at most one cross-domain skill.
5. **Establish the local contract.** Which commands build, run, lint, type-check and test; which simulator/device is the reference; which environment file and API host are used. Never invent scripts.
6. **Choose the smallest change.** Prefer a framework-native primitive or library configuration over a custom native patch. If native code is required, define the JS/native interface and the fallback when the module is unavailable.
7. **Handle both platforms explicitly.** Verify iOS and Android, not only the one that reproduces the bug. Note `.ios`/`.android` variants and conditional code.
8. **Verify in the shipping mode.** Type-check, lint, tests, a Metro bundle, both native builds where relevant, and a device/simulator flow. Capture exact commands and warnings.
9. **Report.** State architecture and versions, the change, platform evidence, known incompatibilities and unverified surfaces. Stop before production signing, store submission or a production OTA.

### Child selection

All five children are independently selectable. Never load all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `react-native-navigation` | Stacks, tabs, modals, typed params, deep/universal links, Android back or iOS gestures shape the task. | The issue is header styling or tab-bar spacing. | `react-native-ui` |
| `react-native-ui` | Flexbox/Yoga layout, Pressable/gesture handling, list primitives, accessibility or platform presentation is central. | Navigation topology or a native build error is the cause. | `react-native-navigation`, `react-native-native-modules` |
| `react-native-native-modules` | TurboModules/Fabric interop, native code, permissions, autolinking, config plugins or native dependency compatibility is central. | A JS-only library already solves it. | The JS library and this family |
| `react-native-performance` | JS/UI-thread stalls, render cost, list or image cost, memory or startup regressions need measurement. | No baseline exists and the task is a correctness bug. | Fix correctness first, then measure |
| `react-native-testing` | RNTL component tests, native module mocks, Detox/Maestro or device/build verification is central. | Existing tests already prove the change and no new level is needed. | Run the project's tests |

### Cross-domain composition

Add a cross-domain skill only for a concern the task actually has:

- `expo`, `expo-architecture`, `expo-frontend`, `expo-native`, `expo-testing` when the project is Expo-based; Expo owns its config, Router and EAS layer.
- `mobile`, `mobile-architecture`, `mobile-data`, `mobile-performance`, `mobile-release`, `mobile-security`, `mobile-testing`, `mobile-ux` for framework-independent product method.
- `frontend`, `frontend-navigation`, `frontend-layout`, `frontend-accessibility`, `frontend-performance`, `frontend-testing` for web-shared frontend concerns.
- `react`, `react-hooks`, `react-rendering`, `react-state`, `react-performance` for React semantics the framework builds on.
- `typescript` for props, route params and API contracts; `testing` for test strategy; `performance` for measurement discipline.
- `authentication` / `authentication-mobile-auth` for session and token semantics the app consumes.
- `ui-ux-design` for design language; `mobile-ux` for mobile ergonomics.

## Correctness, security and operations

**Correctness.** Match the whole toolchain, not one package: React Native, React, Metro, Gradle/JDK, Kotlin, Xcode and library peer ranges move together. Read the project's lockfile and CI first. A "latest" bump can break the native build without touching app code.

**New Architecture (version-dependent).** Since 0.76 the New Architecture is the default: Fabric renders through JSI, TurboModules replace the async bridge, and bridgeless mode removes the legacy bridge. Legacy libraries may need an interop layer or a replacement; check each native dependency, not only the app. Do not recommend a rollback before measuring and confirming which flag is actually set. The documented opt-out is `newArchEnabled=false` on Android and `ENV['RCT_NEW_ARCH_ENABLED'] = '0'` in the iOS `Podfile`, followed by a pods reinstall.

**Metro.** Metro is the bundler and dev server. Extend the project's preset rather than replacing it; keep monorepo watch folders and resolver aliases intentional; clear the cache (`npx react-native start --reset-cache`) when resolution looks stale. Metro versions are coupled to the React Native release; standalone Metro 0.88.1 was published 2026-11-26, but the version pinned inside React Native can differ, so trust the lockfile.

**Security and privacy.** Client bundles are readable. Never put API keys, signing material or private tokens in JS, `app.json`, `extra` or logs; the bundle is not a secret store. Declare only permissions and data the app uses, and validate every inbound deep link as untrusted input.

**Performance.** Measure before optimizing: JS thread, UI thread, render counts, list virtualization, image sizes, startup and memory. On legacy architecture also watch bridge traffic. Hand profiling to `react-native-performance`; do not claim an improvement without a profile or measured artifact.

**Operations.** Keep debug, preview and production builds, API hosts and signing identities isolated. A build or device result is evidence only when the exact command, build ID and observed behavior are reported. Never present a conditional guess as observed.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Wrong project shape | Applying bare-RN native-folder edits to a managed Expo project, or assuming Expo Go supports a custom native module. Detect build mode first; use config plugins/prebuild for Expo. |
| Version drift | RN, React, Gradle/Kotlin, Xcode and library peer ranges are incompatible. Build a compatibility inventory and upgrade in a branch with a rollback. |
| New Architecture surprise | A legacy library crashes or a TurboModule is undefined. Identify the architecture, check the library's support, and plan interop or replacement rather than guessing. |
| Autolinking/pods | A dependency was added without reinstalling pods or syncing Gradle. Reinstall and rebuild; never hand-edit generated native files. |
| Bridge/thread misuse | Heavy synchronous work on the JS thread, chatty bridge calls, or UI work assumed to be off-thread. Move work deliberately and measure. |
| Platform leakage | Unconditional `ios`/`android` imports, missing platform variants, or APIs that silently no-op on one platform. Add explicit variants and test both. |
| Accessibility regression | Custom native views without labels/roles, or framework components used as non-semantic containers. Add roles, labels and a screen-reader check. |
| Test illusion | Component tests over-mock native modules, or E2E runs on one simulator only. Keep a native build and a device smoke test. |
| Secret exposure | A key sits in the bundle, config or logs. Remove it, rotate it, move the call server-side, and explain that the bundle is public. |
| Release boundary | Do not sign with production credentials, submit to a store or publish a production update. Prepare configuration and evidence for the owner. |

Do not add a native dependency without approval, and never claim a build or device result that was not observed.

## Verification and completion criteria

Run the project's own commands and record exact output. Typical evidence, adjusted to the project:

```bash
npx react-native --version
npx react-native doctor
npx tsc --noEmit
npx eslint .
npx jest
npx react-native bundle --platform ios --dev false --entry-file index.js --bundle-output /tmp/main.ios.jsbundle
cd android && ./gradlew :app:assembleDebug
cd ios && bundle exec pod install && xcodebuild -workspace YourApp.xcworkspace -scheme YourApp -sdk iphonesimulator build
```

For an Expo project, use `npx expo-doctor`, `npx expo start --dev-client`, `npx expo run:ios` and `npx expo run:android` instead of the bare commands, and verify native behavior in a development build rather than Expo Go.

Complete when:

- build mode, React Native, React, engine, architecture and toolchain versions are recorded with evidence;
- the selected child and deliberately rejected children are justified;
- the change is classified as JavaScript-only or native-binary-requiring;
- both platforms are addressed, with platform-specific code isolated;
- the relevant checks ran and their results are reported;
- untested devices, unverified assumptions and residual risk are listed;
- production signing, submission and OTA promotion remain owner actions.

## Related first-party skills

Load on demand; none is mandatory. If a named skill is absent in the installed set, apply this family's method and record the gap.

- `react-native-navigation`, `react-native-ui`, `react-native-native-modules`, `react-native-performance`, `react-native-testing` - selectable children, chosen with the table above.
- `mobile`, `mobile-architecture`, `mobile-ux`, `mobile-security`, `mobile-release` - cross-platform product constraints.
- `expo`, `expo-architecture`, `expo-frontend`, `expo-native`, `expo-testing` - Expo-owned config, Router and EAS concerns.
- `react`, `react-hooks`, `react-rendering`, `react-state` - React semantics; do not duplicate them here.
- `frontend`, `frontend-navigation`, `frontend-layout`, `frontend-accessibility`, `frontend-performance`, `frontend-testing` - shared frontend method.
- `typescript` - typed props, route params and API contracts.
- `testing` - test strategy; `react-native-testing` owns RN mechanics.
- `performance`, `performance-profiling` - measurement method; `react-native-performance` owns RN causes.
- `authentication`, `authentication-mobile-auth` - session and token semantics.
- `ui-ux-design` - design language and review.

## External recommendations

- `vercel-native` - optional external recommendation from `vercel-labs/agent-skills`, selector `react-native-skills`. It is React Native component/performance guidance, not a compatibility or release authority; its license is not declared in the catalog, so check the per-skill license and revision before any use. Disabled by default, never bundled, never auto-installed.
- `expo-official` - optional when the project uses Expo, from `expo/skills` (selectors include `expo-overview`, `expo-router`, `expo-module`, `expo-upgrade`). Check the per-skill license and SDK applicability. Disabled by default, never bundled.

Both are advisory and grant no permission to build, sign or publish. First-party fallback: this family, its children and the official React Native/Expo documentation below.

## Sources

- React Native, *Introduction* and docs set for 0.88 (last updated 2026-10-27): project shapes, workflow and platform-specific code. Accessed 2026-12-08.
- React Native, *About the New Architecture* (last updated 2026-11-25): Fabric, TurboModules, JSI, bridgeless mode and the documented opt-out flags. Accessed 2026-12-08.
- React Native releases (`github.com/react/react-native/releases`): 0.88.1 released 2026-10-27; 0.88.2 tagged 2026-12-07. Accessed 2026-12-08.
- npm `react-native` (0.88.1) and npm `react` (19.3.1, published 2026-10-14). Accessed 2026-12-08.
- Metro releases (`github.com/react/metro/releases`): 0.88.1 published 2026-11-26. Accessed 2026-12-08.
- Expo, *Expo SDK reference* (v58.0.0): SDK 58 pairs React Native 0.88 and React 19.3.0, Node 22.13.x minimum. Accessed 2026-12-08.
- The project's `package.json`, lockfile, `ios/Podfile`, `android/gradle.properties` and CI are authoritative for what applies.

## Reference map

| File | Load when |
|---|---|
| [Project shapes](references/project-shapes.md) | Deciding bare, Expo managed or prebuild/CNG, and what each means for native folders, upgrades and CI |
| [New Architecture](references/new-architecture.md) | Determining Fabric/TurboModules/bridgeless state, judging interop, or planning a migration or rollback |
| [Toolchain and upgrades](references/toolchain-and-upgrades.md) | Building the compatibility inventory and planning a staged React Native/React/toolchain upgrade |
| [Failure modes](references/failure-modes.md) | Diagnosing a red build, a runtime crash or a release-only failure |
| [Sources](references/sources.md) | Checking the exact version, page and retrieval date behind a claim |
