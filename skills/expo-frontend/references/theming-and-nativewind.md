# Theming and NativeWind

## When to load this reference

Load when setting up or repairing theming, design tokens, dark mode, typography or NativeWind, or when styles work in development but not in a release build.

## Token model

Define semantic tokens once and consume them everywhere:

| Layer | Examples | Rule |
|---|---|---|
| Primitive | `blue-500`, `space-4`, `radius-md` | Raw scales; not used directly in screens |
| Semantic | `surface`, `surface-muted`, `text-primary`, `text-danger`, `border-subtle` | Resolve per theme; screens use these |
| Component | `button-primary-bg`, `input-border-focus` | Optional aliases for shared primitives |

A hard-coded hex in a screen is a defect unless it is brand data deliberately rendered, such as a user-chosen color.

## Theme resolution

- Configure `userInterfaceStyle` as `automatic` when the app supports both appearances. It defaults to `light` when absent.
- On Android development builds, `expo-system-ui` is required for appearance support; otherwise the setting is ignored.
- Use `useColorScheme()` for rendering and `Appearance` for imperative reads or change listeners.
- If the user can override the system theme, store the preference and resolve it before the first meaningful frame.
- Keep splash, status bar and navigation bar appearance consistent with the resolved theme.
- Verify a runtime system-theme change, not only a cold start.

## NativeWind setup checklist

| Step | Evidence |
|---|---|
| `nativewind` and supported peer versions installed | Lockfile and NativeWind compatibility statement |
| `tailwind.config.js` has a `content` glob covering every file with classes | Config includes routes, components, shared packages |
| `global.css` has Tailwind directives | Imported once at the app entry or root layout |
| Babel preset configured | `babel-preset-expo` with the NativeWind jsx import source and `nativewind/babel` |
| Metro wrapped | `withNativeWind(config, { input })` from `nativewind/metro` |
| Web bundler is Metro | `expo.web.bundler` set to `metro` |
| TypeScript declarations included | `nativewind/types` reference in a correctly named `.d.ts` |
| Production build checked | Classes survive minification and content scanning |

## Class purging rules

- Use complete static class strings. `className={"text-" + size}` cannot be detected.
- Keep conditional classes as full strings in a lookup or `clsx`-style helper.
- Include files outside the app root, such as a shared UI package, in `content`.
- Do not rely on a development-only class that the production scanner never sees.
- Re-run a release build after changing globs or token names.

## Typography and assets

- Load fonts deliberately and gate the first meaningful render on readiness.
- Respect dynamic type; avoid fixed heights that clip large text.
- Prefer a small type scale with semantic names over per-screen font sizes.
- Use `expo-image` for remote imagery: set `contentFit`, a placeholder, a sensible transition and a cache policy.
- Match placeholder `contentFit` to the final image to avoid a visible shift.

## Sources

- Expo, *Color themes* (modified 2026-07-20): `userInterfaceStyle`, `expo-system-ui`, `useColorScheme`. Accessed 2026-12-08.
- NativeWind, *Installation* (updated 2026-09-14): v4.2.7 setup, content globs, Babel and Metro. Accessed 2026-12-08.
- Expo, *Expo Image* (v58.0.0, modified 2026-11-06): caching, placeholders and `contentFit`. Accessed 2026-12-08.
