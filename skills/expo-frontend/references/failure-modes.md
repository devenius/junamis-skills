# Expo frontend failure modes

## When to load this reference

Load when a style disappears in production, the theme flashes, a layout breaks on a device, a font or image misbehaves, or an accessibility regression is suspected.

## Symptom-to-cause table

| Symptom | Likely cause | First check | Recovery |
|---|---|---|---|
| Classes missing in release build | Dynamic class construction or missing `content` glob | Built class names and Tailwind config | Use static classes, add globs, rebuild |
| Styles differ between dev and release | Content scanning, minification or platform class support | Release build on device | Fix the class source; do not patch the release output |
| White flash on launch | Theme read after first paint | Splash timing, stored preference, provider | Resolve theme before first frame; coordinate splash/status bar |
| Theme does not follow system | `userInterfaceStyle` or missing `expo-system-ui` on Android | App config and installed package | Configure `automatic`, install `expo-system-ui`, rebuild |
| Dark-mode contrast failure | Hard-coded colors | Token usage and contrast ratio | Replace with semantic tokens |
| Content jumps after load | Skeleton geometry mismatch | Skeleton vs final layout | Match block sizes and aspect ratios |
| Text clipped at large size | Fixed height or `numberOfLines` misuse | Largest text setting | Allow growth or provide an accessible full value |
| Keyboard covers input | No inset-aware scrolling | Screen container and keyboard handling | Use keyboard-aware scrolling and safe-area insets |
| Notch/gesture bar overlap | Fixed padding | Safe-area usage | Use insets; CSS env values on web |
| Font fallback or splash hides early | Assets not gated | Font load and splash controller | Gate readiness; hide splash after fonts/session |
| Image memory growth | Full-resolution images for thumbnails | Requested dimensions and cache policy | Request display size, bound cache, use placeholders |
| Custom control unusable with screen reader | Missing role/name/state | Accessibility tree | Add props, test with VoiceOver/TalkBack |
| Cached PII after account switch | Shared cache or image store not cleared | Cache keys and logout flow | Clear caches, redact, escalate to security |
| Hover style does nothing on touch | Web-only interaction assumed | Platform check | Provide press/focus feedback for native |

## Triage order

1. Reproduce in the build mode where the problem occurs; a dev-only reproduction is not enough.
2. Identify whether the cause is tokens, class scanning, theme timing, layout/insets, assets, accessibility or caching.
3. Check the smallest supported width and the largest text size before changing spacing.
4. Verify both themes; a fix that only works in light mode is incomplete.
5. Test one screen reader flow, not only a static scan.
6. If the symptom is frame drops after a UI change, revert and measure before optimizing.
7. Report the devices, themes and build used; mark untested combinations.

## Anti-patterns

- Adding a second styling system to fix one screen.
- Hard-coding a hex because the token is missing.
- Hiding the splash with a timer instead of gating on readiness.
- Increasing image resolution to fix blur without checking memory.
- Removing `accessibilityRole` to silence a warning.
- Claiming tablet support after testing only a resized simulator window.
- Treating a successful export as proof that the UI works.

## Sources

- Expo, *Color themes* (modified 2026-07-20): appearance configuration and testing. Accessed 2026-12-08.
- Expo, *Safe areas* (modified 2026-11-30): insets and web behavior. Accessed 2026-12-08.
- Expo, *Expo Image* (v58.0.0, modified 2026-11-06): caching and image sizing. Accessed 2026-12-08.
- NativeWind, *Installation* (updated 2026-09-14): content globs and build integration. Accessed 2026-12-08.
- React Native, *Accessibility* (0.88, last updated 2026-10-27): roles, states and testing. Accessed 2026-12-08.
