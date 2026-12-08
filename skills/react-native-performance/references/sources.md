# React Native performance sources

## When to load this reference

Load when a claim depends on a version, a default value, a profiler workflow or a platform rule, or when recording dated evidence for a report.

## Verified facts and dates

All checks performed 2026-12-08. The project's installed versions are authoritative over these anchors.

| Fact | Source | Version / date |
|---|---|---|
| React Native 0.88.1 is the current stable; 0.88.2 was tagged 2026-12-07; 0.89 is in release candidate | reactnative.dev releases, GitHub releases | checked 2026-12-08 |
| RN 0.88 pairs with React 19.3.0 | reactnative.dev compatibility matrix | checked 2026-12-08 |
| Hermes is the default engine; Hermes V1 is enabled by default in RN 0.88 | reactnative.dev/docs/hermes; RN 0.88 pod scripts | checked 2026-12-08 |
| `windowSize` default 21, `maxToRenderPerBatch` 10, `updateCellsBatchingPeriod` 50, `initialNumToRender` 10, `removeClippedSubviews` true on Android | reactnative.dev/docs/optimizing-flatlist-configuration | 0.88 docs, updated 2026-10-27 |
| FlashList 2.3.3 is current; FlashList v2 is New-Architecture-only | Shopify/flash-list releases; npm | 2.3.3, 2026-10-01 |
| Standalone `systrace` is removed from Android platform-tools; use Android Studio Profiler / Perfetto | reactnative.dev/docs/profiling | 0.88 docs, updated 2026-10-27 |

## Pages consulted

- https://reactnative.dev/docs/performance
- https://reactnative.dev/docs/profiling
- https://reactnative.dev/docs/optimizing-flatlist-configuration
- https://reactnative.dev/docs/hermes
- https://reactnative.dev/releases/overview
- https://github.com/Shopify/flash-list
- https://www.npmjs.com/package/@shopify/flash-list
- https://developer.android.com/studio/profile
- https://developer.apple.com/documentation/xcode/improving-your-app-s-performance

## Caveats

- Tool menus, profiler flags and defaults change between RN, Hermes and platform releases. Verify against the installed version before quoting a command.
- No benchmark numbers are reproduced here. Any performance claim must come from a trace the user captured on their own build and device.
- FlashList stewardship and versions change; check the current release before recommending it.
