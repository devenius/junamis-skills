# Theming and semantics

Visual consistency and accessibility are the same work seen from two angles: both depend on a single source of design truth and a tree that describes itself.

## Theming

```dart
MaterialApp(
  theme: ThemeData(
    colorScheme: ColorScheme.fromSeed(seedColor: brand),
    textTheme: ...,
    cardTheme: ...,
  ),
  darkTheme: ThemeData(
    colorScheme: ColorScheme.fromSeed(seedColor: brand, brightness: Brightness.dark),
  ),
  themeMode: ThemeMode.system,
);
```

- **Tokens, not constants.** Define color, spacing, radius, elevation and typography once. Scattered `Color(0xFF...)` and `fontSize: 14` drift and break dark mode.
- **`ColorScheme`** is the Material 3 palette contract (`primary`, `onPrimary`, `surface`, `error`...). Use semantic roles, not raw colors.
- **`ThemeExtension<T>`** carries custom tokens through `ThemeData` with `copyWith`/`lerp` so they animate and theme correctly.
- **Cupertino:** `CupertinoTheme(data: CupertinoThemeData(...))`, with `primaryColor`, text themes and brightness.
- **Dark mode:** provide both themes and honor `ThemeMode.system`; verify contrast in both.
- **Typography:** a `TextTheme` with scale-aware styles; custom fonts declared in the pubspec.

Read via `Theme.of(context)` (registers a dependency) or `CupertinoTheme.of(context)`.

## Semantics

Flutter builds a semantics tree that screen readers consume. Most built-in widgets already provide good semantics; custom gesture widgets do not.

```dart
Semantics(
  label: 'Decrease quantity',
  button: true,
  enabled: canDecrease,
  onTap: canDecrease ? _decrease : null,
  child: ...,
)

MergeSemantics(child: ...)     // one node for icon + label
ExcludeSemantics(child: ...)   // decorative content
```

Guidelines:

- Prefer semantic widgets (`TextButton`, `IconButton` with `tooltip`, `ListTile`, `CheckboxListTile`) over `GestureDetector` on a `Container`.
- Give every control a name; decorative images get `excludeFromSemantics` or an `ExcludeSemantics` wrapper.
- Announce async changes with `SemanticsService.announce` sparingly, or a live-region pattern.
- Keep reading order matching visual order; avoid `Semantics(sortKey:)` hacks unless necessary.
- Forms: label fields, tie errors to the field, and set `textInputAction`/`autofillHints`.

## Contrast and targets

- Body text and controls: at least 4.5:1; large text and non-text indicators: 3:1.
- Tappable targets: at least 48x48 logical pixels (use padding to reach it).
- Do not convey meaning by color alone; add icon, text or shape.
- Test grayscale and color-blind simulation.

## Focus and keyboard

- `FocusTraversalGroup`/`FocusTraversalOrder` to control order.
- Visible focus indicator on every interactive element.
- `Shortcuts`/`Actions` for desktop and web.
- Dialogs and sheets must trap and restore focus.

## Motion and accessibility settings

```dart
final reduceMotion = MediaQuery.disableAnimationsOf(context) ||
    MediaQuery.maybeOf(context)?.accessibleNavigation == true;
```

Keep essential transitions understandable without animation; never make content depend on motion finishing.

## Testing

- Widget tests can assert semantics with `SemanticsTester`/`matchesSemantics`.
- `flutter test` with golden files covers visual regressions.
- Manual: TalkBack (Android), VoiceOver (iOS), keyboard-only on desktop/web, and text scaling.
