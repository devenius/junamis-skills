# Sources

All sources below were accessed 2026-12-08. Versions are orientation points, not assumptions about the project; the installed lockfile and toolchain decide what applies.

## Verified facts and dates

| Fact | Source | Retrieved |
|---|---|---|
| React Native 0.88.x is the active stable line; 0.87.x is active; 0.89 is upcoming | React Native, *Releases Overview*, https://reactnative.dev/releases/overview | 2026-12-08 |
| React Native 0.88 pairs with React 19.3.0 and Metro 0.87, Hermes V1 default | React Native, *0.88 release blog*, https://reactnative.dev/blog/2026/10/19/react-native-0.88 | 2026-12-08 |
| FlatList defaults: `initialNumToRender` 10, `maxToRenderPerBatch` 10, `updateCellsBatchingPeriod` 50, `windowSize` 21, `removeClippedSubviews` true on Android | React Native, *Optimizing FlatList Configuration*, https://reactnative.dev/docs/optimizing-flatlist-configuration | 2026-12-08 |
| `getItemLayout` skips measurement for fixed-height rows | React Native, *Performance Overview*, https://reactnative.dev/docs/performance | 2026-12-08 |
| Baseline Profiles pre-compile hot code; Startup Profiles optimize DEX layout and are documented as typically 15-30% faster startup than Baseline alone | Android Developers, *Baseline Profiles overview*, https://developer.android.com/topic/performance/baselineprofiles/overview and *Create Startup Profiles*, https://developer.android.com/topic/performance/baselineprofiles/dex-layout-optimizations | 2026-12-08 |
| Macrobenchmark measures TTID and TTFD with `StartupTimingMetric` and `CompilationMode` | Android Developers, *Benchmark Baseline Profiles*, https://developer.android.com/topic/performance/baselineprofiles/measure-baselineprofile | 2026-12-08 |
| Flutter 3.50 is the stable documentation baseline (3.50.2 latest patch), Dart 3.14 | Flutter, https://docs.flutter.dev/release/release-notes and https://docs.flutter.dev | 2026-12-08 |
| Xcode 27 ships the iOS 27 SDK; uploads currently require Xcode 26 / iOS 26 SDK; iOS 27 SDK required from April 2027 | Apple, *SDK and system requirements*, https://developer.apple.com/xcode/system-requirements and *Submitting*, https://developer.apple.com/app-store/submitting/ | 2026-12-08 |
| Google Play requires new apps/updates to target Android 16 (API 36) since 2026-08-31 | Play Console Help, https://support.google.com/googleplay/android-developer/answer/11926878 | 2026-12-08 |
| Expo SDK 58 pairs with React Native 0.88 (see the ready `expo` skill) | Expo, https://docs.expo.dev/versions/v58.0.0/ | 2026-12-08 |

## Pages consulted

- https://reactnative.dev/docs/performance
- https://reactnative.dev/docs/optimizing-flatlist-configuration
- https://reactnative.dev/docs/flatlist
- https://reactnative.dev/releases/overview
- https://reactnative.dev/blog/2026/10/19/react-native-0.88
- https://developer.android.com/topic/performance/baselineprofiles/overview
- https://developer.android.com/topic/performance/baselineprofiles/dex-layout-optimizations
- https://developer.android.com/topic/performance/baselineprofiles/measure-baselineprofile
- https://developer.android.com/studio/profile
- https://developer.apple.com/documentation/xcode/improving-your-app-s-performance
- https://developer.apple.com/xcode/system-requirements
- https://docs.expo.dev/versions/latest/sdk/image/
- https://docs.flutter.dev/perf
- https://docs.flutter.dev/release/release-notes

## Cautions

- React Native ships several majors a year and the list defaults can change; re-read the installed version's docs before quoting a default.
- Tool names, profiler layouts and CLI flags change between Android Studio, Xcode and Flutter releases. Verify before naming a command.
- A benchmark percentage from a vendor page is not your app's result. Reproduce it on your device or do not cite it as yours.
- A page's modification date is not proof that the project uses that version.
