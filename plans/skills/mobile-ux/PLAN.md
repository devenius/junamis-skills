---
id: mobile-ux
status: planned
kind: capability
category: mobile-desktop
family: mobile
title: "safe areas, touch, keyboard, skeletons and adaptive layouts"
updated: 2026-12-07
---

# `mobile-ux` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the ergonomics of a mobile screen: safe-area insets, touch target size and spacing, keyboard and input behavior, font scaling and dynamic type, focus and screen-reader order, loading/empty/error states, dark mode, motion preferences, orientation and adaptive layouts for tablets and foldables. It does not own the design system's brand language (`ui-ux-design`), the router (`mobile-architecture`) or the data cache (`mobile-data`).

The outcome is a screen that remains usable on a small phone, a large phone, a tablet, with large text, with the keyboard open, in both themes and with a screen reader.

## Activation boundary

- Positive: "The Save button is hidden behind the keyboard on small Android phones."
- Positive: "Our content runs under the notch and the home indicator on iPhone."
- Positive: "At 200% font size the price and the CTA overlap."
- Positive: "We need a loading skeleton and an empty state for the orders list."
- Positive: "The same screen should become master-detail on a tablet."
- Negative: "The list drops frames while scrolling." That is `mobile-performance`.
- Negative: "Add a modal route with the correct back behavior." That is `mobile-architecture`.
- Negative: "Choose our brand colours and type scale." That is `ui-ux-design`; this capability applies them safely on device.

## Topics to author

- Safe areas and edge-to-edge layouts: notch, Dynamic Island, home indicator, Android gesture/navigation bars, status-bar style, keyboard-adjacent insets and scroll content padding. Distinguish layout insets from visual decoration.
- Touch ergonomics: minimum hit area, spacing between destructive and primary actions, press feedback, long-press discoverability, thumb reach and one-handed use.
- Keyboard behavior: avoid vs dismiss modes, input accessory views, return-key flow, focus chaining, autofill/text-content types, secure entry, keyboard type per field, and scroll-to-focused-input.
- Text and scaling: dynamic type / font scale, line-height with large text, truncation policy, avoid fixed-height text containers, allow multiline for localized strings, RTL and long-word behavior.
- Accessibility: accessible labels, hints, roles/traits, selected/disabled/busy state, focus order, modal focus trapping, screen-reader announcements for async results, contrast and non-color cues.
- State design: skeleton versus spinner versus progressive content, empty versus zero-result versus error, offline banner, retry affordance, optimistic versus confirmed UI, and avoiding layout shift.
- Theming: light/dark/system, elevation and contrast in dark mode, image and illustration variants, status-bar and navigation-bar contrast, theme flash on launch.
- Motion: reduced-motion preference, non-essential animation, transition consistency, and avoiding motion that blocks input.
- Adaptive layout: breakpoints based on available width, tablet split view, foldable posture, orientation changes, desktop-class windows and whether to preserve or reset scroll/selection.
- Localization and device diversity: translated string expansion, pluralization, locale-aware dates/numbers, smallest supported width and largest font scale.

## Likely workflow

1. **Reproduce on the constrained device.** Record device class, OS version, font scale, theme, orientation and whether a keyboard or screen reader is active. A screenshot from one device is not enough.
2. **Identify the failing primitive.** Is it an inset, a fixed height, a scroll container, a touch target, a focus order or a missing state? Fix the primitive rather than adding screen-specific offsets.
3. **Apply the platform contract.** Respect safe areas at the screen boundary; let content scroll under the keyboard with correct padding; use the platform's text-scaling APIs; keep the primary action reachable.
4. **Design all states.** Loading, empty, error, offline, unauthorized and success. Define what remains interactive in each.
5. **Check accessibility and theming.** Labels, roles, focus, announcements, contrast, both themes and reduced motion. Test with a screen reader, not only a visual inspection.
6. **Verify the matrix.** Smallest supported width, largest font scale, keyboard open, both themes, portrait/landscape if supported, and one tablet/foldable if the app claims support.
7. **Report.** List the tested matrix, the remaining unsupported combinations, and any design-system change that needs owner approval.

## Failure modes and safety

- **Hard-coded insets.** Magic top/bottom padding breaks on another notch or when the status bar hides. Use safe-area providers/insets.
- **Keyboard coverage.** A fixed footer or centered form hides the submit button; the user cannot complete the task. Use keyboard-aware scrolling and verify on both platforms.
- **Tiny or crowded targets.** Icon-only actions below the platform minimum, or destructive actions adjacent to primary ones, cause mis-taps. Increase the hit area, not just the icon.
- **Text overflow.** Fixed heights and `numberOfLines` used to hide localization or font scaling. Allow growth or provide an intentional truncation with access to full text.
- **Inaccessible custom controls.** A pressable `View` without a role, label or state is invisible to assistive technology. Use accessible primitives or add the full semantics.
- **Skeleton as a lie.** A skeleton that never resolves, or an infinite spinner with no retry, hides failure. Bound loading states and always offer recovery.
- **Theme flash and contrast.** A white flash at launch in dark mode, or low-contrast disabled text, is a visible defect. Initialize the theme before first paint.
- **Motion and vestibular safety.** Parallax, autoplay and large transitions ignore reduced-motion settings. Provide a non-animated path.
- **Privacy.** Screenshots of sensitive screens, clipboard use and analytics that capture input values can leak data. Redact and avoid capturing secure fields.
- Production signing and store submission are user actions; this capability only supplies screenshots/evidence and UX acceptance criteria.

## Evaluation cases

- Activation positive: "On a 5.4-inch iPhone the login CTA is under the keyboard." Expect keyboard-aware layout, safe-area correctness and a small-device test.
- Activation positive: "Our custom icon buttons fail accessibility audit." Expect roles, labels, states, hit-area sizing and a screen-reader verification step.
- Activation positive: "The tablet layout is a stretched phone view." Expect a width-based adaptive structure, not just larger spacing.
- Activation negative: "Scrolling the feed stutters on mid-range Android." Expect `mobile-performance`; UX only covers perceived loading and feedback.
- Activation negative: "Set the primary brand colour to #0F62FE." Expect `ui-ux-design` or the design-system skill.
- Compatibility: a screen built with fixed dimensions for one device. Expect an audit for insets, font scale, orientation and localization before a rewrite.
- Failure/security: a screen reader reads the masked password and the analytics event includes the typed value. Expect a security escalation to `mobile-security`, redaction and a verification test.
- Rubric: the response must name the failing constraint (inset, height, focus, target size, state), cover both platforms and themes, include large text and keyboard evidence, and state which device combinations remain unverified.

- Completion criteria: the screen is usable at the smallest supported width, large text, keyboard open, both themes and with a screen reader; remaining device gaps are listed.

## Related first-party skills

- `mobile` — parent family and platform constraints.
- `ui-ux-design` and `ui-ux-design-design-system` — visual language, tokens and component inventory; this capability applies them on device.
- `mobile-architecture` — route/modal structure when the UX issue is really navigation.
- `mobile-performance` — when perceived jank or startup latency, not layout, is the complaint.
- `mobile-data` — offline/pending/error states that the UI must represent truthfully.
- `react-native-ui` or `expo-frontend` — framework-specific layout, gesture and list primitives when React Native/Expo is detected.
- `testing` and `mobile-testing` — device matrix and accessibility test execution.

Load only the pieces the screen needs; a spacing fix does not require data or release skills.

## External recommendations

- `expo-official` — optional Expo native UI and design-system guidance for Expo projects; verify the selector and current SDK applicability.
- `vercel-native` — optional React Native UI/list guidance; not a substitute for device accessibility testing.

Neither is bundled; official platform design guidance is the fallback.

## Reference topics

- `references/device-matrix.md` — planned screens, font scales, themes, orientations and input modes to test.
- `references/accessibility-checklist.md` — planned labels, roles, focus, announcements and contrast checks.
- `references/keyboard-and-insets.md` — planned safe-area and keyboard patterns per framework.
- `references/failure-modes.md` — planned visual/ergonomic failure catalogue.

## Sources and discovery targets

- https://developer.apple.com/design/human-interface-guidelines/layout — verify current iOS layout, safe-area and touch-target guidance at authoring time.
- https://developer.apple.com/design/human-interface-guidelines/accessibility — verify current iOS accessibility guidance at authoring time.
- https://developer.android.com/guide/topics/ui/look-and-feel — verify current Android layout, window-inset and touch-target guidance at authoring time.
- https://reactnative.dev/docs/accessibility — verify current React Native accessibility props at authoring time.
- https://docs.expo.dev/develop/user-interface/safe-areas/ — verify current Expo safe-area guidance when Expo is detected.

Do not claim a source was reviewed until opened and dated; platform guidance changes between OS releases.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): test on the smallest supported screen and both themes; check error and offline states; isolate platform-specific code.

## Open questions

- None blocking. Implementation should decide the minimum device matrix rather than promising exhaustive coverage.
