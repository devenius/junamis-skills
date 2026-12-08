---
name: flutter-ui
description: "Use for Flutter interface work: layout widgets and constraints, responsive and adaptive design, theming with Material 3 or Cupertino, accessibility semantics, lists and slivers, animation, and platform adaptation. Covers how widgets size, paint and expose themselves to assistive technology, not state ownership or data fetching."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: flutter
  category: mobile-desktop
  kind: capability
---

# Flutter UI

## Purpose and activation

Flutter UI is constraint-driven layout plus a widget tree that must also be understandable to assistive technology, responsive across sizes, consistent in theme, smooth in scrolling and animation, and appropriate to each platform. The recurring failure is treating layout like CSS: setting a width and expecting it to win, or wrapping a widget in `Center` until an overflow disappears without understanding the constraint chain.

The outcome is an interface that lays out correctly at every supported size and text scale, exposes a coherent semantics tree, follows the project's design system, and is verified on the platforms it claims.

Activate when:

- a layout overflows, collapses, or looks wrong at some size or text scale;
- responsive or adaptive behavior is needed across phone, tablet, desktop or web;
- theming, dark mode, typography, or design-system tokens are the question;
- accessibility (semantics, focus, contrast, screen reader) must be fixed or reviewed;
- long or mixed lists, grids, slivers or scroll effects are involved;
- animation, transitions or motion preferences matter;
- Material versus Cupertino or platform-specific adaptation is the decision.

## When not to use

- State ownership, rebuild scope or provider/Riverpod/Bloc choice: use `flutter-state`.
- Networking, JSON, caching or persistence behind the UI: use `flutter-data`.
- Plugins, channels, permissions, native views or build config: use `flutter-platform`.
- Widget/integration tests, profiling, jank measurement or release checks: use `flutter-performance-testing`.
- Route/tab/deep-link architecture as a product decision: `flutter-ui` covers the widget-level navigation model; use `mobile-ux` or `mobile-architecture` for product structure.
- Cross-platform mobile UX, privacy or release strategy: use `mobile` and its children.
- Web-only HTML/CSS layout with no Flutter: use `frontend-layout`.
- Pure Dart data structures with no widgets: use `dart` (planned).

## Project discovery

| Area | Evidence to collect |
|---|---|
| SDK | Flutter and Dart versions; available widgets and parameters depend on them. |
| Design system | Material or Cupertino root, `ThemeData`/`ColorScheme`/`CupertinoThemeData`, `ThemeExtension`s, token files, `uses-material-design`, `material_ui`/`cupertino_ui` imports. |
| Targets and sizes | Platforms shipped; smallest/largest supported width; tablet, foldable, desktop, web; orientation. |
| Text and locales | Text scale range supported, RTL locales, `flutter_localizations`, font families and fallbacks. |
| Accessibility baseline | Target standard (WCAG 2.2, platform guidance), existing Semantics usage, screen-reader testing tools. |
| Widget inventory | Which widgets are stateful, which use `LayoutBuilder`, `MediaQuery`, slivers or animation controllers. |
| Assets | Images, fonts and shaders declared in the pubspec; resolution variants. |
| Navigation | `Navigator` 1.0, `Router`/`go_router`, shell routes, deep links; how pages are pushed. |
| Checks | `flutter analyze`, `flutter test`, golden/visual tests, DevTools audit commands that exist. |
| Acceptance | The observable appearance and behavior at named widths, text scales, locales and platforms. |

If the design system or supported matrix is unknown, ask or state the assumption explicitly before implementing.

## Workflow

1. **State the surface and outcome.** Which screen or component, for which users and sizes, and how success is observed.
2. **Discover** the table above. Capture a baseline screenshot or golden at the smallest and largest target sizes.
3. **Map the widget tree.** Identify the constraint sources (parent boxes, scrollables, `Row`/`Column`, `Expanded`), the state owners, and the semantics boundary.
4. **Design from constraints, not fixed sizes.** Decide min/max behavior, which axis is flexible, and what reflows or scrolls.
5. **Build the smallest slice.** Semantic structure first, then layout, then theme tokens, then motion.
6. **Handle adaptation.** Choose Material, Cupertino or adaptive per widget; verify on each claimed platform.
7. **Verify across the matrix.** Smallest and largest width, 200% text scale, RTL if claimed, keyboard traversal where applicable, screen reader where claimed.
8. **Report.** Changed files, matrix coverage, findings and unverified areas.

## Correctness, security and operations

**Constraints.** Layout is one pass: constraints go down, sizes go up, the parent sets position. A widget can only choose a size within what its parent allows. `Row`/`Column` give unbounded main-axis constraints; `Expanded`/`Flexible` change how space is divided; `Container` with no size tries to be as large as allowed. Read the error's constraint chain instead of guessing.

**Responsive design.**
- Start from the narrowest supported width and content, not a desktop comp.
- Use `LayoutBuilder`/`MediaQuery.sizeOf` to branch on available space, and `SafeArea` for notches and system bars.
- Prefer `Wrap`, `Flexible`, `FittedBox`, `SingleChildScrollView` and `NavigationRail` versus `NavigationBar` switches over magic pixel widths.
- Test `MediaQuery.textScalerOf(context)` extremes; fixed-height text containers clip.

**Lists and slivers.**
- Use `ListView.builder`/`SliverList.builder` for long lists; avoid building all children eagerly.
- `CustomScrollView` composes `SliverAppBar`, `SliverList`, `SliverGrid`, `SliverToBoxAdapter`.
- Provide stable `Key`s for reordered items; keep `itemExtent`/`prototypeItem` when rows are uniform.
- Images in lists need placeholders and error builders.

**Theming.** Centralize color, typography, spacing and shape in `ThemeData`/`CupertinoThemeData` and `ThemeExtension`s. Use `Theme.of(context)` rather than constants so dark mode and brand changes propagate. Material 3 is the current default.

**Accessibility.**
- Prefer semantic widgets (`TextButton`, `IconButton` with `tooltip`, `ListTile`, `Semantics(button: true)`) over gesture detectors with no semantics.
- Provide labels, hints and values; use `MergeSemantics`/`ExcludeSemantics` to shape the tree.
- Ensure contrast (4.5:1 body text, 3:1 large text and non-text), 48x48 targets, focus order, and no color-only meaning.
- Respect `MediaQuery.disableAnimationsOf(context)` / reduced motion.
- Test with TalkBack and VoiceOver, not only automated checks.

**Animation.**
- Prefer implicit animations (`AnimatedContainer`, `AnimatedOpacity`, `AnimatedSwitcher`, `TweenAnimationBuilder`) before explicit controllers.
- For explicit animation, use `AnimationController` with `TickerProviderStateMixin` (or `SingleTickerProviderStateMixin`) and dispose it.
- Respect reduced motion; keep durations purposeful; use `Hero`/`PageRouteBuilder` for transitions.
- Measure jank in profile mode; do not claim smoothness from a debug run.

**Platform adaptation.** `.adaptive` constructors, platform-specific navigation, scroll physics and back behavior; one root app widget. Do not duplicate an entire screen per platform unless justified.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| `RenderFlex overflowed` | Constrain, scroll, or use `Expanded`/`Flexible`/`Wrap`; re-check at the smallest width and largest text scale. |
| Fixed size ignored | Tight parent constraints; wrap deliberately or change the parent; understand the chain first. |
| Clipped text at large scale | Fixed heights; let content size the box and test scale extremes. |
| Inconsistent platform feel | Mixed Material and Cupertino; pick one root and use adaptive controls. |
| Jank in long lists | Eager children or heavy `build`; use builders, `const`, `RepaintBoundary` where measured. |
| Broken semantics | Gesture detectors without labels; add `Semantics`, use semantic widgets, test with a screen reader. |
| Animation leak | Controller not disposed; dispose in `State.dispose`. |
| Theme not applied | Widget outside the theme subtree or hard-coded colors; read from `Theme.of(context)`. |
| Unverified responsive claim | Test at the named widths, not just one device. |

## Verification and completion criteria

```bash
flutter analyze
flutter test              # widget + golden tests
flutter test --update-goldens   # only when the visual change is intended and reviewed
```

Manual matrix: narrowest width, a wide/desktop width, 200% text scale, dark mode, RTL (if claimed), keyboard-only (if applicable), TalkBack/VoiceOver (if claimed).

Complete when:

- layout holds at every claimed size and text scale without overflow or clipping;
- the semantics tree names every control and matches visible meaning;
- contrast and target sizes meet the stated baseline;
- the theme comes from the design system, not scattered constants;
- lists are lazy and animations are disposed and reduced-motion aware;
- `flutter analyze` and the relevant tests pass, or each failure predates the change;
- the platform matrix tested is reported, and untested platforms are listed.

## Related first-party skills

- `flutter` — family entry and SDK discovery.
- `flutter-state` — when rebuild scope or ownership drives the UI behavior.
- `flutter-data` / `flutter-platform` / `flutter-performance-testing` for data, native integration and measured performance respectively.
- `mobile`, `mobile-ux` — cross-platform UX and accessibility strategy.
- `frontend-layout`, `frontend-accessibility`, `frontend-navigation` — general interface method that transfers to Flutter widgets.
- `testing`, `testing-visual` — test strategy and visual regression.
- `performance` — measurement discipline; `dart` (planned) for language-level details.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies to Flutter UI. Use the official Flutter widget catalog and design guidance.

## Sources

- Flutter, *Understanding constraints* (current docs): the constraint model and box categories. Accessed 2026-12-08.
- Flutter, *Accessibility* overview (current docs): screen-reader testing, contrast, 48x48 targets, scale factors. Accessed 2026-12-08.
- Flutter, *Adaptive and responsive design* section of the docs (current). Accessed 2026-12-08.
- Flutter, *Widget catalog* and *Design & theming* (current docs): Material, Cupertino, layout, scrolling, animation. Accessed 2026-12-08.
- Flutter, *Flutter pubspec options* (3.50 docs): `uses-material-design`, assets, fonts, `material_ui`/`cupertino_ui`. Accessed 2026-12-08.
- Flutter 3.50 / Dart 3.14 stable line (3.50.2 patch, 2026-12-05) is the version orientation; the installed SDK is authoritative.

## Reference map

| File | Load when |
|---|---|
| [Layout and constraints](references/layout-and-constraints.md) | Debugging overflow, sizing, flex, scrollables, lists and slivers |
| [Responsive and adaptation](references/responsive-and-adaptation.md) | Supporting multiple sizes, text scales, orientations, platforms and input modes |
| [Theming and semantics](references/theming-and-semantics.md) | Design tokens, Material 3/Cupertino, dark mode, accessibility and focus |
| [Lists, slivers and animation](references/lists-slivers-and-animation.md) | Long or mixed lists, sliver composition, implicit and explicit animation |
| [Sources](references/sources.md) | Checking the exact Flutter page, version and retrieval date behind a claim |
