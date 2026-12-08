# Yoga layout

## When to load this reference

Load when a layout overflows, collapses, ignores a size, or looks different from the web design.

## How Yoga differs from web CSS

| Property | React Native / Yoga | Web CSS |
|---|---|---|
| `flexDirection` default | `column` | `row` |
| `flexShrink` default | `0` | `1` |
| `alignContent` default | `flex-start` | `stretch` |
| `flex` | single number | `flex: grow shrink basis` |
| `display` | `flex`, `none` (no `grid`, `block`, `inline`) | many |
| `position` | `relative`, `absolute`, `static` (New Architecture only) | same plus more |
| Margin collapsing | Does not happen | Adjacent margins collapse |
| `float` | Not supported | Supported |
| Units | Density-independent points, numbers only, `%` strings | px, rem, em, etc. |
| `zIndex` | Supported, but `elevation` also affects Android draw order | `z-index` |

Yoga implements a subset of Flexbox. Read `https://www.yogalayout.dev/` for the authoritative behavior rather than assuming browser semantics.

## Common constraint bugs

- **`flex: 1` under an unbounded parent.** In a ScrollView the main axis is unbounded, so `flex: 1` does not fill the screen. Size the content or use `contentContainerStyle={{ flexGrow: 1 }}`.
- **`height: '100%'` without a sized ancestor.** Percentage sizes resolve against the parent; if the parent has no height, this collapses. Give the ancestor a real height or use `flex: 1`.
- **Fixed-height row with dynamic text.** Long translations or large fonts clip. Use `minHeight`, let text wrap, or truncate intentionally with `numberOfLines` and an accessible full value.
- **`alignItems: 'stretch'` with a fixed cross-axis size.** Stretch has no effect when the child already has a width/height on the cross axis.
- **Hidden overflow.** RN clips by default on Android and generally on iOS for many views; overflowing children can disappear. Check `overflow` support per platform.
- **Absolute positioning with no containing block.** An absolutely positioned element is placed relative to its nearest non-static ancestor; `position: 'static'` (New Architecture) changes this.

## Text measurement

Text is measured by the native text engine, not by the parent. A `<Text>` in a row can overflow unless the row constrains it (`flexShrink: 1`) or the text truncates. Wrap long text in a `flexShrink: 1` container.

## Safe areas

`SafeAreaView` from React Native core handles iOS only and is limited. Use `react-native-safe-area-context`:

```tsx
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

// provider at the app root
<SafeAreaProvider>
  <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
    <Screen />
  </SafeAreaView>
</SafeAreaProvider>
```

`useSafeAreaInsets()` returns `top`, `right`, `bottom`, `left` for padding a fixed bar or a bottom sheet. Do not hardcode notch or home-indicator heights.

## Keyboard

- `KeyboardAvoidingView` with `behavior="padding"` on iOS and `"height"` on Android (verify per version) and a correct `keyboardVerticalOffset`.
- `keyboardShouldPersistTaps="handled"` so a tap on a button works while the keyboard is open.
- Listen to `Keyboard` events or use `react-native-keyboard-controller` when you need precise animation tracking.
- Combine keyboard insets with safe-area insets; do not double-count them.

## Sizing helpers

- `useWindowDimensions()` for width/height and rotation, instead of `Dimensions.get` at module load.
- `PixelRatio.getFontScale()` to reason about large text.
- Breakpoints via a small helper rather than many `Platform` branches.

## Debugging

1. Reproduce at the smallest supported width and the largest font scale.
2. Add temporary colored borders to see the box model.
3. Check each ancestor for a missing size.
4. Test both platforms; Yoga is shared, but native text and platform defaults differ.
