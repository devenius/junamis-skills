---
name: flutter-platform
description: "Use for Flutter work that crosses into the host platform: MethodChannel, EventChannel, Pigeon and native Kotlin/Swift code, federated plugins, runtime permissions and manifest or Info.plist declarations, platform detection, deep links, notifications, filesystem paths, secure storage and platform build configuration. Not for pure widgets, data-layer design or generic mobile product policy."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: flutter
  category: mobile-desktop
  kind: capability
---

# Flutter platform

## Purpose and activation

Own the boundary between Dart and the operating system: the channel contract, the plugin that implements it, the permission the OS enforces, the manifest or plist entry that must exist, the deep link that must resolve, the path or keychain that stores data, and the build configuration that produces each target. The recurring failure is a mismatch across that boundary: a channel name with a typo, a handler missing after hot restart, a permission declared in Dart but not in the manifest, an iOS usage string absent so the app crashes on first request, a plugin that only supports one platform, or a release build signed with the wrong flavor.

The outcome is a platform integration with a discovered toolchain, an explicit Dart/native contract, declared and requested permissions justified at the point of use, per-platform build evidence, and a documented fallback where a platform lacks the capability.

Activate when:

- a Flutter app needs a native capability or an existing plugin misbehaves;
- the task involves `MethodChannel`, `EventChannel`, `BasicMessageChannel`, Pigeon, platform views or FFI;
- permissions, manifests, `Info.plist`, entitlements, deep links, notifications, secure storage or file paths are involved;
- platform detection or conditional imports shape the code;
- a build, flavor, signing, minimum-SDK or plugin-registration problem blocks a target.

Deactivate when the task is purely Dart data flow, widget rendering or test strategy; load the sibling instead.

## When not to use

- Async, repositories, HTTP, JSON or local persistence logic: use `flutter-data`.
- Widgets, layout, theming or navigation UI: use `flutter-ui`.
- Provider/notifier architecture: use `flutter-state`.
- Test harness, golden tests, profiling or release measurement: use `flutter-performance-testing`.
- Cross-framework mobile policy such as permission UX principles, store privacy rules or release process: use `mobile`, `mobile-security` or `mobile-release`.
- Native iOS or Android app architecture outside a Flutter host: use `ios`, `ios-platform`, `android` or `android-platform`.
- Pure Dart language or isolate questions: use `dart` (planned).

## Project discovery

| Area | Evidence to collect |
|---|---|
| Toolchain | `flutter --version`, `flutter doctor -v`, `dart --version`, `pubspec.yaml` environment and lockfile. Flutter 3.50.2 / Dart 3.14.2 was stable on 2026-12-05. |
| Targets | Which of Android, iOS, macOS, Windows, Linux, web actually ship; which are configured but untested. |
| Platforms directories | `android/`, `ios/`, `macos/`, `windows/`, `linux/`, `web/`; whether they are committed or generated. |
| Native toolchain | Android Gradle plugin, Kotlin, `compileSdk`, `minSdk`, `targetSdk`; Xcode version, iOS deployment target, Swift version; CocoaPods or Swift Package Manager. |
| Plugins | Resolved plugin versions, which are federated, which have native code, which support each target, and any `dependency_overrides`. |
| Channels | Existing `MethodChannel`/`EventChannel` names, codecs, Pigeon-generated files, handlers in Kotlin/Swift, and error codes. |
| Permissions | Android manifest entries and `targetSdk`; iOS `Info.plist` usage strings and entitlements; what is requested at runtime and when. |
| Links and notifications | URL schemes, verified App/Universal Links, associated-domain files, notification channels, push setup, entitlement files. |
| Storage | Where files and secrets live: `path_provider` directories, `flutter_secure_storage` options, keychain accessibility, encryption. |
| Build config | Flavors, `--dart-define`, product flavors, schemes, signing config ownership, CI commands. |
| Tests | Host tests, widget tests with mocked channels, integration tests on a device or emulator, plugin tests. |
| Acceptance | Observable native behavior on a named platform and build mode, including the denied-permission path. |

If the target platform, native toolchain or plugin support cannot be established, stop before changing native code and report the gap.

## Workflow

1. **Restate the outcome.** Which native capability, on which platforms, in which build mode, and how it will be observed.
2. **Discover** the table above. Run `flutter doctor -v` and record the target devices available.
3. **Bound the task.** Confirm it is `flutter-platform`; name the sibling that owns any data or UI part.
4. **Prefer an existing plugin.** Check pub.dev support for every target before writing native code. A maintained federated plugin is usually cheaper and safer than a custom channel.
5. **Define the contract.** Name the channel, codec, methods, argument types, errors and threading expectations. Prefer Pigeon for typed, multi-method interfaces; keep the generated files out of manual edits.
6. **Handle the OS rules.** Declare only what is used, add the iOS usage string for every protected resource, request at the point of use with a rationale, and handle denied, permanently denied and restricted.
7. **Implement both sides.** Dart client, Android handler in Kotlin, iOS/macOS handler in Swift, registration through the generated registrant. Keep native code small and move it into a plugin when it is reusable.
8. **Configure builds.** Set the required minimum SDK, deployment target and Gradle/Xcode settings; verify debug and release, and each flavor that ships the feature.
9. **Verify on a real target.** Emulator for logic, device for hardware-backed features (camera, biometrics, notifications, secure enclave). Test denial and permanent denial, not only the happy path.
10. **Report.** State the contract, files changed, platforms tested, build commands, evidence and what could not be tested.

### Decision points

- **Plugin or custom channel?** Use a plugin if one supports all shipping targets with a compatible license and maintenance level. Write a channel only for project-specific behavior, and prefer Pigeon over stringly-typed methods.
- **Simple method or event stream?** `MethodChannel` for request/response; `EventChannel` for sensor, status or continuous native events; `BasicMessageChannel` for raw messages.
- **Runtime permission or compile-time declaration?** Both are usually required. A manifest entry alone does not grant a dangerous Android permission; an iOS usage string alone does not authorize the feature.
- **Task at startup or at use?** Request when the user triggers the feature, with a short explanation. Startup batches create denial fatigue.
- **Native view or Flutter UI?** Prefer Flutter UI plus a plugin for data. Use platform views only for a real native widget (map, camera preview, ad) and budget for composition and performance cost.

## Correctness, security and operations

**Channel contract.** Channel names, method names and argument map keys must match exactly on both sides. Dart sends a `Map` that Kotlin receives as `Map<*, *>` and Swift as `[String: Any]`; cast defensively and reject wrong types with an error, not a crash. Return `result.success`, `result.error(code, message, details)` or `result.notImplemented()` exactly once. A missing handler yields `MissingPluginException`; a handler that never calls a result hangs the Dart future.

**Threading.** Dart calls arrive on the platform thread (main/UI thread). Move blocking native work off it and reply on the same thread the platform requires. Touching UI from a background thread crashes or corrupts state.

**Registration.** Use the generated plugin registrant and the embedding v2 (`FlutterActivity`, `FlutterViewController`). Do not hand-edit generated registration. After adding a plugin, restart the app fully; hot reload does not register new native code.

**Federated plugins.** Split app-facing, platform interface and platform implementation. Use `plugin_platform_interface` for the token so third-party implementations cannot accidentally extend a concrete class. Verify each platform implementation's support, not just the app-facing package.

**Permissions.** Declare the minimum set. Android: `<uses-permission>` in the manifest, runtime request for dangerous permissions, and `targetSdk`-dependent behavior. iOS: a usage description for every protected API (`NSCameraUsageDescription`, `NSLocationWhenInUseUsageDescription`, ...) or the app terminates; App Store review also rejects unexplained permissions. Explain the reason, handle `denied`, `permanentlyDenied` and `restricted`, and route to settings when the OS stops prompting. Never request a permission you do not use.

**Platform detection.** Check `kIsWeb` from `package:flutter/foundation.dart` before anything that imports `dart:io`, which does not exist on web. `defaultTargetPlatform` is web-safe; `Platform.isAndroid` is not. Use conditional imports or a platform abstraction rather than scattered checks. For UI adaptation, `Theme.of(context).platform` may be the better signal than the host OS.

**Deep links and notifications.** Verify scheme, host and path, not just that the app opens. Android App Links need the intent filter plus `assetlinks.json` on the domain; iOS Universal Links need associated domains plus `apple-app-site-association`. Handle cold start and already-running delivery separately, and sanitize the URL before routing. For notifications, create channels, request the runtime permission (Android 13+ `POST_NOTIFICATIONS`, iOS authorization), and remember that scheduling or push acceptance is not proof of delivery.

**Filesystem and secure storage.** Use `path_provider` directories (`documents`, `support`, `cache`, `temporary`); never hard-code separators. The cache directory may be cleared by the OS. Store tokens and keys with `flutter_secure_storage` (Keychain on Apple, Keystore-backed on Android), choose accessibility deliberately, and note that iOS Keychain items can survive uninstall. Never log secrets.

**Builds.** Keep `minSdk`/`targetSdk`/deployment target consistent with plugin requirements. Prefer `--dart-define` or flavor files over editing generated constants. Verify both debug and release; a plugin can work in debug and fail in release because of shrinking, signing or missing entitlements. Signing keys and store credentials are owner actions; hand off, never commit them.

Version-dependent advice: check the installed Flutter and plugin versions. The iOS/macOS dependency manager (CocoaPods versus Swift Package Manager), Android Gradle plugin behavior and the embedding API differ across Flutter majors.

## Failure modes and recovery

| Symptom | Likely cause | Recovery |
|---|---|---|
| `MissingPluginException` | Plugin not registered, wrong channel name, platform unsupported | Full restart, check version and platform support |
| Dart future never completes | Native handler returns without a result, or throws | Always reply exactly once; wrap in try/catch |
| `PlatformException` with a vague code | Native error not mapped | Return stable codes and messages; log details natively |
| App crashes on first permission use | Missing iOS usage string | Add the correct description and retest |
| Permission always denied | Not declared, or previously permanently denied | Manifest/plist check; send the user to settings |
| Works on emulator, not device | Hardware-backed feature | Test on a real device |
| Deep link opens app but wrong screen | Path not validated or router not ready | Parse and sanitize; defer until router initialized |
| Notification never appears | Channel missing, permission denied, battery restrictions | Check channel, permission and delivery logs |
| Debug works, release fails | Shrinking, signing, entitlement or flavor mismatch | Build release locally; compare configs |
| Secure value lost or readable after uninstall | Wrong keychain accessibility or platform expectation | Choose accessibility; document platform behavior |

If a device, signing identity, developer account or plugin is unavailable, stop and report exactly which platform behavior is unverified.

## Verification and completion criteria

```bash
flutter doctor -v
flutter pub deps --style=compact
flutter analyze
flutter test
flutter build apk --debug
flutter build appbundle --release
flutter build ios --debug --no-codesign
```

Use the commands that apply to the project and record their real output. Add the task-specific evidence: a widget test with a mocked `MethodChannel` (`setMockMethodCallHandler` / `TestDefaultBinaryMessengerBinding`), a plugin unit test, an integration test on a device, a denied-permission walkthrough, a cold-start deep link, or an actual notification delivered to the tray.

Complete when:

- the Flutter, Dart, plugin and native toolchain versions are recorded;
- the Dart/native contract and its error codes are documented;
- permissions are minimal, declared on each platform, justified and handled when denied;
- platform detection is web-safe and conditional where needed;
- debug and release builds for shipping targets were attempted, with results;
- behavior was observed on a named device or emulator, and untested hardware is listed;
- signing, store submission and account changes remain owner actions.

## Related first-party skills

Load on demand; none is mandatory.

- `flutter` — family entry point for broad or unclassified Flutter work.
- `flutter-data` — repositories, async state, persistence and offline around the native data.
- `flutter-ui` — screens and widgets that surface the capability.
- `flutter-state` — owning the result of a permission or channel call.
- `flutter-performance-testing` — profiling and test strategy, including plugin tests.
- `mobile` and `mobile-security` — cross-framework permission, privacy and platform policy.
- `mobile-release` and `mobile-testing` — release process and device matrix.
- `ios-platform` and `android-platform` — native-side architecture when the Flutter host is not the whole story.
- `dart` (planned) — FFI, isolates and language-level interop.
- `security-secrets` — secret storage, rotation and leakage response.

## External recommendations

None. `catalog/external-skills.yaml` was checked and contains no Flutter-specific entry. `vercel-native` targets React Native and does not apply. Use the official Flutter documentation, the plugin's own README and changelog, and the platform vendor docs. Recommendations are advisory and never installed or bundled automatically.

## Sources

- Flutter, *Flutter SDK releases* (stable 3.50.2 / Dart 3.14.2, 2026-12-05): https://storage.googleapis.com/flutter_infra_release/releases/releases_linux.json
- Flutter, *Write platform-specific code with platform channels* (page updated 2026-11-23): https://docs.flutter.dev/platform-integration/platform-channels
- Flutter, *Developing packages & plugins* (page updated 2026-11-23): https://docs.flutter.dev/packages-and-plugins/developing-packages
- Flutter, *Deep linking* (page updated 2026-11-23): https://docs.flutter.dev/ui/navigation/deep-linking
- Flutter, *Supported platforms*: https://docs.flutter.dev/reference/supported-platforms
- Flutter, *Impeller rendering engine* (page updated 2026-08-21): https://docs.flutter.dev/perf/impeller
- pub.dev package API for `permission_handler` 13.1.1, `flutter_secure_storage` 11.2.0, `path_provider` 2.1.6, `app_links` 7.2.2, `flutter_local_notifications` 23.0.4, `package_info_plus` 10.2.2 and `device_info_plus` 13.3.0, read 2026-12-08: https://pub.dev/api/packages/

The project's `pubspec.lock`, `android/` Gradle files and `ios/` project settings override every general statement here.

## Reference map

| File | Load when |
|---|---|
| [Platform channels](references/platform-channels.md) | Designing a MethodChannel/EventChannel contract, Pigeon, error codes, threading or a federated plugin |
| [Plugins, permissions and storage](references/plugins-permissions-storage.md) | Selecting a plugin, declaring and requesting permissions, handling denial, or using secure storage and file paths |
| [Native builds and links](references/native-builds-and-links.md) | Writing Kotlin/Swift, configuring flavors and SDK levels, deep links, notifications or platform detection |
| [Failure modes](references/failure-modes.md) | Diagnosing missing plugins, hung futures, permission crashes, link failures or release-only breakage |
| [Sources](references/sources.md) | Checking the exact page, plugin version and retrieval date behind a claim |
