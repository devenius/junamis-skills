---
id: expo-frontend
status: planned
kind: capability
category: mobile-desktop
family: expo
title: "Build Expo applications and release workflows: native UI, NativeWind, themes, skeletons and adaptive screens"
updated: 2026-12-07
---

# `expo-frontend` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the Expo-specific UI layer: Expo UI/native components, NativeWind/Tailwind configuration, theme and design-token wiring, dark mode, fonts, images, splash, skeletons, safe areas and adaptive screens that must work on phones, tablets and web where Expo supports it. It applies `mobile-ux` and `ui-ux-design` through Expo's toolchain rather than restating them.

It does not own routing structure (`expo-architecture`), data fetching (`expo-networking`) or EAS release (`expo-deployment`).

## Activation boundary

- Positive: "NativeWind classes are missing in the production build."
- Positive: "Dark mode flashes white before the theme loads."
- Positive: "Build a skeleton and empty state for the orders screen."
- Positive: "The same Expo screen should adapt to a tablet and web."
- Positive: "We want to use Expo UI components instead of custom native views."
- Negative: "The route group is not protected." That is `expo-architecture` plus auth.
- Negative: "The list drops frames." Use `mobile-performance`/`react-native-performance`.
- Negative: "Choose brand colours and typography." That is `ui-ux-design`; this capability wires them into NativeWind/theme.

## Topics to author

- Expo UI and native components: when to use platform-native controls versus JS-drawn components, which components require a development build, and platform parity expectations.
- NativeWind setup: `tailwind.config`, content globs, Babel/Metro integration, `global.css`, `nativewind` types, dark-mode strategy and the difference between web and native class support.
- Design tokens: semantic colors, spacing, radii, typography and elevation mapped to NativeWind/theme; avoiding hard-coded hexes in screens and ensuring tokens work in light/dark.
- Theme resolution: `useColorScheme`, user override, system theme changes, persisted preference, initial theme before first paint, status/navigation bar appearance and splash coordination.
- Safe areas: `react-native-safe-area-context`, screen edges, headers/tab bars, keyboard-adjacent insets and edge-to-edge Android behavior.
- Fonts and images: `expo-font`/config plugin loading, splash hold until ready, `expo-image` caching/placeholders/content fit, asset dimensions and memory.
- Motion and feedback: Reanimated/gesture-driven transitions, haptics, press states, reduced-motion handling and avoiding JS-driven per-frame work.
- States: skeletons that match final layout, empty/zero-result/error/offline/unauthorized states, retry affordances and optimistic UI truthfulness. Data semantics belong to `expo-networking`/`mobile-data`.
- Adaptive layouts: width-based breakpoints, tablet split view, orientation, foldables, web layout differences and preserving selection/scroll on resize.
- Accessibility: labels/roles/states, focus order, dynamic type, contrast, screen-reader announcements and modal focus containment on native and web.
- Cross-platform divergence: `.native.tsx`/`.web.tsx`, `Platform.select`, unsupported CSS/classes, hover/focus on web and native-only gestures.
- Verification: both themes, smallest/largest screens, large font, keyboard, screen reader and a production build (NativeWind content scanning can differ from dev).

## Likely workflow

1. **Read the design system and current styling.** Identify NativeWind version/config, token source, theme provider, font/image setup and whether Expo UI is already used. Do not introduce a second styling system.
2. **Reproduce on the constrained case.** Dark mode launch, smallest screen, large font, missing class in production, tablet width or keyboard open. Capture the actual device/build.
3. **Fix at the token/primitive level.** Add a semantic token or a shared component rather than a screen-specific class. Keep NativeWind content globs correct so classes survive production builds.
4. **Implement all states.** Loading/skeleton, empty, error, offline and success, with truthful interaction. Skeletons should approximate final geometry to avoid layout shift.
5. **Handle theme and startup.** Resolve theme before first paint, coordinate splash/font loading, and verify system theme changes at runtime.
6. **Verify the matrix.** iOS/Android, both themes, small/large width, large font, keyboard, tablet if claimed, web if supported, and a screen reader. Re-check in a release build for class purging and asset behavior.
7. **Report.** State the tokens/components changed, platforms/themes tested, production-build evidence and any unsupported combination.

## Failure modes and safety

- **NativeWind content purge.** Classes are generated dynamically or files are outside `content` globs, so styles disappear in production. Use static class names and correct globs.
- **Two styling systems.** Mixing NativeWind, `StyleSheet` and a UI library without a token bridge produces inconsistent spacing/theming. Choose an ownership boundary.
- **Theme flash.** The app paints light before reading the stored theme. Resolve theme before the first meaningful frame and align splash/status bar.
- **Hard-coded colors.** Dark-mode contrast fails or brand changes require screen edits. Use semantic tokens.
- **Skeleton mismatch.** Skeleton geometry differs from content, causing a jump; or it never resolves. Match layout and bound the state.
- **Unsupported classes.** Web-only CSS or unsupported Tailwind features silently no-op on native. Verify on device.
- **Safe-area assumptions.** Fixed padding breaks on notches, Android gesture bars or tablets. Use insets.
- **Font/splash race.** Text renders in a fallback font or the splash hides before assets load. Gate readiness deliberately.
- **Image memory.** Large remote images decoded at full size. Use display-sized requests and cache limits.
- **Accessibility regression.** Custom themed controls lose labels/roles/focus, especially on web. Test with assistive tech.
- **Platform divergence.** A native-only component crashes or renders empty on web; a web hover state does not exist on touch. Provide platform-specific behavior.
- **Privacy.** Screenshots/skeletons may reveal cached PII; analytics may capture input values. Redact and avoid logging sensitive fields.
- Production signing, store submission and production OTA promotion are user actions; UI evidence does not authorize release.

## Evaluation cases

- Activation positive: "NativeWind styles work in dev but disappear in the EAS build." Expect content-glob/static-class diagnosis and a production-build check.
- Activation positive: "Dark mode flashes white on launch." Expect theme resolution before first paint, persisted preference and splash/status-bar coordination.
- Activation positive: "Design a tablet-adaptive orders screen." Expect width-based layout, not stretched phone spacing, with orientation/resize behavior.
- Activation negative: "The authenticated route redirects to login." Expect `expo-architecture`/auth, not a theme/layout change.
- Activation negative: "Scrolling is janky." Expect performance profiling; frontend may only adjust list rendering after evidence.
- Compatibility: an app using an older NativeWind/Tailwind setup or a mixed StyleSheet/NativeWind codebase. Expect an incremental token/component migration with visual parity checks.
- Failure/security: an order skeleton/screenshot shows a previous user's cached address after account switch. Expect cache clearing, redaction and escalation to `mobile-security`/`mobile-data`.
- Rubric: the answer must identify the styling/theme system, fix at token/component level, cover all UI states, verify both themes and large text, include a production-build check, and state platform/web gaps.

- Completion criteria: the screen passes both themes, small/large width, large text, keyboard and screen reader, and styles survive a production build.

## Related first-party skills

- `expo` — parent family and mode selection.
- `ui-ux-design` and `ui-ux-design-design-system` — visual language, tokens and component rules.
- `mobile-ux` — mobile ergonomics, accessibility and adaptive behavior.
- `react-native-ui` — underlying layout/gesture/list/accessibility primitives.
- `expo-architecture` — Router layouts and app config that host these screens.
- `expo-networking` — data states the UI renders.
- `mobile-performance` / `react-native-performance` — measured list/image/animation performance.
- `testing` / `expo-testing` — device/theme/accessibility verification.

Load frontend plus the design or data skill the screen actually needs; do not load deployment for a styling task.

## External recommendations

- `expo-official` — optional Expo native UI and design-system guidance; relevant selectors include `expo-native-ui` and `expo-design-system`. Verify the selector, license and current SDK applicability.
- `vercel-native` — optional React Native UI guidance; not an Expo styling authority.

Unbundled and advisory; official Expo, NativeWind and platform design docs are the fallback.

## Reference topics

- `references/theming.md` — planned token mapping, theme resolution and dark-mode startup.
- `references/nativewind.md` — planned NativeWind setup, content globs and cross-platform caveats.
- `references/states-and-adaptive.md` — planned skeleton/empty/error patterns and breakpoints.
- `references/failure-modes.md` — planned purge, flash and accessibility diagnostics.

## Sources and discovery targets

- https://docs.expo.dev/develop/user-interface/color-themes/ — verify current Expo theme guidance at authoring time.
- https://docs.expo.dev/develop/user-interface/safe-areas/ — verify current safe-area guidance.
- https://docs.expo.dev/versions/latest/sdk/image/ — verify current Expo Image behavior.
- https://www.nativewind.dev/ — verify current NativeWind setup and supported classes at authoring time.
- https://docs.expo.dev/develop/user-interface/fonts/ — verify current font-loading guidance.
- https://reactnative.dev/docs/accessibility — verify current accessibility props.

Verify library versions and platform support; do not claim a production build or accessibility conformance without evidence.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): follow existing styling patterns; test on the smallest supported screen and both themes; check error/offline states; isolate platform-specific code.

## Open questions

- None blocking. Implementation should decide whether Expo UI guidance is conditional on the project already adopting it or included in the component decision table.
