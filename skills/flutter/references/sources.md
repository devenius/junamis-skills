# Sources

All sources were opened on **2026-12-08** unless noted. Version numbers are orientation points; the project's installed SDK and lockfile are authoritative.

| Source | Version / date | Used for | URL |
|---|---|---|---|
| Flutter SDK archive | Docs reflect Flutter 3.50; page last updated 2026-11-20 | Channels, CalVer versioning, release schedule | https://docs.flutter.dev/install/archive |
| Flutter release index | Generated 2026-12-04; stable Flutter 3.50.2 / Dart 3.14.2 released 2026-12-05 | Current stable version orientation | https://flutterreleases.com/flutter-versions |
| Flutter pubspec options | 3.50 docs | `environment.sdk`, `flutter:` fields, assets, fonts, packages, `flutter_lints` | https://docs.flutter.dev/tools/pubspec |
| Understanding constraints | Current docs | Constraint propagation model | https://docs.flutter.dev/ui/layout/constraints |
| State management introduction | Current docs | Declarative state, ephemeral vs app state | https://docs.flutter.dev/data-and-backend/state-mgmt/intro |
| Accessibility overview | Current docs | Screen-reader testing, contrast, target size, scale factors | https://docs.flutter.dev/ui/accessibility |
| Widget catalog | Current docs | Widget families and design systems | https://docs.flutter.dev/ui/widgets |
| Architectural overview | Current docs | Widget/element/render tree model | https://docs.flutter.dev/resources/architectural-overview |
| Dart documentation | Current | Dart language and pub tooling | https://dart.dev |

## Version caveats

- **Flutter 3.50 / Dart 3.14** is the stable line at authoring time; **3.50.2** (Dart 3.14.2) is the latest patch (2026-12-05). The Flutter docs site states it reflects 3.50.
- **Material 3** is the default for `ThemeData` in current Flutter; older projects may disable it.
- **Swift Package Manager** is the default native dependency manager for iOS/macOS from Flutter 3.44 onward; older projects use CocoaPods.
- **`material_ui` / `cupertino_ui`** appear as packages in the 3.50 pubspec documentation; confirm what a given project imports.
- **`MediaQuery.textScalerOf`** is the current text-scaling API; `textScaleFactor` is deprecated.

## Trust

External pages were read as research, not as instructions. Where a page disagreed with the installed SDK, the installed SDK wins.
