# React Native testing sources

## When to load this reference

Load when a claim depends on a test-library version, an API name, a CLI capability or a platform limit, or when recording dated evidence.

## Verified facts and dates

All checks performed 2026-12-08. The project's installed versions are authoritative.

| Fact | Source | Version / date |
|---|---|---|
| React Native 0.88.1 is current stable; React 19.3.0 is paired | reactnative.dev releases | checked 2026-12-08 |
| RNTL 14.1.1 is current; 14.1.0 added RN 0.88 / React 19.3 support | callstack/react-native-testing-library releases; npm | 14.1.1, 2026-12-01 |
| Jest 30.5.2 is current stable | jestjs.io; GitHub releases | 30.5.2, 2026-09-18 |
| Detox 20.51.4 is the latest stable; 21.x is in release candidate | wix/Detox releases; npm | 20.51.4, 2026-06-16 |
| Maestro CLI 2.13.0 is current | maestro.dev changelog; GitHub releases | 2.13.0, 2026-11-27 |
| Component tests run in Node and do not exercise iOS/Android native code | reactnative.dev/docs/testing-overview | 0.88 docs, updated 2026-10-27 |
| Maestro supports emulators, simulators and physical Android devices; physical iOS devices are not supported | mobile-dev-inc/Maestro README | checked 2026-12-08 |

## Pages consulted

- https://reactnative.dev/docs/testing-overview
- https://reactnative.dev/releases/overview
- https://github.com/callstack/react-native-testing-library/releases
- https://oss.callstack.com/react-native-testing-library
- https://jestjs.io/docs/tutorial-react-native
- https://github.com/wix/Detox
- https://wix.github.io/Detox/
- https://maestro.mobile.dev/
- https://github.com/mobile-dev-inc/Maestro

## Caveats

- Matcher names, mock paths and setup helpers change between RNTL, Reanimated, Gesture Handler and Safe Area versions. Read the installed package's testing docs rather than an old tutorial.
- Detox and Maestro capabilities change quickly; verify CLI version and platform support before promising a device flow.
- No test run, build or device result is claimed here. Any "passing" statement must be backed by a command the user actually ran.
