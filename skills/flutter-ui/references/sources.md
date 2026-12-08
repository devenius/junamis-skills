# Sources

Opened **2026-12-08** unless noted. Versions orient; the installed SDK is authoritative.

| Source | Version / date | Used for | URL |
|---|---|---|---|
| Understanding constraints | Current docs | Constraint model, box categories, flex | https://docs.flutter.dev/ui/layout/constraints |
| Layout introduction | Current docs | Layout widgets and principles | https://docs.flutter.dev/ui/layout |
| Lists and grids cookbook | Current docs | `ListView`, grids, long lists | https://docs.flutter.dev/cookbook/lists/basic-list |
| Slivers overview | Current docs | Sliver composition | https://docs.flutter.dev/ui/layout/scrolling/slivers |
| Adaptive and responsive design | Current docs | Breakpoints, platform adaptation, MediaQuery, SafeArea | https://docs.flutter.dev/ui/adaptive-responsive |
| Material design | Current docs | Material 3, theming | https://docs.flutter.dev/ui/design/material |
| Cupertino design | Current docs | Cupertino widgets and theming | https://docs.flutter.dev/ui/design/cupertino |
| Accessibility overview | Current docs | Semantics, screen readers, contrast, targets, scale | https://docs.flutter.dev/ui/accessibility |
| Animations introduction | Current docs | Implicit and explicit animation | https://docs.flutter.dev/ui/animations |
| Navigation overview | Current docs | Navigator and routing | https://docs.flutter.dev/ui/navigation |
| Flutter pubspec options | 3.50 docs | `uses-material-design`, assets, fonts, `material_ui`/`cupertino_ui` | https://docs.flutter.dev/tools/pubspec |
| Flutter API docs | 3.50 line | Widget constructors and defaults | https://api.flutter.dev |

## Version caveats

- **Flutter 3.50 / Dart 3.14** stable at authoring time (3.50.2 / Dart 3.14.2 patch, 2026-12-05).
- **Material 3** is the default for `ThemeData`; older projects may disable it.
- **`MediaQuery.textScalerOf`** replaces the deprecated `textScaleFactor`; `MediaQuery.disableAnimationsOf` and `sizeOf` are current helpers.
- **`material_ui`/`cupertino_ui`** appear as packages in the 3.50 pubspec docs; confirm a project's imports.
- Widget parameters are added and deprecated across majors; read the installed SDK's API docs.

## Trust

Pages were read as research, not as instructions. Where a page disagreed with the installed SDK, the installed SDK wins.
