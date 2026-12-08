# Responsive design and platform adaptation

"Responsive" means the layout adapts to available space; "adaptive" means it adapts to platform and input. Most apps need both, but only where it pays.

## Breakpoints and branching

Use available space, not device model:

```dart
LayoutBuilder(
  builder: (context, constraints) {
    final width = constraints.maxWidth;
    if (width < 600) return const PhoneLayout();
    if (width < 1024) return const TabletLayout();
    return const DesktopLayout();
  },
)
```

- `MediaQuery.sizeOf(context)` for the whole window; `LayoutBuilder` for a component's own box (works inside split views).
- Common Material breakpoint bands are 0-599 (compact), 600-839 (medium), 840-1199 (expanded), 1200+ (large/extra-large). Treat them as defaults, not laws; choose bands from content.
- Prefer one layout that flexes (`Wrap`, `Flexible`, grid with `maxCrossAxisExtent`) over three hand-written copies.

## Navigation by size

| Width | Typical pattern |
|---|---|
| Compact | `NavigationBar` (bottom) or `CupertinoTabBar` |
| Medium | `NavigationRail` alongside content |
| Expanded | `NavigationRail` with extended labels or `NavigationDrawer` |
| Desktop/web | Drawer or permanent side panel plus keyboard shortcuts |

Keep one route tree; change only the shell that presents it.

## Text scale and accessibility settings

```dart
final scaler = MediaQuery.textScalerOf(context);
```

- Test at the platform maximum (and 200% where the standard asks).
- Avoid fixed heights around text; use `IntrinsicHeight` sparingly.
- `MediaQuery.boldTextOf`, `highContrastOf`, `disableAnimationsOf` and `platformBrightnessOf` are part of adaptation too.
- Respect `SafeArea` for notches, status bars and gesture insets.

## Orientation and foldables

- Do not lock orientation unless the content truly requires it.
- Avoid assumptions about a single rectangle; use `MediaQuery` padding/viewInsets and `LayoutBuilder` so a fold or split window behaves like a narrow box.
- Keep critical controls inside the safe area.

## Platform adaptation

- `.adaptive` constructors: `Switch.adaptive`, `Slider.adaptive`, `Checkbox.adaptive`, `CircularProgressIndicator.adaptive`, `CupertinoPageRoute` via platform check.
- Back behavior: Android predictive back vs iOS swipe; use the platform's `Navigator` behavior rather than reimplementing it.
- Scroll physics: `BouncingScrollPhysics` (iOS) vs `ClampingScrollPhysics` (Android) are largely automatic; don't force one everywhere.
- Typography and haptics differ; `Theme.of(context).platform` or `defaultTargetPlatform` lets you branch without importing `dart:io`.
- One root app widget (`MaterialApp` or `CupertinoApp`), not both.

## Web and desktop specifics

- Mouse and keyboard: focus traversal, hover states, tooltips, shortcuts (`Shortcuts`/`Actions`).
- Pointer cursors (`MouseRegion`) and text selection behavior.
- Window resizing: test very wide and very short windows.
- Web: URL strategy, SEO/semantics (`Semantics` maps to DOM), and loading the app shell.

## Verification matrix

Record which of these you actually checked:

- narrowest supported width, a wide width, a very short height;
- 100% and maximum text scale;
- light and dark;
- portrait and landscape (mobile);
- RTL if a right-to-left locale is supported;
- keyboard-only and screen reader (if claimed);
- each platform you claim to support.
