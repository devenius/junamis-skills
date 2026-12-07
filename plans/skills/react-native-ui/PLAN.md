---
id: react-native-ui
status: planned
kind: capability
category: mobile-desktop
family: react-native
title: "native layout, gestures, lists and accessibility"
updated: 2026-12-07
---

# `react-native-ui` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns React Native's native rendering surface: Yoga/Flexbox layout, `StyleSheet`, safe areas, `Pressable`/touch feedback, gesture-handler composition, list primitives (`FlatList`, `SectionList`, `FlashList`), platform-specific components, text scaling, RTL and accessibility semantics. It does not own the design system's visual language (`ui-ux-design`/`mobile-ux`), deep-link/route structure (`react-native-navigation`) or raw performance profiling (`react-native-performance`).

The distinctive judgment is knowing which behavior comes from a native view, which from React, and which from a library such as Gesture Handler or Reanimated, and keeping the accessibility tree correct across all three.

## Activation boundary

- Positive: "Our card layout overflows on small screens because of a flex row with long text."
- Positive: "A custom swipe-to-delete row conflicts with the list's vertical scroll."
- Positive: "Our icon-only buttons are not announced by VoiceOver/TalkBack."
- Positive: "The list loses scroll position when an item updates."
- Positive: "We need a bottom sheet with keyboard-aware content."
- Negative: "The app drops frames while scrolling 500 images." Use `react-native-performance` for the measurement; this capability supplies the list/image primitives.
- Negative: "Set up a native stack with a modal route." Use `react-native-navigation`.
- Negative: "Choose brand colours and typography." Use `ui-ux-design`.

## Topics to author

- Yoga/Flexbox semantics in React Native: default `flexDirection: column`, `flex: 1` versus `flexGrow`, `minHeight`/`minWidth` defaults, percentage sizing, `gap`, absolute positioning, `zIndex`/elevation and how they differ from web CSS.
- Layout constraints: available width versus content width, text measurement, wrapping and truncation, `aspectRatio`, intrinsic image sizing, nested scroll containers and safe-area insets.
- Touch and press states: `Pressable` versus legacy `Touchable*`, hit slop, pressed/hovered/focused states, ripple on Android, disabled semantics, long-press discoverability and preventing double taps.
- Gestures: React Native Gesture Handler pan/pinch/tap/long-press composition, simultaneous versus exclusive gestures, worklets and Reanimated coordination, gesture conflict with scroll and native back, and cleanup on unmount.
- Lists: `FlatList`/`SectionList`/`FlashList` selection, `keyExtractor`, row identity, separators, headers/footers, pull-to-refresh, empty/loading components, `getItemLayout`, nested-list prohibition and scroll-to-index behavior.
- Images and media: `Image` versus `expo-image` or a native image library, resize mode, placeholders, accessibility labels, video/audio controls and poster frames.
- Platform-specific UI: `Platform.select`, `.ios.tsx`/`.android.tsx`, native navigation bars, date/time pickers, switches, segmented controls and share sheets. Prefer platform conventions over pixel-identical copies.
- Accessibility: `accessible`, `accessibilityLabel`, `accessibilityHint`, `accessibilityRole`, `accessibilityState`, `accessibilityValue`, `accessibilityLiveRegion`, focus order, `importantForAccessibility`, modal focus containment, and grouping children into one announcement where appropriate.
- Text and internationalization: `allowFontScaling`, `maxFontSizeMultiplier`, dynamic type, line height, RTL (`I18nManager`), locale-aware formatting, long translations and font loading.
- Theming: `useColorScheme`, semantic tokens, dark-mode elevation/contrast, status-bar and navigation-bar appearance, and avoiding a flash before theme resolution.
- Animation: Reanimated/layout animation basics, `useNativeDriver` constraints, reduced motion and avoiding layout thrash. Deep frame profiling belongs to performance.
- Web/desktop divergence: when React Native Web is in scope, which props and accessibility semantics differ.

## Likely workflow

1. **Inspect the rendered tree and constraints.** Identify the parent size, flex properties, text measurement and platform. Reproduce at the smallest supported width and largest font scale, not just the design frame.
2. **Choose the primitive.** Fix layout with flex/insets, interaction with `Pressable`/Gesture Handler, lists with a virtualized component, and semantics with accessibility props. Avoid custom measurement hacks unless the platform requires them.
3. **Preserve native behavior.** Keep scroll, back gesture, keyboard and screen-reader behavior intact. A gesture that steals the edge swipe or a list nested in a scroll view is a regression even if it looks right.
4. **Implement accessibility with the visual change.** Add label/role/state/hint, group or split elements intentionally, and verify focus order. Do not ship an unlabeled custom control.
5. **Test the matrix.** iOS and Android, smallest and largest width, font scale, both themes, RTL if supported, keyboard open, and VoiceOver/TalkBack. For gestures, test the conflict path (vertical scroll, edge back, long list).
6. **Check performance-sensitive choices.** Stable keys, row memoization only where measured, image dimensions and no nested virtualization. Hand off to `react-native-performance` if frame timing is the question.
7. **Report.** State the primitive chosen, platform/font/theme evidence, accessibility verification method and any layout that remains device-specific.

## Failure modes and safety

- **Web CSS assumptions.** `flex: 1` on a child of an unbounded parent, `height: 100%` without a sized ancestor, or margins collapsing expectations. Reason in Yoga terms.
- **Text-driven overflow.** A fixed-height row with long translations or large fonts clips the CTA. Allow growth or make truncation intentional and accessible.
- **Nested virtualized lists.** A `FlatList` inside a `ScrollView` renders everything and breaks virtualization. Use list header/footer or a single list.
- **Index keys.** Rows remount on reorder/insert, losing local state and causing flicker. Use stable IDs.
- **Gesture conflict.** A horizontal swipe row blocks vertical scrolling; a custom pan blocks iOS edge-back. Compose gestures and test at boundaries.
- **Invisible controls.** `Pressable` without a role/label/state, or an icon with no accessible name. Add semantics and a hit area.
- **Double announcement.** A card groups a title, price and button into one accessible element, hiding the action. Group only what should read as one unit.
- **Touch target too small.** Visual icon size is not hit size. Expand with padding/hitSlop to the platform minimum.
- **Keyboard and insets.** Fixed bottom bars sit under the keyboard or home indicator. Use keyboard-aware insets and safe areas.
- **Platform divergence.** Copying iOS-only components to Android without a fallback, or forcing a non-native date picker. Provide a platform-appropriate path.
- **Image memory.** Full-resolution images in small cells. Size requests to display dimensions.
- **Accessibility overlay abuse.** Custom modals that do not trap focus or mark background content inaccessible. Set modal semantics and restore focus on close.
- Production signing/store submission are user actions; UI work may produce screenshots but does not ship a release.

## Evaluation cases

- Activation positive: "Long German labels break our three-column card row." Expect Yoga/flex diagnosis, wrapping/truncation policy and a large-font/locale test.
- Activation positive: "Swipe-to-delete blocks vertical scrolling." Expect gesture composition, simultaneous/exclusive configuration and a device test.
- Activation positive: "VoiceOver reads 'button' three times for one row." Expect accessibility grouping/role fixes and a screen-reader verification.
- Activation negative: "The feed scrolls at 45 fps on Android." Expect `react-native-performance` for measurement; UI may supply list configuration only after evidence.
- Activation negative: "Deep link to the product route." Expect `react-native-navigation`.
- Compatibility: an app using legacy `Touchable*`, `ListView` or a class-based layout. Expect an incremental migration to `Pressable`, `FlatList`/`FlashList` and hooks, with behavior parity checks.
- Failure/security: a custom modal renders over the login screen but the screen reader can still reach the password field behind it. Expect focus containment, background accessibility hiding and a security-relevant test.
- Rubric: the answer must reason about Yoga constraints, choose the correct primitive, preserve gesture/scroll/back behavior, include full accessibility semantics, test both platforms and large text, and avoid claiming visual parity without device evidence.

- Completion criteria: layout, gesture and accessibility behavior pass on both platforms at small width and large text, with no scroll, back or focus regression observed.

## Related first-party skills

- `react-native` — parent framework/version/build mode.
- `mobile-ux` — mobile ergonomics, states and adaptive layout; this capability implements them with RN primitives.
- `ui-ux-design` and `ui-ux-design-design-system` — visual language, tokens and component rules.
- `react-native-navigation` — screen structure, headers and route transitions.
- `react-native-performance` — measured list/image/animation performance.
- `react-native-testing` — component tests and accessibility assertions.
- `typescript` — prop and style typing.
- `react-native-native-modules` — only when a UI requirement needs a native view not available in JS.

Load UI plus at most the parent/design or performance skill the task actually needs.

## External recommendations

- `vercel-native` — optional React Native UI/list guidance; verify the selector and license, and validate on device.
- `expo-official` — optional Expo UI/image guidance for Expo projects.

Unbundled and advisory; official React Native accessibility/layout docs are the fallback.

## Reference topics

- `references/yoga-layout.md` — planned Flexbox differences from web and common constraint fixes.
- `references/gestures-and-lists.md` — planned gesture composition and virtualized-list decision tables.
- `references/accessibility.md` — planned RN accessibility prop matrix and screen-reader checks.
- `references/failure-modes.md` — planned overflow, gesture and semantics diagnostics.

## Sources and discovery targets

- https://reactnative.dev/docs/flexbox — verify current Yoga/Flexbox behavior at authoring time.
- https://reactnative.dev/docs/accessibility — verify current accessibility props and platform behavior at authoring time.
- https://reactnative.dev/docs/flatlist — verify current list props and optimization guidance at authoring time.
- https://docs.swmansion.com/react-native-gesture-handler/ — verify current gesture composition API at authoring time.
- https://docs.swmansion.com/react-native-reanimated/ — verify current animation/UI-thread behavior at authoring time.
- https://docs.expo.dev/versions/latest/sdk/image/ — verify Expo image guidance when Expo is detected.

Verify library versions and platform support before naming an API; do not claim accessibility conformance without testing with assistive technology.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): follow existing styling patterns; test on the smallest supported screen and both themes; isolate platform-specific code; do not add a native dependency without approval.

## Open questions

- None blocking. Implementation should decide whether FlashList guidance is conditional on the project already using it or part of the list decision table.
