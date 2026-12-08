# React Native UI sources

## When to load this reference

Load when a claim depends on a style default, an accessibility prop, a list prop, a library API or a platform behavior, or when recording dated evidence.

## Verified facts and dates

All checks performed 2026-12-08. The project's installed versions are authoritative.

| Fact | Source | Version / date |
|---|---|---|
| React Native 0.88.1 is current stable; React 19.3.0 is paired | reactnative.dev releases | checked 2026-12-08 |
| `flexDirection` defaults to `column`, `flexShrink` to `0`, `alignContent` to `flex-start`, `flex` takes a single number | reactnative.dev/docs/flexbox | 0.88 docs, updated 2026-10-27 |
| `position: 'static'` is available on the New Architecture | reactnative.dev/docs/flexbox | 0.88 docs |
| Accessibility props include `accessible`, `accessibilityLabel/Hint/Role/State/Value`, `accessibilityLiveRegion`, `accessibilityViewIsModal`, `importantForAccessibility`, `accessibilityActions`, and `aria-*` aliases | reactnative.dev/docs/accessibility | 0.88 docs, updated 2026-10-27 |
| VoiceOver is not available in the iOS simulator; use Accessibility Inspector or a device | reactnative.dev/docs/accessibility | 0.88 docs |
| FlatList `windowSize` default 21, `maxToRenderPerBatch` 10, `updateCellsBatchingPeriod` 50, `initialNumToRender` 10 | reactnative.dev/docs/optimizing-flatlist-configuration | 0.88 docs |
| FlashList 2.3.3 is current; v2 is New Architecture only | Shopify/flash-list; npm | 2.3.3, 2026-10-01 |

## Pages consulted

- https://reactnative.dev/docs/flexbox
- https://reactnative.dev/docs/accessibility
- https://reactnative.dev/docs/optimizing-flatlist-configuration
- https://reactnative.dev/releases/overview
- https://www.yogalayout.dev/docs/styling/flex-direction
- https://docs.swmansion.com/react-native-gesture-handler/
- https://docs.swmansion.com/react-native-reanimated/
- https://github.com/Shopify/flash-list

## Caveats

- Prop names, defaults and platform support change between RN majors. Verify against the installed version.
- Gesture Handler, Reanimated, Safe Area and FlashList APIs change across majors; read the installed version's docs.
- Platform behavior differs: an iOS-only prop may be a no-op on Android. Test both.
- No screen-reader or device result is claimed here. Conformance statements require a real VoiceOver/TalkBack run.
