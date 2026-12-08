# Expo sources

## When to load this reference

Load when a claim depends on an Expo SDK version, a CLI flag, a config key, a release behavior or a platform rule, or when recording dated evidence for a change report.

## Verified facts and dates

| Fact | Source | Retrieved |
|---|---|---|
| SDK 58 pairs with React Native 0.88, React 19.3.0, React Native Web 0.21.0, Node.js 22.13.x minimum | Expo, *Expo SDK reference* (v58.0.0, modified 2026-09-17) | 2026-12-08 |
| SDK 58 documents Android 7+ with `compileSdkVersion` 37 and `targetSdkVersion` 36; iOS 16.4+ and Xcode 26.4+ | Expo, *Expo SDK reference* | 2026-12-08 |
| `expo install --check` exits non-zero in CI; `--fix` updates invalid versions | Expo, *Expo CLI* (modified 2026-12-01) | 2026-12-08 |
| `expo-doctor` checks dependencies, app config and native-directory sync | Expo, *Tools for development* (modified 2026-11-02) | 2026-12-08 |
| Dynamic app config cannot return a promise; `extra` and `Constants.expoConfig` are readable at runtime | Expo, *Configure with app config* (modified 2026-12-07) | 2026-12-08 |
| Config plugins may be async only in rare native-communication cases and are otherwise synchronous; mods run during prebuild sync | Expo, *Introduction to config plugins* (modified 2026-09-17) | 2026-12-08 |
| A development build is required for custom native code; rebuild after native dependency, app config or SDK changes | Expo, *Introduction to development builds* (modified 2026-11-02) | 2026-12-08 |
| EAS Update cannot change native code, permissions or the SDK | Expo, *Expo Update* (modified 2026-12-04) | 2026-12-08 |
| `appVersion` and `fingerprint` are documented runtime-version policies; `appVersion` is the recommended default in deployment guidance | Expo, *Runtime versions and updates* (modified 2026-11-02); *Deploy updates* | 2026-12-08 |
| Only one rollout may be active per branch, platform and runtime version; `--force-end-active-rollout` requires EAS CLI 24.9.0+ | Expo, *Rollouts* (modified 2026-11-02) | 2026-12-08 |
| A build's channel is fixed at build time; channel surfing exists from SDK 54+ | Expo, *Deploy updates* (modified 2026-11-02) | 2026-12-08 |
| App Store guideline 2.5.2 restricts downloading code that changes app features; OTA updates must follow platform rules | Apple, *App Review Guidelines* (living document) | 2026-12-08 |
| Google Play staged rollouts apply to updates, not first releases, and do not increase automatically | Google Play Console Help, *Release app updates with staged rollouts* (living document) | 2026-12-08 |

## Pages consulted

- https://docs.expo.dev/versions/v58.0.0/
- https://docs.expo.dev/more/expo-cli/
- https://docs.expo.dev/develop/tools/
- https://docs.expo.dev/workflow/configuration/
- https://docs.expo.dev/develop/development-builds/introduction/
- https://docs.expo.dev/config-plugins/introduction/
- https://docs.expo.dev/router/introduction/
- https://docs.expo.dev/router/advanced/authentication/
- https://docs.expo.dev/guides/monorepos/
- https://docs.expo.dev/build/eas-json/
- https://docs.expo.dev/build-reference/app-versions/
- https://docs.expo.dev/eas-update/introduction/
- https://docs.expo.dev/eas-update/runtime-versions/
- https://docs.expo.dev/eas-update/deployment/
- https://docs.expo.dev/eas-update/rollouts/
- https://docs.expo.dev/submit/introduction/
- https://developer.apple.com/app-store/review/guidelines/
- https://support.google.com/googleplay/android-developer/answer/6346149

## Cautions

Expo ships three SDK releases per year and changes CLI flags between minor releases. Re-check the SDK table, EAS JSON schema and EAS CLI requirements before quoting a command. A page's modification date is not proof that the project uses that version.

## Sources

All sources above were accessed 2026-12-08. The project's installed versions and lockfile override any general statement in this file.
