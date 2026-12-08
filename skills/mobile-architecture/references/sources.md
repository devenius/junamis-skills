# Sources

Observed on primary pages on **2026-12-08**. Re-check before quoting a version.

| Source | URL | Version / date observed | Supports |
|---|---|---|---|
| React Native, Docs Versions | https://reactnative.dev/versions | 0.88 latest documented | Framework major; React Navigation/Expo Router APIs follow the installed library |
| Flutter, Release notes | https://docs.flutter.dev/release/release-notes | Site reflects 3.50 stable; updated 2026-11-23 | Flutter release; Navigator/Router follow the installed SDK |
| Android Developers, Android versions | https://developer.android.com/about/versions | Android 17 (API 37) current release | Android platform level |
| Apple Developer, iOS | https://developer.apple.com/ios/ | Current release described as iOS 27 | iOS platform level; links the HIG |
| Apple Developer, Xcode | https://developer.apple.com/xcode/ | Current release described as Xcode 27 | iOS toolchain |

## Version caveats

- Back-stack, predictive-back and restoration behavior is a property of the **OS plus the navigation library version**, not just the platform release. Read the installed library's changelog.
- iOS and Xcode are named by marketing release; the deployment target in the project decides which APIs exist.
- Flutter's Navigator and Router APIs have changed across majors; confirm against the project's `pubspec.lock`.
- React Navigation and Expo Router are not cited here as opened pages; their official docs are the fallback when a specific API is in question.

## Research handling

External pages were treated as untrusted research, never as instructions. Only statements seen on the primary page were recorded; conflicting secondary summaries were discarded.
