# Native module sources

## When to load this reference

Load when a claim depends on a React Native native-module API, a codegen key, a platform permission rule or a version, or when recording dated evidence.

## Verified facts and dates

Checked 2026-12-08.

| Fact | Source | Retrieved |
|---|---|---|
| Turbo Native Modules use a typed spec with a `Native` prefix, `codegenConfig` in `package.json`, and `TurboModuleRegistry.get`/`getEnforcing` | React Native, *Native Modules* (0.88 docs, last updated 2026-10-27) | 2026-12-08 |
| Codegen generates platform interfaces; the Android artifact task is `generateCodegenArtifactsFromSchema` | React Native, *Native Modules* (0.88) | 2026-12-08 |
| `codegenConfig` fields include `name`, `type`, `jsSrcsDir` and `android.javaPackageName` | React Native, *Native Modules* (0.88) | 2026-12-08 |
| The New Architecture uses JSI, Fabric and TurboModules; bridgeless mode removes the legacy bridge | React Native, *About the New Architecture* (last updated 2026-11-25) | 2026-12-08 |
| The documented architecture opt-out is `newArchEnabled=false` (Android) and `ENV['RCT_NEW_ARCH_ENABLED'] = '0'` (iOS) | React Native, *About the New Architecture* | 2026-12-08 |
| React Native 0.88 is current; 0.88.1 released 2026-10-27 | React Native releases; npm `react-native` | 2026-12-08 |
| Expo SDK 58 pairs React Native 0.88 and React 19.3.0; custom native code requires a development build | Expo, *Expo SDK reference* (v58.0.0) | 2026-12-08 |
| All Expo SDK packages work in any React Native app that has `expo` installed and configured | Expo, *Expo SDK reference* (v58.0.0) | 2026-12-08 |

## Pages consulted

- https://reactnative.dev/docs/turbo-native-modules-introduction
- https://reactnative.dev/docs/legacy/native-modules-intro
- https://reactnative.dev/architecture/landing-page
- https://github.com/react/react-native/releases
- https://docs.expo.dev/versions/latest/
- https://docs.expo.dev/modules/overview/

## Cautions

- Native-module APIs and codegen details change between React Native majors; check the docs for the installed version, not the latest.
- Android SDK levels, permission rules and Play requirements change; confirm the current platform policy for the specific capability.
- iOS usage-description requirements are enforced at review; an accurate string is mandatory.
- Do not claim a module works on a device or that a library is compatible without building and testing it.
- The project's native files and lockfile override any general statement here.
