---
name: react-native-ui
description: "Use for React Native's native rendering surface: Yoga/Flexbox layout and its differences from web CSS, StyleSheet and adaptive sizing, safe areas, Pressable and touch feedback, Gesture Handler composition, FlatList/SectionList/FlashList selection, images and media, platform-specific components, text scaling and RTL, theming, and the full accessibility prop set (role, label, state, value, live region, modal focus). It decides what behavior comes from a native view, from React, or from a library such as Gesture Handler or Reanimated; it does not own design language, route structure or frame profiling."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: react-native
  category: mobile-desktop
  kind: capability
---

# React Native UI

## Purpose and activation

Build and debug the native rendering surface of a React Native app: layout, touch, gestures, lists, images, platform adaptation, internationalization, theming and accessibility. The distinctive judgment is knowing which behavior comes from a native view, which from React, and which from a library such as Gesture Handler or Reanimated, and keeping the accessibility tree correct across all three.

Activate when:

- a card row overflows on a small screen because of a flex row with long text;
- a custom swipe-to-delete row fights the list's vertical scroll;
- icon-only buttons are not announced by VoiceOver or TalkBack;
- a list loses scroll position when an item updates;
- you need a bottom sheet with keyboard-aware content;
- the same screen looks wrong on Android versus iOS, in dark mode, in RTL or at large font scale.

## When not to use

- The feed drops frames: use `react-native-performance` for measurement; this skill supplies the list/image primitives.
- You need a native stack, tabs or a modal route: use `react-native-navigation`.
- You are choosing brand colours, typography or the visual language: use `ui-ux-design` (planned) or `mobile-ux`.
- The fix requires a custom native view not available in JS: use `react-native-native-modules`.
- You are writing the tests that assert these semantics: use `react-native-testing`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | `react-native`, `react`, `react-native-gesture-handler`, `react-native-reanimated`, `react-native-safe-area-context`, `@shopify/flash-list`, `expo`, `react-native-web` |
| Architecture | New Architecture or legacy; it changes supported style props (for example `position: static`) |
| Platform | iOS and Android targets; tablet/desktop if supported; RN Web presence |
| Styling | `StyleSheet.create`, inline styles, a design system, token files, Tailwind/NativeWind, styled-components |
| Layout system | Existing primitives, spacing scale, breakpoints, safe-area usage |
| Gestures | Gesture Handler version and root view, Reanimated version, existing composed gestures |
| Lists | FlatList/SectionList/FlashList, existing row components, `getItemLayout` |
| Accessibility | Existing labels/roles, testIDs, screen-reader testing practice, dynamic type support |
| i18n | RTL support, `I18nManager`, translation framework, font loading |
| Device matrix | Smallest supported width, largest font scale, themes, OS versions |
| Acceptance | The observable behavior and the device/configuration where it must hold |

## Workflow

1. **Inspect the rendered tree and constraints.** Identify the parent size, flex properties, text measurement and platform. Reproduce at the smallest supported width and the largest font scale, not just the design frame.
2. **Choose the primitive.** Fix layout with flex/insets, interaction with `Pressable`/Gesture Handler, lists with a virtualized component, and semantics with accessibility props. Avoid custom measurement hacks unless the platform requires them.
3. **Preserve native behavior.** Keep scroll, back gesture, keyboard and screen-reader behavior intact. A gesture that steals the edge swipe, or a list nested in a scroll view, is a regression even if it looks right.
4. **Implement accessibility with the visual change.** Add label/role/state/hint, group or split elements intentionally, and verify focus order. Do not ship an unlabeled custom control.
5. **Test the matrix.** iOS and Android, smallest and largest width, font scale, both themes, RTL if supported, keyboard open, and VoiceOver/TalkBack. For gestures, test the conflict path (vertical scroll, edge back, long list).
6. **Check performance-sensitive choices.** Stable keys, row memoization only where measured, image dimensions and no nested virtualization. Hand off to `react-native-performance` if frame timing is the question.
7. **Report.** State the primitive chosen, platform/font/theme evidence, accessibility verification method, and any layout that remains device-specific.

Layout depth is in `references/yoga-layout.md`; gestures and lists in `references/gestures-and-lists.md`; semantics in `references/accessibility.md`; diagnostics in `references/failure-modes.md`.

## Correctness, security and operations

**Yoga differs from web CSS.** `flexDirection` defaults to `column`, `flexShrink` defaults to `0` (web: `1`), `alignContent` defaults to `flex-start`, and `flex` takes a single number. There is no `display: grid`, no `float`, and no margin collapsing. Reason in Yoga terms instead of pasting web layout.

**Layout constraints.** `height: '100%'` needs a sized ancestor. A fixed-height row with long translations or large fonts clips the CTA. Use `minHeight`, intentional truncation (`numberOfLines`, `ellipsizeMode`) and `aspectRatio` for media.

**Native versus JS versus library.** Native views handle scrolling, text input, and platform controls; React handles composition and state; Gesture Handler and Reanimated handle gestures and UI-thread animation. Attribute a bug to the right layer before fixing it.

**Accessibility is correctness, not polish.** Every interactive element needs a role and an accessible name; state (`disabled`, `checked`, `expanded`, `busy`, `selected`) must be exposed; modals must trap focus and hide background content. Test with a real screen reader.

**Internationalization.** Support dynamic type with `allowFontScaling` and a sensible `maxFontSizeMultiplier`, use logical properties where possible, and test RTL with `I18nManager` when the app supports it. Verify long translations.

**Platform adaptation.** Prefer `Platform.select` and `.ios.tsx`/`.android.tsx` when behavior genuinely differs; otherwise share one component. Do not force an iOS-only pattern on Android.

**Security.** Do not render secrets or tokens in UI or logs; hide sensitive fields behind explicit reveal; ensure modals over auth screens cannot be read through by assistive tech; be careful with screenshots of sensitive screens.

**Operations.** UI work produces screenshots and evidence but does not sign or ship a release.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Web CSS assumptions | `flex: 1` under an unbounded parent, `height: 100%` without a sized ancestor. Reason in Yoga terms and constrain the parent. |
| Text-driven overflow | Fixed-height row clips long translations or large fonts. Allow growth or make truncation intentional and accessible. |
| Nested virtualized lists | A FlatList inside a ScrollView renders everything. Use list header/footer or one list. |
| Index keys | Rows remount on reorder/insert, losing state. Use stable IDs. |
| Gesture conflict | A horizontal swipe row blocks vertical scroll; a custom pan blocks iOS edge-back. Compose gestures and test at boundaries. |
| Invisible controls | `Pressable` without role/label/state, or an icon with no name. Add semantics and a hit area. |
| Double announcement | A card groups title, price and button into one element, hiding the action. Group only what should read as one unit. |
| Touch target too small | Visual icon size is not hit size. Expand with padding/`hitSlop` to the platform minimum. |
| Keyboard and insets | Fixed bottom bars sit under the keyboard or home indicator. Use keyboard-aware insets and safe areas. |
| Platform divergence | Copying iOS-only components to Android without a fallback. Provide a platform-appropriate path. |
| Image memory | Full-resolution images in small cells. Request display dimensions. |
| Accessibility overlay abuse | A custom modal does not trap focus or hide the background. Set modal semantics and restore focus on close. |

When a platform or screen reader is unavailable, say so and report which configurations were checked.

## Verification and completion criteria

Record commands and evidence, adjusted to the project:

```bash
npx tsc --noEmit
npx eslint .
npx jest --ci            # accessibility/component assertions, if present
# run on iOS and Android, smallest width and largest font scale, both themes
```

Check manually: VoiceOver (iOS) and TalkBack (Android), dynamic type at maximum, dark and light, RTL if supported, keyboard open, and the gesture conflict paths.

Complete when:

- the layout holds at the smallest supported width and largest font scale;
- the chosen primitive is justified and native scroll/back/keyboard still work;
- every interactive element has role, name and state; modals trap focus and hide the background;
- both platforms are checked (or the missing one is reported);
- performance-sensitive choices (keys, image sizes, no nested lists) are made;
- untested devices, themes and locales are listed;
- no visual-parity or accessibility-conformance claim is made without device evidence.

## Related first-party skills

Load on demand; none is mandatory. If a named skill is absent, apply this skill's method and record the gap.

- `react-native` — parent framework, version and build mode.
- `react-native-navigation` — screen structure, headers and route transitions.
- `react-native-performance` — measured list, image and animation performance.
- `react-native-testing` — component tests and accessibility assertions.
- `react-native-native-modules` — only when a UI requirement needs a native view unavailable in JS.
- `mobile` and `mobile-ux` — mobile ergonomics, states and adaptive layout.
- `ui-ux-design` (planned) and `ui-ux-design-design-system` (planned) — visual language, tokens and component rules.
- `typescript` — prop and style typing.
- `frontend-accessibility` when a web/RN Web accessibility concern is shared.

## External recommendations

None. The catalog lists no verified external recommendation for this skill, so nothing is proposed, installed or bundled. First-party fallback: this skill and the official React Native, Yoga, Gesture Handler and Reanimated documentation cited below.

## Sources

Versions checked 2026-12-08; the project's installed versions remain authoritative.

- React Native 0.88.1 (2026-10-27) with React 19.3.0. `https://reactnative.dev/releases/overview`.
- React Native, *Layout with Flexbox* (0.88, updated 2026-10-27): defaults and Yoga differences. `https://reactnative.dev/docs/flexbox`.
- React Native, *Accessibility* (0.88, updated 2026-10-27): prop set, actions, TalkBack/VoiceOver testing. `https://reactnative.dev/docs/accessibility`.
- React Native, *Optimizing FlatList Configuration* (0.88): list props and defaults. `https://reactnative.dev/docs/optimizing-flatlist-configuration`.
- React Native Gesture Handler documentation. `https://docs.swmansion.com/react-native-gesture-handler/`.
- React Native Reanimated documentation. `https://docs.swmansion.com/react-native-reanimated/`.
- FlashList 2.3.3 (2026-10-01), New Architecture only for v2. `https://github.com/Shopify/flash-list`.
- Yoga layout documentation. `https://www.yogalayout.dev/docs/styling/flex-direction`.

See `references/sources.md` for the full dated table.

## Reference map

| File | Load when |
|---|---|
| [Yoga layout](references/yoga-layout.md) | Debugging overflow, flex, percentage sizing, safe areas or text measurement |
| [Gestures and lists](references/gestures-and-lists.md) | Composing gestures, resolving scroll conflicts, or choosing a list |
| [Accessibility](references/accessibility.md) | Choosing props, grouping elements, testing screen readers, trapping modal focus |
| [Failure modes](references/failure-modes.md) | Diagnosing layout, gesture or semantics regressions |
| [Sources](references/sources.md) | Checking the exact version, URL and retrieval date behind a claim |
