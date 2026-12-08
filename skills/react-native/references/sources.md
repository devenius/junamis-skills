# React Native sources

## When to load this reference

Load when a claim depends on a React Native version, a build flag, a default, a package pairing or a platform rule, or when recording dated evidence for a change report.

## Verified facts and dates

Checked 2026-12-08. Versions move; re-verify before quoting.

| Fact | Source | Retrieved |
|---|---|---|
| React Native 0.88 is the current documented line; 0.88.1 released 2026-10-27 and 0.88.2 tagged 2026-12-07 | React Native releases (`github.com/react/react-native/releases`); npm `react-native` | 2026-12-08 |
| React Native 0.88 syncs React 19.3.0; npm `react` latest is 19.3.1 (2026-10-14) | npm `react`; React Native 0.88 release notes | 2026-12-08 |
| The New Architecture (Fabric, TurboModules, JSI, bridgeless) is the default since 0.76; documented opt-out is `newArchEnabled=false` (Android) and `ENV['RCT_NEW_ARCH_ENABLED'] = '0'` (iOS Podfile) | React Native, *About the New Architecture* (last updated 2026-11-25) | 2026-12-08 |
| Metro 0.88.1 published 2026-11-26; the Metro version pinned inside React Native may differ | Metro releases (`github.com/react/metro/releases`) | 2026-12-08 |
| Expo SDK 58 pairs React Native 0.88, React 19.3.0, React Native Web 0.21.0 and Node 22.13.x minimum; Android 7+ with `compileSdkVersion` 37 / `targetSdkVersion` 36; iOS 16.4+ and Xcode 26.4+ | Expo, *Expo SDK reference* (v58.0.0) | 2026-12-08 |
| Expo Router is a file-based router for React Native and web; it is built on `react-native-screens` and is only available in Expo CLI/Metro projects | Expo, *Introduction to Expo Router* (modified 2026-11-17) | 2026-12-08 |
| Turbo Native Modules are defined by a typed spec (`Native` prefix), Codegen via `codegenConfig`, and a native implementation of the generated interface | React Native, *Native Modules* (0.88 docs, last updated 2026-10-27) | 2026-12-08 |

## Pages consulted

- https://reactnative.dev/docs/getting-started
- https://reactnative.dev/architecture/landing-page
- https://reactnative.dev/docs/turbo-native-modules-introduction
- https://github.com/react/react-native/releases
- https://www.npmjs.com/package/react-native
- https://www.npmjs.com/package/react
- https://github.com/react/metro/releases
- https://docs.expo.dev/versions/latest/
- https://docs.expo.dev/router/introduction/

## Cautions

- A page's "last updated" date is not proof that the installed project uses that version.
- The Metro version shipped inside React Native can differ from the standalone Metro release; use the lockfile.
- React Native has several releases per year and patch releases move weekly; verify the exact patch before citing it.
- The project's `package.json`, lockfile, `ios/Podfile`, `android/gradle.properties` and CI override any general statement here.
