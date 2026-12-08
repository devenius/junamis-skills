# Framework selection

How to identify the stack and choose the right family. Detect from files, not from the user's wording.

## Detection signals

| Signal | Stack |
|---|---|
| `expo` in `package.json`, `app.json`/`app.config.*`, `expo-router` in `app/` | Expo (check managed vs prebuild: is `ios/`/`android/` committed? is `expo-dev-client` present?) |
| `react-native` without `expo`, `index.js`, `android/` + `ios/` | Bare React Native |
| `pubspec.yaml` with `flutter:`, `lib/main.dart`, `.dart` files | Flutter |
| `.xcodeproj`/`.xcworkspace`, `Package.swift`, `.swift` files | Native iOS (may also embed Flutter/RN) |
| `build.gradle(.kts)`, `AndroidManifest.xml`, `.kt`/`.java` | Native Android (may also embed Flutter/RN) |
| `capacitor`/`cordova` config, WebView shell | Hybrid WebView |

A repository can contain more than one (a Flutter module inside a native host, a brownfield RN screen). Record each surface and which one owns the reported symptom.

## Build-mode matrix (React Native / Expo)

| Mode | Evidence | What it proves |
|---|---|---|
| Expo Go | `expo start`, no dev client | JavaScript/UI only; no custom native modules |
| Development build | `expo-dev-client`, EAS profile | Native modules and permissions, on device |
| Prebuild / CNG | `ios/`/`android/` generated, `npx expo prebuild` | Config plugins are the source of native intent |
| Bare / owned native | committed `ios/`/`android/` with no CNG | Native edits are durable but manual |
| Production / store build | signed binary, store track | Release behavior only |

## Selection rules

1. **Family vs capability.** Broad or mixed → `mobile` first. One narrow concern → the capability directly.
2. **Framework is a peer, not a child.** Once detected, load `expo`, `react-native`, `flutter`, `ios` or `android` alongside the relevant `mobile-*` capability.
3. **One capability to three, never seven.** Choose by the highest risk, then add one adjacent capability if the same change touches it.
4. **Cross-domain only when needed.** Add `authentication`, `testing`, `performance`, `react` or `typescript` for a real concern, not because they are related.
5. **Project convention wins** unless it is unsafe; say so when overriding.

## Typical combinations

- Offline cart loses data → `mobile` + `mobile-data` + `mobile-ux` (offline state) + framework.
- Deep link opens the wrong screen → `mobile-architecture` + framework navigation skill.
- Login CTA under keyboard → `mobile-ux` + framework UI skill.
- Token in plain storage → `mobile-security` + `authentication-mobile-auth`.
- Staged Android rollout → `mobile-release` + `expo-deployment` or platform release skill.
- Feed jank → `mobile-performance` + framework performance skill.

## Anti-patterns

- Loading every child of the family.
- Advising from React Native habits in a Flutter or native project.
- Treating Expo Go as evidence for a native behavior.
- Adding a native dependency without owner approval.
- Assuming the newest framework version is installed.
