# Gestures and lists

## When to load this reference

Load when a gesture fights scrolling or back navigation, when choosing a list component, or when a touch target or press state is wrong.

## Touch primitives

| Primitive | Use |
|---|---|
| `Pressable` | Preferred modern primitive. Provides pressed/hovered/focused state via a function child, supports `hitSlop`, `disabled`, `accessibilityState`. |
| `TouchableOpacity` / `TouchableHighlight` / `TouchableWithoutFeedback` | Legacy `Touchable*`. Migrate to `Pressable` incrementally with behavior parity. |
| `Button` | Simple accessible button with platform styling; limited customization. |

Guidance:

- Give every pressable a role and an accessible name.
- Expand the hit area with padding or `hitSlop`; visual icon size is not the touch target.
- Show a pressed state; set `accessibilityState={{ disabled }}` when disabled.
- Prevent double taps for actions that create resources (disable while pending).

## Gesture Handler

Compose gestures rather than replacing the scroll system:

```tsx
const pan = Gesture.Pan().activeOffsetX([-10, 10]);   // let vertical scroll win
const longPress = Gesture.LongPress().minDuration(400);
const composed = Gesture.Simultaneous(pan, longPress);
```

Key ideas:

- `activeOffsetX`/`activeOffsetY` let the list keep the orthogonal axis.
- `Gesture.Race`, `Gesture.Simultaneous` and `Gesture.Exclusive` express priority.
- `Gesture.Native()` coordinates with the underlying native scroll gesture.
- Worklets (`useAnimatedGestureHandler`/`Gesture` callbacks) run on the UI thread with Reanimated; keep heavy JS out.
- Always clean up and cancel gestures on unmount.

## List selection

| Component | Use when |
|---|---|
| `FlatList` | Default virtualized list for a homogeneous list. |
| `SectionList` | Grouped sections with headers. |
| `FlashList` | Large, high-churn lists on the New Architecture (v2); v1 on legacy. |
| `ScrollView` | Small, bounded content only; never for a long list. |

List rules:

- `keyExtractor` returns a stable domain ID.
- `getItemLayout` when rows are a known fixed size.
- Header/footer via `ListHeaderComponent`/`ListFooterComponent`, never a list inside a ScrollView.
- `ListEmptyComponent` and a loading state.
- Rows: stable `renderItem`, `React.memo` only after profiling.
- Pull-to-refresh with `refreshing`/`onRefresh`.
- `initialScrollIndex` requires `getItemLayout` or it can fail.

## Gesture conflict tests

- Vertical scroll still works while a horizontal swipe row is open.
- iOS edge-back still works when a pan gesture is present.
- Long-press does not fire during a scroll fling.
- A gesture inside a modal does not leak to the screen behind.
- Rapid repeated gestures do not stack or leak listeners.

## Anti-patterns

- A `PanResponder` that captures every touch and disables scrolling.
- A list inside a ScrollView.
- Index keys causing rows to remount.
- Animating layout size per frame instead of transform/opacity.
- Gesture handlers created inline on every render without cleanup.
