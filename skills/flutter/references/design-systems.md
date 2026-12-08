# Design systems: Material 3, Cupertino and adaptive widgets

Flutter ships two visual languages plus a way to adapt between them. Choose deliberately; mixing them produces inconsistent gestures, typography and navigation behavior.

## Material 3

- `MaterialApp` establishes Material widgets, `Navigator`, `ScaffoldMessenger`, `Theme`, and platform conventions.
- Material 3 is the current default for `ThemeData`; `ColorScheme.fromSeed(seedColor: ...)` derives a coherent palette. Older projects may still set `useMaterial3: false`; check the installed version.
- Components: `Scaffold`, `AppBar`, `NavigationBar`, `FilledButton`, `NavigationDrawer`, `Card`, `ListTile`, `SnackBar`, `FloatingActionButton`.
- Material adapts some behavior per platform automatically (for example scroll physics and page transitions), but the visual language stays Material.

```dart
MaterialApp(
  theme: ThemeData(colorScheme: ColorScheme.fromSeed(seedColor: Colors.teal)),
  darkTheme: ThemeData(colorScheme: ColorScheme.fromSeed(
    seedColor: Colors.teal, brightness: Brightness.dark)),
  themeMode: ThemeMode.system,
  home: const HomePage(),
);
```

## Cupertino (iOS style)

- `CupertinoApp` establishes Cupertino widgets, `CupertinoTheme`, and iOS-style navigation.
- Components: `CupertinoPageScaffold`, `CupertinoNavigationBar`, `CupertinoButton`, `CupertinoListSection`, `CupertinoAlertDialog`, `CupertinoTabScaffold`.
- Cupertino widgets feel native on iOS but can look foreign on Android or desktop.
- `cupertino_icons` provides the icon font; declare it in the pubspec.

## Adaptive widgets

For a cross-platform app that should feel native where it matters:

- `Switch.adaptive`, `Slider.adaptive`, `Checkbox.adaptive`, `CircularProgressIndicator.adaptive` render per platform.
- Choose navigation by platform: bottom `NavigationBar` (Material) versus `CupertinoTabBar`, or a navigation rail on wide layouts.
- Keep one `MaterialApp` or `CupertinoApp` at the root; do not nest the two app widgets.
- Prefer a small, explicit `Platform.isIOS` / `Theme.of(context).platform` branch over scattered conditionals.

## Theming

- Centralize tokens: color scheme, text theme, shape, spacing constants. Hard-coded colors and font sizes drift.
- Use `Theme.of(context)` and `CupertinoTheme.of(context)` rather than global constants so dark mode and brand changes propagate.
- Extend with `ThemeExtension<T>` for custom design tokens that must participate in `copyWith`/lerp.
- Respect `MediaQuery.platformBrightness` / `ThemeMode.system` for dark mode.
- In the current Flutter line, Material and Cupertino may be supplied as `material_ui` and `cupertino_ui` packages; confirm imports against the installed SDK instead of assuming `package:flutter/material.dart`.

## Accessibility hooks that belong to the design system

- Contrast: at least 4.5:1 for body text, 3:1 for large text and non-text indicators.
- Tappable targets: at least 48x48 logical pixels.
- `Semantics`, `MergeSemantics`, `ExcludeSemantics` to shape the screen-reader tree.
- `MediaQuery.textScalerOf(context)` (the current API; the older `textScaleFactor` is deprecated) to respect text scaling.
- Test with TalkBack (Android) and VoiceOver (iOS), not only automated checks.

## Decision guide

| Situation | Choice |
|---|---|
| Android-first, Material brand | Material 3 via `MaterialApp`. |
| iOS-first, native feel | Cupertino via `CupertinoApp`. |
| Cross-platform product with one brand | Material 3 at the root plus `.adaptive` controls where gestures differ. |
| Cross-platform, native per platform | One app widget at the root, platform-branched navigation and controls. |
| Desktop/web | Material is usually fine; verify hover, focus and keyboard behavior. |

Pick one root app widget, state the choice in the report, and verify on each claimed platform.
