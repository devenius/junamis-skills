---
name: mobile-ux
description: "Use when a mobile screen must stay usable across real devices: safe-area and edge-to-edge insets, touch targets and gestures, keyboard avoidance and focus flow, dynamic type and text scaling, VoiceOver/TalkBack semantics, light/dark theming, reduced motion, empty/loading/error/offline states, adaptive layouts for tablets and foldables, and localization/RTL. Applies the design system on device; it does not own brand language, routing or the data cache."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: mobile
  category: mobile-desktop
  kind: capability
---

# Mobile UX

## Purpose and activation

Own the ergonomics of a mobile screen: insets, touch, keyboard, text scaling, focus and screen-reader order, loading/empty/error states, themes, motion preferences, orientation and adaptive layouts. The outcome is a screen that remains usable on a small phone, a large phone, a tablet, with large text, with the keyboard open, in both themes and with a screen reader.

Activate when:

- the Save button hides behind the keyboard on small Android phones;
- content runs under the notch or the home indicator;
- at 200% font size the price and the CTA overlap;
- a list needs a loading skeleton and an empty state;
- a custom icon button fails an accessibility audit;
- the same screen should become master-detail on a tablet;
- a dark-mode launch flashes white, or motion ignores the reduced-motion setting.

## When not to use

- The list drops frames while scrolling: use `mobile-performance`.
- A modal route or back behavior is wrong: use `mobile-architecture`.
- Choosing brand colors, typography or the design system: use `ui-ux-design` (planned); this capability applies it safely on device.
- Pending/syncing/failed semantics behind the UI are wrong: use `mobile-data` for the contract, this skill for its presentation.
- A purely web responsive page: use `frontend-layout` and `frontend-accessibility`.
- The screen is correct visually but the app crashes on rotation: that is an architecture/lifecycle bug first.

## Project discovery

Record the constraint before changing pixels.

| Area | Evidence to collect |
|---|---|
| Device matrix | Smallest supported width, largest, tablet/foldable claim, orientation support. |
| OS and framework | iOS/Android versions, React Native/Expo/Flutter/native UI toolkit and versions. |
| Insets and windowing | Edge-to-edge status, safe-area provider, status/navigation bar handling, display cutout. |
| Text scaling | Dynamic Type / font scale support, max tested scale, fixed-height containers. |
| Accessibility | Target standard, known exceptions, screen readers in scope (VoiceOver, TalkBack), existing audit. |
| Theming | Light/dark/system, theme initialization at launch, contrast tokens, image variants. |
| Motion | Reduced-motion handling, autoplay, large transitions. |
| Localization | Supported locales, RTL, long-string expansion, pluralization, locale date/number formats. |
| States | Loading, empty, zero-result, error, offline, unauthorized, success, disabled. |
| Acceptance | The exact screen, device class, font scale, theme and input mode that must pass. |

## Workflow

1. **Reproduce on the constrained device.** Record device class, OS version, font scale, theme, orientation and whether a keyboard or screen reader is active. One screenshot from one device is not enough.
2. **Identify the failing primitive.** Is it an inset, a fixed height, a scroll container, a touch target, a focus order or a missing state? Fix the primitive, not a screen-specific offset.
3. **Apply the platform contract.** Respect safe areas at the screen boundary; let content scroll under the keyboard with correct padding; use the platform's text-scaling APIs; keep the primary action reachable.
4. **Design all states.** Loading, empty, error, offline, unauthorized and success. Define what remains interactive in each.
5. **Check accessibility and theming.** Labels, roles, focus, announcements, contrast, both themes and reduced motion. Test with a screen reader, not only visual inspection.
6. **Verify the matrix.** Smallest supported width, largest font scale, keyboard open, both themes, portrait/landscape if supported, and one tablet/foldable if the app claims support.
7. **Report.** List the tested matrix, the remaining unsupported combinations, and any design-system change that needs owner approval.

### Platform conventions

| Concern | iOS | Android |
|---|---|---|
| Back | Interactive pop, swipe from leading edge | Hardware/gesture back, predictive back where supported |
| Modal | Page sheet with swipe-down dismiss | Full-screen or bottom sheet per Material |
| Primary tap target | At least 44×44 pt recommended by HIG | At least 48×48 dp recommended by Material |
| Text scaling | Dynamic Type | Font scale in system settings |
| Screen reader | VoiceOver | TalkBack |
| Debounce/selection | Tab reselect scrolls or pops per convention | Tab reselect behavior defined by the app |

Treat platform guidance as a default; a product may deliberately unify, but then it must state the reason and test both.

### State design

- Distinguish **empty** (no data yet) from **zero-result** (filter found nothing) from **error** (request failed) from **offline** (no connectivity).
- Prefer progressive content over a full-screen spinner; use a skeleton only when its shape matches the eventual content.
- Bound loading states and always offer recovery for errors; a skeleton that never resolves is a lie.
- Represent optimistic changes distinctly from confirmed ones, and never lose user input on failure.
- Avoid layout shift when data arrives; reserve space or transition deliberately.

### Accessibility essentials

- Every interactive control has a name, a role, a state (selected, disabled, busy, checked) and a hint only when the result is not obvious.
- Group related elements; do not make VoiceOver/TalkBack traverse decorative children one by one.
- Modal content traps assistive focus; background content is hidden from the screen reader.
- Async results are announced through a live region or polite announcement, not silently.
- Do not convey state by color alone; meet contrast for text and non-text indicators.
- Ensure a logical focus order that matches the visual order, including after a modal opens.

## Correctness, security and operations

**Correctness.** Prefer the platform's own safe-area and text-scaling mechanisms over magic numbers. Test rotation and process recreation; a fixed-height screen that assumes portrait breaks when the window resizes. Keep scroll position and selection when the user expects it, and reset when the context changes.

**Security and privacy.** Mark sensitive fields secure, disable screenshots of sensitive screens where the platform allows, and never log input values. Analytics must not capture passwords, tokens or personal data. Clipboard use on sensitive fields should be deliberate.

**Performance.** Perceived loading matters, but real jank belongs to `mobile-performance`. Avoid animating layout properties on every frame, oversized images in small cells, and unbounded lists.

**Operations.** Theme must be initialized before first paint to avoid a flash. Respect system settings (dark mode, reduced motion, text scale, bold text) rather than overriding them. Version-dependent advice: platform design guidance and text-scaling behavior change between OS releases; verify against the installed OS and current HIG/Material pages.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Hard-coded insets | Magic top/bottom padding breaks on another notch or hidden status bar | Use safe-area providers/insets |
| Keyboard coverage | Fixed footer or centered form hides the submit button | Keyboard-aware scrolling; verify on both platforms |
| Tiny/crowded targets | Icon-only actions below minimum, destructive next to primary | Increase the hit area, not just the icon |
| Text overflow | Fixed heights and `numberOfLines` hide localization or scaling | Allow growth or provide an intentional truncation with full-text access |
| Inaccessible custom control | A pressable view without role/label/state | Use accessible primitives or add full semantics |
| Skeleton as a lie | Skeleton never resolves; spinner without retry | Bound loading; always offer recovery |
| Theme flash / contrast | White flash at launch in dark mode; low-contrast disabled text | Initialize theme before paint; fix tokens |
| Motion harm | Parallax/autoplay ignores reduced motion | Provide a non-animated path |
| Privacy leak | Screenshot, clipboard or analytics captures sensitive input | Redact, disable capture, avoid logging values |

Recovery: when the failing device or font scale cannot be reproduced, state exactly what was tested and mark the rest unverified. Do not "fix" a layout by shrinking text below the platform minimum.

## Verification and completion criteria

Complete when:

- the screen is usable at the smallest supported width, at the largest supported font scale, with the keyboard open, in both themes and with a screen reader;
- every interactive control has a name, role and state and meets the platform's minimum target;
- loading, empty, zero-result, error, offline and success states are implemented and observed;
- insets come from the platform provider, not hard-coded numbers;
- remaining device, locale or orientation gaps are listed explicitly;
- the project's checks ran and their results are reported.

Evidence: screenshots or recordings per matrix cell, the accessibility tree/inspector output, the exact device/OS/font-scale/theme, and a keyboard-open capture. Never claim a screen-reader or device check that was not performed.

## Related first-party skills

Load only the pieces the screen needs.

- `mobile` — parent family and platform constraints.
- `ui-ux-design` (planned) and `ui-ux-design-design-system` (planned) — visual language, tokens and component inventory applied here on device.
- `mobile-architecture` — when the UX issue is really route or modal structure.
- `mobile-performance` — when perceived jank or startup latency, not layout, is the complaint.
- `mobile-data` — offline/pending/error states the UI must represent truthfully.
- `react-native-ui` / `expo-frontend` / `flutter-ui` / `ios-ui` / `android-ui` — framework-specific layout, gesture and list primitives when detected.
- `frontend-accessibility` / `frontend-layout` — web-adjacent or cross-platform accessibility and layout fundamentals.
- `testing` / `mobile-testing` / `testing-visual` — device-matrix and accessibility test execution.

## External recommendations

- `expo-official` (selectors `expo-native-ui`, `expo-design-system`) — optional Expo UI and design-system guidance for Expo projects. Verify the selector, license and current SDK applicability; disabled by default.
- `vercel-native` (selector `react-native-skills`) — optional React Native UI/list guidance; not a substitute for device accessibility testing.

Neither is bundled. First-party fallback: the official iOS HIG and Android Material guidance cited below plus this skill.

## Sources

- Apple Developer, *iOS* (developer.apple.com/ios/): current release described as iOS 27; the Human Interface Guidelines linked from it are authoritative for layout, touch targets, accessibility, motion and theming. Accessed 2026-12-08.
- Android Developers, *Edge-to-edge* (developer.android.com/develop/ui/views/layout/edge-to-edge): insets, edge-to-edge enforcement at target SDK 35+ on Android 15+, cutout and gesture handling. Accessed 2026-12-08.
- React Native, *Accessibility* (reactnative.dev/docs/accessibility, 0.88, last updated 2026-10-27): accessibility props, roles, states and VoiceOver/TalkBack testing. Accessed 2026-12-08.
- Expo, *Safe areas* (docs.expo.dev/develop/user-interface/safe-areas/, modified 2026-11-30): `react-native-safe-area-context`, `SafeAreaView`, `useSafeAreaInsets` and SDK 58 web behavior. Accessed 2026-12-08.
- Flutter, *Release notes* (docs.flutter.dev/release/release-notes): site reflects Flutter 3.50 stable; Flutter's accessibility and adaptive-layout docs govern the installed SDK. Accessed 2026-12-08.

Exact URLs, versions and caveats are in `references/sources.md`.

## Reference map

| File | Load when |
|---|---|
| [Device matrix](references/device-matrix.md) | Choosing screens, font scales, themes, orientations and input modes to test |
| [Accessibility](references/accessibility.md) | Adding labels, roles, focus, announcements and contrast checks, or preparing an audit |
| [Keyboard and insets](references/keyboard-and-insets.md) | Fixing safe-area, keyboard-avoidance and focus-chaining defects per framework |
| [Failure modes](references/failure-modes.md) | Diagnosing a visual or ergonomic defect and recovering without regressions |
| [Sources](references/sources.md) | Checking the exact page, version and retrieval date behind a UX claim |
