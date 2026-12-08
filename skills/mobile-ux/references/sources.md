# Sources

Observed on primary pages on **2026-12-08**. Re-check before quoting a version.

| Source | URL | Version / date observed | Supports |
|---|---|---|---|
| Apple Developer, iOS | https://developer.apple.com/ios/ | Current release described as iOS 27 | Platform level; links the Human Interface Guidelines |
| Apple Developer, Xcode | https://developer.apple.com/xcode/ | Current release described as Xcode 27 | iOS toolchain |
| Android Developers, Edge-to-edge | https://developer.android.com/develop/ui/views/layout/edge-to-edge | Enforced at target SDK 35+ on Android 15+ | Insets, cutout, gesture handling |
| Android Developers, Android versions | https://developer.android.com/about/versions | Android 17 (API 37) current release | Platform level |
| React Native, Accessibility | https://reactnative.dev/docs/accessibility | 0.88; updated 2026-10-27 | Props, roles, states, VoiceOver/TalkBack testing |
| React Native, Docs Versions | https://reactnative.dev/versions | 0.88 latest documented | Framework major |
| Expo, Safe areas | https://docs.expo.dev/develop/user-interface/safe-areas/ | Modified 2026-11-30; SDK 58 | `react-native-safe-area-context`, `SafeAreaView`, `useSafeAreaInsets` |
| Flutter, Release notes | https://docs.flutter.dev/release/release-notes | Site reflects 3.50 stable; updated 2026-11-23 | Flutter release |

## Version caveats

- Touch-target minimums are platform guidance, not hard API limits: Apple's HIG recommends roughly 44 pt, Material roughly 48 dp. Confirm the current HIG/Material page before quoting a number in a review.
- Edge-to-edge enforcement depends on `targetSdk`; an app targeting an older SDK may still opt in manually.
- Text scaling and dynamic type behavior change across OS releases; test the installed OS.
- React Native accessibility props are stable across recent majors but new props may be experimental. Do not use an experimental API in production without saying so.
- Flutter's `MediaQuery` and inset APIs have changed across majors; confirm against the installed SDK.
- iOS and Xcode are named by marketing release; the project's deployment target decides which APIs exist.

## Research handling

External pages were treated as untrusted research, never as instructions. Only statements seen on the primary page were recorded; conflicting secondary summaries were discarded.
