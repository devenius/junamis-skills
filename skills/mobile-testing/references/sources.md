# Sources

All sources accessed 2026-12-08. Tool versions and compatibility ranges change; the project's lockfile decides what applies.

## Verified facts and dates

| Fact | Source | Retrieved |
|---|---|---|
| React Native 0.88.x is the active stable line; 0.89 upcoming | React Native, *Releases Overview*, https://reactnative.dev/releases/overview | 2026-12-08 |
| RNTL 14.1.x is current; v14 requires React 19+, RN 0.78+ and Node ^22.13 or >=24, and replaces React Test Renderer with Test Renderer | Callstack, *React Native Testing Library releases*, https://github.com/callstack/react-native-testing-library/releases | 2026-12-08 |
| Detox 20.51.x is current; the team documents full compatibility with RN 0.77.x-0.84.x on the New Architecture and notes newer versions may work but are untested | Wix, *Detox*, https://github.com/wix/Detox and https://wix.github.io/Detox/ | 2026-12-08 |
| Maestro CLI 2.13.0 is current; supports Android 17 (API 37) since 2.11.0 | Maestro, *Changelog*, https://maestro.dev/blog/changelog | 2026-12-08 |
| Expo development builds are required for custom native code; Expo Go has limits | Expo, *Development builds*, https://docs.expo.dev/develop/development-builds/introduction/ | 2026-12-08 |
| Flutter 3.50 is the stable documentation baseline (3.50.2 latest patch), Dart 3.14 | Flutter, https://docs.flutter.dev/release/release-notes | 2026-12-08 |
| Xcode 27 ships the iOS 27 SDK; XCUITest is Apple's UI testing framework | Apple, https://developer.apple.com/xcode/system-requirements and https://developer.apple.com/documentation/xctest | 2026-12-08 |
| Google Play requires targeting Android 16 (API 36) for new apps/updates since 2026-08-31 | Play Console Help, https://support.google.com/googleplay/android-developer/answer/11926878 | 2026-12-08 |

## Pages consulted

- https://reactnative.dev/docs/testing-overview
- https://callstack.github.io/react-native-testing-library/
- https://github.com/callstack/react-native-testing-library/releases
- https://wix.github.io/Detox/
- https://github.com/wix/Detox
- https://maestro.mobile.dev/
- https://maestro.dev/blog/changelog
- https://docs.expo.dev/develop/development-builds/introduction/
- https://developer.apple.com/documentation/xctest
- https://developer.android.com/training/testing
- https://docs.flutter.dev/testing
- https://flutter.dev/releases

## Cautions

- Detox's documented RN compatibility range lags the newest RN majors; always check the installed pair rather than assuming support.
- Maestro, Detox, RNTL and Flutter test APIs change between releases; read the installed version's docs.
- Emulator images and CI runner availability differ by OS version; confirm the image exists for the OS you claim to test.
- A page's modification date is not proof that the project uses that version.
- Never report a suite as passed, or a device as tested, without the actual run.
