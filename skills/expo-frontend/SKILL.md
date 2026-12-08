---
name: expo-frontend
description: "Use for Expo and React Native UI work: styling and design tokens, NativeWind setup and production class scanning, light/dark theme resolution, safe areas, fonts and images, lists, forms, animation, accessibility, and adaptive layouts across phones, tablets and web. It owns the Expo UI layer; routing structure, data fetching and release mechanics belong to sibling skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: expo
  category: mobile-desktop
  kind: capability
---

# Expo frontend

## Purpose and activation

Build the visual and interaction layer of an Expo app so that it holds up on a small phone, a large phone, a tablet, both themes, large text, a keyboard and a screen reader. Expo UI work fails in predictable places: a NativeWind class is purged because it was built dynamically, the app paints light before the stored theme loads, a skeleton does not match the final layout, a fixed padding collides with a notch, or a custom control loses its accessibility role.

The outcome is a screen built from semantic tokens and shared primitives, with every loading, empty, error, offline and success state present, verified on the supported devices and themes, including a production build.

Activate when:

- styling or theming with StyleSheet, NativeWind, a UI library or Expo UI;
- dark mode flashes, does not follow the system, or ignores a saved preference;
- a screen must adapt to tablet width, orientation or web;
- building lists, forms, skeletons, empty states or error states;
- loading fonts, images, splash screens or app icons;
- adding animation, gestures, haptics or press feedback;
- improving accessibility, large text, contrast or focus behavior;
- a style works in development but disappears in a release build.

Deactivate when the route tree, data contract, native module or release pipeline is the cause.

## When not to use

- Route groups, protected routes, app config or a monorepo: use `expo-architecture`.
- Fetching, caching, retries, auth tokens or offline synchronization: use `expo-networking`.
- EAS Build, submission or OTA: use `expo-deployment`.
- A native module, permission, notification or deep-link handler: use `expo-native`.
- A measured frame-drop, memory or startup problem: use the performance skills; UI work may adjust list rendering only after evidence.
- Brand direction, typography choice or design-system governance: use `ui-ux-design` (planned) and `mobile-ux` (planned); this skill wires tokens into Expo.
- Web-only semantics, SEO or CSP: use `frontend-*` and `frontend-security`; this skill covers Expo's shared UI.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Styling system | StyleSheet, NativeWind version and config, UI library, token source, global CSS and whether two systems coexist. |
| Theme | `userInterfaceStyle` in app config, `useColorScheme`, persisted preference, ThemeProvider, splash and status-bar setup, `expo-system-ui` presence. |
| Typography | Font family, loading method, dynamic-type behavior, line heights, truncation rules. |
| Layout | Supported widths and orientations, tablet/web claims, safe-area usage, breakpoints or container queries, keyboard handling. |
| Components | Existing primitives, variants, icon set, press states, focus styles, Expo UI adoption. |
| Lists | FlatList/SectionList/FlashList usage, keys, item identity, estimated sizes, pagination and empty states. |
| Forms | Input primitives, validation, error display, keyboard type, autofill, submit and pending states. |
| Media | `expo-image` or RN Image, dimensions, placeholders, caching, remote patterns and memory constraints. |
| Motion | Reanimated/gesture-handler versions, reduced-motion handling, JS-driven per-frame work. |
| Accessibility | Target standard, screen-reader testing, dynamic type, contrast, existing audit findings. |
| Checks | Type-check, lint, test, export and device commands; current baseline. |
| Acceptance | The screen, states, themes, widths and devices that define done. |

If the styling system or supported device matrix is unknown, stop before introducing a second system or claiming adaptation.

## Workflow

1. **Read the design system and current styling.** Identify the token source, theme provider, NativeWind config, fonts and image setup. Do not add a second styling system.
2. **Reproduce on the constrained case.** Dark-mode launch, smallest width, large text, keyboard open, tablet width, or the production build where a class disappears. Record the actual device and build.
3. **Fix at the token or primitive level.** Add a semantic token or shared component rather than a screen-specific hex or magic number. Keep NativeWind content globs and static class names correct.
4. **Implement all states.** Loading/skeleton, empty, error, offline, unauthorized and success. Skeletons should approximate final geometry and must resolve.
5. **Handle startup deliberately.** Resolve theme and auth before the first meaningful frame, coordinate splash and font loading, and verify system theme changes at runtime.
6. **Adapt by available width, not device name.** Use insets, flexible layout and breakpoints; preserve selection and scroll on resize where the platform allows.
7. **Verify the matrix.** iOS and Android, both themes, smallest and largest supported width, large font, keyboard, tablet if claimed, web if supported, and a screen reader. Re-check in a production build.
8. **Report.** State tokens/components changed, platforms/themes tested, production-build evidence and unsupported combinations.

### UI decision points

| Decision | Prefer | Avoid |
|---|---|---|
| Native control or custom | Platform-native control or an established primitive | Rebuilding a switch or picker without a keyboard/accessibility model |
| Styling ownership | One system plus a token bridge | Mixing NativeWind, StyleSheet and a UI library ad hoc |
| Theme source | One provider with system plus persisted override | Reading the system in each screen separately |
| Spacing | Tokens and safe-area insets | Fixed padding tuned to one device |
| Images | Display-sized requests, placeholders, bounded cache | Full-resolution remote images decoded for thumbnails |
| Motion | Reanimated/gesture-driven, reduced-motion aware | Per-frame JS state updates |

## Correctness, security, performance and accessibility

**Correctness.** Model every asynchronous surface: idle, loading, empty, partial, error, offline, unauthorized and success. A spinner without a failure or empty path is incomplete. Keep one source of truth for each value; do not mirror server data into local state without a reason. Skeleton geometry should match the final content so the layout does not jump. A theme must be resolved before first paint, not patched afterwards.

**Security and privacy.** Screens may render cached personal data. Clear user-specific caches and image caches on account switch, redact sensitive fields in screenshots and skeletons, and avoid logging input values. Do not put secrets in the client; UI hiding is not authorization.

**Performance.** Measure before optimizing. Keep list items stable and keyed by identity, size images to their display dimensions, bound caches, and avoid unnecessary re-renders of large lists. Animation should run on the UI thread where the library supports it. Do not claim a frame-rate or memory improvement without a profile.

**Accessibility.** Every interactive element needs an accessible name, role and state. Use `accessibilityRole`/`role`, `accessibilityLabel`, `accessibilityState`, `accessibilityHint` and live regions where appropriate. Respect dynamic type and do not clip text at large sizes. Maintain contrast, do not convey state by color alone, and contain focus in modals. Test with VoiceOver and TalkBack; a scanner is not a complete audit.

**Platform adaptation.** Use `Platform.select` or platform-specific files for genuine differences. Web has hover/focus and CSS `env(safe-area-inset-*)`; native has gestures and insets. In SDK 58 and later, Expo Router disables automatic safe-area measurements on web to preserve streamed content; use CSS for web spacing rather than adding another provider.

Version-dependent advice: `expo-image` props, NativeWind v4 versus v5, Reanimated versions, Expo Router safe-area behavior and `expo-system-ui` requirements depend on the installed packages. SDK 58 pairs with React Native 0.88 and React 19.3.0. Verify versions before naming an API.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| NativeWind classes missing in production | Classes were built dynamically or files are outside `content` globs. Use static class names, fix globs, and verify a production build. |
| Two styling systems | Inconsistent spacing and theming. Choose an ownership boundary and migrate incrementally through tokens/primitives. |
| Theme flash | The app paints light before reading the stored theme. Resolve theme before first paint and align splash/status bar. |
| Hard-coded colors | Dark-mode contrast fails and brand changes require screen edits. Replace with semantic tokens. |
| Skeleton mismatch | Content jumps when it resolves. Match geometry and bound the loading state. |
| Unsupported classes | Web-only CSS silently no-ops on native. Verify on device and provide a native fallback. |
| Safe-area assumptions | Fixed padding breaks on notches, gesture bars and tablets. Use insets or CSS env values per platform. |
| Font/splash race | Fallback text appears or splash hides early. Gate readiness on font and session loading. |
| Image memory | Large images decoded at full size. Request display-sized assets and bound caches. |
| Accessibility regression | Custom controls lose names, roles or focus. Restore semantics and test with assistive tech. |
| Platform divergence | Native-only component renders empty on web, or hover does not exist on touch. Provide explicit platform behavior. |
| Cached PII after account switch | Clear caches and image stores, redact screenshots, and escalate to `mobile-security` (planned). |
| Unverified visual claim | State the devices, themes and build used. Never claim accessibility conformance without evidence. |

## Verification and completion criteria

Run the project's own commands and record exact output:

```bash
npx tsc --noEmit
npx expo lint
npx expo export --platform all
```

Add UI evidence: both themes, smallest and largest supported width, large text, keyboard open, tablet if claimed, web if supported, VoiceOver/TalkBack traversal, and a production/release build for class purging and asset behavior. Capture screenshots or recordings only with sensitive data redacted.

Complete when:

- the styling and theme system is identified and used consistently;
- semantic tokens replace screen-specific colors and spacing;
- loading, empty, error, offline, unauthorized and success states exist;
- theme resolves before first paint and follows system/preference changes;
- safe areas and keyboard insets are handled without fixed device padding;
- fonts and images load without flashes or unbounded memory;
- interactive controls have names, roles, states and visible focus;
- the screen passes both themes, supported widths, large text and a screen reader;
- styles survive a production build, or the gap is reported;
- unsupported platforms and unverified combinations are stated.

## Related first-party skills

- `expo` — parent family and mode selection.
- `expo-architecture` — Router layouts, providers and app config that host the screen.
- `expo-networking` — data and state semantics the UI renders.
- `react-native` (planned) — layout, gesture, list and accessibility primitives.
- `react-native-ui` (planned) — RN component and styling depth.
- `ui-ux-design` (planned) and `ui-ux-design-design-system` (planned) — visual language and tokens.
- `mobile-ux` (planned) — mobile ergonomics and adaptive behavior.
- `react-native-performance` (planned) / `performance` — measured list, image and animation work.
- `frontend-accessibility`, `frontend-forms`, `frontend-feedback` — shared web/frontend method that transfers with adaptation.
- `testing` and `expo-testing` — device, theme and accessibility verification.
- `security-secrets` — sensitive-data handling in screenshots and logs.

Load frontend plus the design or data skill the screen actually needs. Do not load deployment for a styling task.

## External recommendations

None. No external skill is recommended for Expo frontend work. Expo UI, React Native, NativeWind and the platform design documentation are the authority; apply this skill and record any gap rather than importing an unbundled recommendation.

## Sources

- Expo, *Color themes* (modified 2026-07-20): `userInterfaceStyle`, `expo-system-ui`, `useColorScheme` and platform configuration. Accessed 2026-12-08.
- Expo, *Safe areas* (modified 2026-11-30): `react-native-safe-area-context`, `useSafeAreaInsets`, web CSS and SDK 58 Router behavior. Accessed 2026-12-08.
- Expo, *Expo Image* (v58.0.0, modified 2026-11-06): caching, `contentFit`, placeholders, transitions and accessibility props. Accessed 2026-12-08.
- React Native, *Accessibility* (0.88, last updated 2026-10-27): props, roles, actions, VoiceOver and TalkBack testing. Accessed 2026-12-08.
- NativeWind, *Installation* (updated 2026-09-14): v4.2.7 setup, `content` globs, Babel/Metro integration and `global.css`. Accessed 2026-12-08.
- Expo, *Expo SDK reference* (v58.0.0, modified 2026-09-17): SDK/React Native pairing. Accessed 2026-12-08.
- The installed NativeWind, Reanimated, `expo-image`, `expo-router` and SDK versions are authoritative for what applies.

## Reference map

| File | Load when |
|---|---|
| [Theming and NativeWind](references/theming-and-nativewind.md) | Wiring tokens, dark mode, typography and NativeWind content scanning |
| [States and adaptive layout](references/states-and-adaptive.md) | Building skeletons, empty/error states and width-aware screens |
| [Accessibility and platform](references/accessibility-and-platform.md) | Reviewing names, roles, focus, dynamic type, safe areas and web/native divergence |
| [Failure modes](references/failure-modes.md) | A theme flash, purged class, layout jump or accessibility regression needs a cause and recovery path |
| [Sources](references/sources.md) | Verifying the Expo, React Native or NativeWind fact and date behind a UI claim |
