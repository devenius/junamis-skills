# Accessibility and platform adaptation

## When to load this reference

Load when reviewing names, roles, focus, dynamic type, contrast, screen-reader behavior, safe areas, or web/native divergence.

## Accessible control checklist

| Requirement | Implementation |
|---|---|
| Name | `accessibilityLabel` or `aria-label`; visible text often supplies it |
| Role | `accessibilityRole` or `role` (`button`, `link`, `header`, `switch`, `tab`, `checkbox`) |
| State | `accessibilityState` for disabled, selected, checked, busy, expanded |
| Hint | `accessibilityHint` only when the result is not clear from the label |
| Value | `accessibilityValue` for sliders, progress and ranges |
| Grouping | `accessible` groups children into one element; do not over-group |
| Focus containment | `accessibilityViewIsModal` / `aria-modal` for modals |
| Live updates | `accessibilityLiveRegion` / `aria-live` for dynamic status |
| Decoration | Hide purely decorative images or icons from the accessibility tree |

A `Pressable` with only an icon needs a name. A custom toggle needs a role and checked state. A screen-reader user must be able to dismiss a modal and return to the control that opened it.

## Dynamic type and contrast

- Text must reflow and remain readable at the platform's largest text setting.
- Avoid fixed-height containers around text; allow growth or truncate with an accessible full value.
- Meet at least 4.5:1 for normal text and 3:1 for large text and meaningful non-text boundaries; verify with a contrast tool.
- Do not convey state by color alone; add text, icon or shape.
- Honor bold-text, reduce-transparency and reduce-motion settings where the platform exposes them.

## Focus and navigation

- Every interactive element is reachable by keyboard on web and by assistive technology on native.
- Web focus is visible; native screen-reader focus order follows layout unless deliberately changed.
- After navigation or a major state change, move focus to the new heading or status.
- Do not place a focusable control inside an element hidden from assistive technology.

## Safe areas and platform differences

| Area | Native | Web |
|---|---|---|
| Safe area | `react-native-safe-area-context` `SafeAreaView` or `useSafeAreaInsets` | CSS `env(safe-area-inset-*)` |
| Hover | Not available on touch | Provide hover and focus-visible styles |
| Gestures | Swipe, long press, drag | Pointer and keyboard equivalents |
| Status bar | `expo-status-bar` and system UI | Browser chrome; no equivalent |
| Links | In-app navigation plus deep-link scheme | Real URLs and browser history |

In SDK 58 and later, Expo Router disables automatic safe-area measurements on web to preserve streamed content. Do not add a second `SafeAreaProvider` to force measurements; use CSS for web spacing and keep a native route using the library.

## Testing

- VoiceOver on iOS and TalkBack on Android, on a device where behavior is native.
- Keyboard-only traversal and visible focus on web.
- Largest supported text size and bold text.
- Both themes and reduced motion.
- One modal, one form and one list, because these expose most regressions.
- A screen reader is not replaceable by an automated scanner; report what was actually tested.

## Sources

- React Native, *Accessibility* (0.88, last updated 2026-10-27): props, roles, actions, VoiceOver and TalkBack testing. Accessed 2026-12-08.
- Expo, *Safe areas* (modified 2026-11-30): native library, web CSS and SDK 58 Router behavior. Accessed 2026-12-08.
- Expo, *Color themes* (modified 2026-07-20): appearance settings and testing shortcuts. Accessed 2026-12-08.
- W3C, *WCAG 2.2* (Recommendation, 12 December 2024): contrast and reflow thresholds. Accessed 2026-12-08.
