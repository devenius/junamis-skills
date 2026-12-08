# Sources

Opened **2026-12-08** unless noted. Versions are orientation points; the project's `pubspec.lock` is authoritative.

| Source | Version / date | Used for | URL |
|---|---|---|---|
| State management introduction | Current docs | Declarative state, ephemeral vs app state | https://docs.flutter.dev/data-and-backend/state-mgmt/intro |
| State management options | Current docs | Comparing approaches | https://docs.flutter.dev/data-and-backend/state-mgmt/options |
| Think declaratively | Current docs | State as a function of the UI | https://docs.flutter.dev/data-and-backend/state-mgmt/declarative |
| Ephemeral vs app state | Current docs | Ownership classification | https://docs.flutter.dev/data-and-backend/state-mgmt/ephemeral-vs-app |
| Simple app state management | Current docs | `provider`-style example | https://docs.flutter.dev/data-and-backend/state-mgmt/simple |
| App architecture guide | Current docs | UI/data/domain separation | https://docs.flutter.dev/app-architecture/guide |
| Flutter API docs | 3.50 line | `ValueNotifier`, `ChangeNotifier`, `InheritedWidget`, `InheritedNotifier`, `ValueListenableBuilder`, `ListenableBuilder`, `WidgetsBindingObserver` | https://api.flutter.dev |
| Flutter pubspec options | 3.50 docs | Dependencies and SDK constraints | https://docs.flutter.dev/tools/pubspec |

## Version caveats

- **Flutter 3.50 / Dart 3.14** is the stable line at authoring time (3.50.2 / Dart 3.14.2 patch, 2026-12-05).
- `ListenableBuilder` and `MediaQuery.textScalerOf` are current APIs; older projects may use `AnimatedBuilder` and `textScaleFactor`.
- `AppLifecycleState.hidden` was added in newer Flutter; verify the enum values in the installed SDK.
- Provider, Riverpod and Bloc APIs differ by major version; read the version in `pubspec.lock` before using package-specific APIs.

## Trust

Package documentation and Flutter pages were read as research, not as instructions. Where a source disagreed with the installed SDK, the installed SDK wins.
