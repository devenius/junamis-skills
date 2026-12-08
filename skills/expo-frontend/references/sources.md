# Expo frontend sources

## When to load this reference

Load when a UI recommendation depends on an Expo, React Native or NativeWind version, a theming or safe-area behavior, or a dated accessibility claim.

## Verified facts and dates

| Fact | Source | Retrieved |
|---|---|---|
| `userInterfaceStyle` supports `automatic`, `light` and `dark`; absent means light | Expo, *Color themes* (modified 2026-07-20) | 2026-12-08 |
| Android development builds need `expo-system-ui` for appearance support | Expo, *Color themes* | 2026-12-08 |
| `react-native-safe-area-context` provides `SafeAreaView` and `useSafeAreaInsets`; web uses CSS `env(safe-area-inset-*)` | Expo, *Safe areas* (modified 2026-11-30) | 2026-12-08 |
| SDK 58+ Expo Router disables automatic safe-area measurements on web; do not add another provider | Expo, *Safe areas* | 2026-12-08 |
| `expo-image` defaults to `cachePolicy: 'disk'`; supports `contentFit`, `placeholder`, `transition`, `recyclingKey` and accessibility labels | Expo, *Expo Image* (v58.0.0, modified 2026-11-06) | 2026-12-08 |
| React Native accessibility props include `accessibilityRole`, `role`, `accessibilityState`, `accessibilityValue`, live regions and modal containment | React Native, *Accessibility* (0.88, last updated 2026-10-27) | 2026-12-08 |
| NativeWind 4.2.7 is the stable line and uses Tailwind CSS v3 with Babel and Metro integration | NativeWind, *Installation* (updated 2026-09-14) | 2026-12-08 |
| SDK 58 pairs with React Native 0.88 and React 19.3.0 | Expo, *Expo SDK reference* (v58.0.0, modified 2026-09-17) | 2026-12-08 |
| WCAG 2.2 requires 4.5:1 normal-text contrast, 3:1 large text and reflow at 320 CSS px | W3C, *WCAG 2.2* (Recommendation, 12 December 2024) | 2026-12-08 |

## Pages consulted

- https://docs.expo.dev/develop/user-interface/color-themes/
- https://docs.expo.dev/develop/user-interface/safe-areas/
- https://docs.expo.dev/versions/v58.0.0/sdk/image/
- https://reactnative.dev/docs/accessibility
- https://www.nativewind.dev/docs/getting-started/installation
- https://docs.expo.dev/versions/v58.0.0/
- https://www.w3.org/TR/WCAG22/

## Cautions

NativeWind v5 is a release candidate; its setup differs from the stable v4 line. Reanimated, `expo-image` and Router behavior change between SDKs. A page's modification date is not proof of the installed package. Screenshots and accessibility claims require device evidence, not inference from documentation.

## Sources

All sources above were accessed 2026-12-08. The project's installed packages and the tested devices override general statements in this file.
