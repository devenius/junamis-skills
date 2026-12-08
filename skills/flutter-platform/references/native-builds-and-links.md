# Native builds, links and notifications

Load when touching Kotlin/Swift project files, flavors, SDK levels, deep links, notifications or platform detection in a Flutter app.

## Platform detection

```dart
import 'package:flutter/foundation.dart'
    show kIsWeb, defaultTargetPlatform, TargetPlatform;

bool get isMobileNative =>
    !kIsWeb &&
    (defaultTargetPlatform == TargetPlatform.android ||
        defaultTargetPlatform == TargetPlatform.iOS);
```

- `dart:io` (`Platform.isAndroid`, `File`, `Directory`) is unavailable on web. Guard with `kIsWeb` or use conditional imports:

```dart
import 'stub.dart'
    if (dart.library.io) 'io_impl.dart'
    if (dart.library.js_interop) 'web_impl.dart';
```

- `defaultTargetPlatform` is available everywhere and is the right default for behavior.
- `Theme.of(context).platform` reflects the theme's platform and is often better for UI.
- Do not scatter `Platform.is*` checks; put the difference behind one abstraction.

## Android configuration

Read the real files before advising: `android/settings.gradle(.kts)`, `android/build.gradle(.kts)`, `android/app/build.gradle(.kts)`, `gradle/wrapper/gradle-wrapper.properties`, `AndroidManifest.xml`.

- The Flutter Gradle plugin ties Flutter, the Android Gradle plugin, Kotlin and Java versions together. A plugin's `minSdk` requirement appears as a manifest merge error at build time.
- Set `compileSdk`, `minSdk` and `targetSdk` deliberately. `targetSdk` drives runtime behavior and store requirements.
- `ndkVersion` mismatches are a common plugin error.
- Flavors: define `productFlavors`, matching `--flavor` names and manifest placeholders. Keep signing configs out of version control.
- Prefer `--dart-define` or `--dart-define-from-file` for environment values over editing generated constants.
- `flutter build appbundle --release` for Play; `apk` for local or sideload. Signing is an owner action.
- Verify the merged manifest instead of assuming the declaration landed.

## iOS and macOS configuration

Read `ios/Podfile`, `ios/Runner.xcodeproj` settings, `ios/Runner/Info.plist`, `Runner.entitlements` and any `Package.swift`/Swift package references.

- Confirm whether the project resolves dependencies with CocoaPods or Swift Package Manager; Flutter's default has changed across recent majors. Do not assume.
- Set the deployment target high enough for every plugin, in both the Podfile and the Xcode project.
- Add usage descriptions and capabilities (push, associated domains, keychain sharing) in Xcode.
- `flutter build ios --debug --no-codesign` proves compilation without an identity.
- A device build needs a signing team and provisioning profile owned by the user.

## Deep links

Two mechanisms matter: the URL enters the app, and the router shows the right screen.

### Entering the app

- **Android App Links**: intent filter with `autoVerify="true"`, the `https` scheme, host and path prefix; publish `/.well-known/assetlinks.json` at the domain.
- **iOS Universal Links**: associated domains entitlement (`applinks:example.com`); publish `/.well-known/apple-app-site-association`.
- **Custom scheme**: `myapp://...` works without domain verification but can be claimed by another app; do not use it for sensitive actions.
- Plugin-based delivery (`app_links` 7.2.2 on 2026-12-08) versus the framework/router integration differs by Flutter version. Check the installed version's deep-linking docs.

### Routing

- Handle cold start (`getInitialLink`/initial URI) and warm delivery (`uriLinkStream`) separately.
- Wait until the router is initialized before navigating.
- Parse with `Uri.parse`, validate host and path, reject unknown or malformed routes, and never trust parameters for authorization.
- Test on a device with `adb shell am start -a android.intent.action.VIEW -d "..."` and `xcrun simctl openurl booted "..."`.

## Notifications

`flutter_local_notifications` 23.0.4 (2026-12-08) is the common local-notification plugin; remote push uses Firebase Cloud Messaging or APNs.

Checklist:

- Android: create a notification channel; request `POST_NOTIFICATIONS` on Android 13+; declare exact-alarm permission if scheduling exact alarms; account for battery optimization.
- iOS: request authorization; configure foreground presentation; remote notifications need the push capability and APNs.
- Initialize the plugin once and handle the launch payload.
- A scheduled notification or accepted push is not proof of delivery. Verify in the tray on a device.
- Do not put secrets or sensitive content in notification text, which may appear on a locked screen.

## Build matrix

| Goal | Command |
|---|---|
| Analyze and test | `flutter analyze`, `flutter test` |
| Debug on device | `flutter run -d <id>` |
| Profile performance | `flutter run --profile` (see `flutter-performance-testing`) |
| Android release artifact | `flutter build appbundle --release` |
| iOS compile check | `flutter build ios --debug --no-codesign` |
| Web | `flutter build web` |
| Desktop | `flutter build macos|windows|linux` |
| Clean toolchain reset | `flutter clean && flutter pub get` |

Record `flutter doctor -v` output and which devices were actually used. A build that compiles is not a feature that works.
