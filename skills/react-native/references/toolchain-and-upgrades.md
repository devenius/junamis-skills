# Toolchain and upgrades

## When to load this reference

Load when planning a React Native, React, Metro, Gradle, Kotlin, Xcode or Node upgrade, when a build breaks after a dependency bump, or when CI and local toolchains disagree.

## The compatibility inventory

Record every row with its source (lockfile, `package.json`, `Podfile`, `build.gradle(.kts)`, `gradle-wrapper.properties`, `Gemfile`, CI config):

| Component | Where to read it | Why it constrains |
|---|---|---|
| React Native | `package.json`, lockfile | Owns the template, Metro, native runtime and React pairing |
| React | `package.json`, lockfile | Must match the version React Native syncs |
| Metro | lockfile, `metro.config.js` | Coupled to the React Native release |
| Node | `.nvmrc`, `engines`, CI | Metro and CLI minimums |
| Package manager | `packageManager` field, lockfile | Deterministic installs |
| JDK | `gradle.properties`, CI | Gradle/AGP requirement |
| Gradle / AGP | `gradle-wrapper.properties`, build files | Android build compatibility |
| Kotlin | build files, version catalog | Native module and Compose compatibility |
| Android SDK | `compileSdk`, `targetSdk`, `minSdk` | Store requirements and library floors |
| Xcode / iOS SDK | CI image, `Podfile` platform | Pods, Swift, native module floors |
| CocoaPods / Ruby | `Gemfile.lock` | iOS dependency resolution |
| Native libraries | lockfile, pods, Gradle | Peer ranges and New Architecture support |

The React Native docs publish a version compatibility matrix; the Expo SDK reference publishes the React Native/React pairing for each SDK. Use the project's resolved versions over any general table.

## Current anchors (checked 2026-12-08)

- React Native 0.88 line: 0.88.1 released 2026-10-27; 0.88.2 tagged 2026-12-07.
- React 19.3.1 on npm (2026-10-14); React Native 0.88 syncs React 19.3.0.
- Metro 0.88.1 standalone (2026-11-26); the Metro version pinned inside React Native can differ, so read the lockfile.
- Expo SDK 58 pairs React Native 0.88, React 19.3.0, React Native Web 0.21.0, Node 22.13.x minimum.
- Expo SDK 58 documents Android 7+ with `compileSdkVersion` 37 and `targetSdkVersion` 36, and iOS 16.4+ with Xcode 26.4+.

These are orientation points. The installed versions decide.

## Staged upgrade procedure

1. **Baseline.** On an unmodified branch, record install, type-check, lint, tests, Metro bundle and both native builds. Do not start if the baseline is already red without documenting it.
2. **Read the release notes** for every major/minor in the range, plus the upgrade helper diff for the template.
3. **Upgrade React Native and React together** to the paired versions; align Metro and CLI.
4. **Reconcile native template diffs** file by file on both platforms. Prefer the template's structure; keep intentional local changes documented.
5. **Reinstall native dependencies** (`pod install`, Gradle sync) and run codegen.
6. **Audit native libraries** for peer ranges and New Architecture support; replace or interop as needed.
7. **Build each platform separately**, then run the app and the critical flows on a device.
8. **Record** the final versions, known incompatibilities and the rollback commit.

## CI versus local

Common divergences: JDK version, Xcode image, CocoaPods cache, Gradle daemon state, Node version, and stale Metro cache. Reproduce CI in a clean checkout before blaming the code. Capture the exact command and environment.

## Cautions

Do not cherry-pick a single native package to "latest". Do not claim an upgrade succeeded from a Metro bundle alone; the native builds and a device run are the evidence.
