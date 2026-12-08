# Keyboard and insets

Insets and the keyboard are the most common source of "it looks fine on my phone" defects.

## Insets

Use the platform's inset source rather than a constant:

- **iOS/React Native/Expo:** `react-native-safe-area-context` (`SafeAreaView`, `useSafeAreaInsets`); on web, CSS `env(safe-area-inset-*)`.
- **Android:** `WindowInsetsCompat` types (`systemBars`, `displayCutout`, `systemGestures`, `ime`); edge-to-edge is enforced at target SDK 35+ on Android 15+.
- **Flutter:** `SafeArea`, `MediaQuery` padding/viewInsets, `ViewPadding`.
- **SwiftUI:** safe-area modifiers and `GeometryReader`; **UIKit:** `safeAreaInsets` and layout guides.

Rules:

- Apply insets at the screen boundary, not on every child.
- Distinguish layout insets (must not be covered) from visual decoration (may draw behind).
- When the status bar hides, insets change; do not cache them once.
- Landscape moves the cutout to a side edge.
- For scroll views, pad content and keep `clipToPadding`-style behavior so items scroll under the bars but the last item is reachable.

## Keyboard

| Platform | Behavior |
|---|---|
| iOS | Keyboard does not resize the window by default; you adjust or scroll. |
| Android | Adjust-resize/pan depends on window soft-input mode; edge-to-edge changes it. |
| Flutter | `resizeToAvoidBottomInset` and `MediaQuery.viewInsets.bottom`. |
| React Native | `KeyboardAvoidingView` behavior differs per platform; test both. |

Rules:

- Scroll the focused input into view; keep the primary action reachable.
- Do not center a form vertically in the remaining space when the keyboard opens.
- Decide per screen: dismiss on outside tap (iOS convention) or persist (Android convention).
- Set the keyboard type, return key and autofill/text-content type per field.
- Secure fields: correct content type, no logging, no predictive text where inappropriate.
- Chain focus with return; the last field submits or dismisses deliberately.
- Handle hardware keyboards on tablets.

## Common layout primitives

- **Sticky footer CTA:** place above the keyboard inset, not at a fixed `bottom: 0`.
- **Bottom sheet:** respect the gesture/navigation inset and the keyboard.
- **Chat input:** grows with content but stays above the keyboard.
- **Toast/snackbar:** above the navigation bar and keyboard.

## Verification

- Smallest supported phone, keyboard open, on both platforms.
- Largest font scale with keyboard open.
- Landscape.
- Tablet split view.
- Screen reader with the keyboard open.

Record the exact device and OS. Emulator keyboard behavior can differ from a real device; note which was used.
