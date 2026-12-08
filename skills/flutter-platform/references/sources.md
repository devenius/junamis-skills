# Flutter platform sources

## When to load this reference

Load when a claim depends on a Flutter version, a plugin API, a native platform requirement or a build behavior, or when recording dated evidence for a platform change.

## Verified facts and dates

Checked 2026-12-08.

| Fact | Source | Retrieved |
|---|---|---|
| Flutter stable is 3.50.2 with Dart 3.14.2, released 2026-12-05 | Flutter release manifest | 2026-12-08 |
| The documentation site reflects Flutter 3.50 | docs.flutter.dev page footers | 2026-12-08 |
| Platform channels use `MethodChannel`, `EventChannel` and `BasicMessageChannel`; the standard codec supports primitives, lists and maps; codecs convert messages between Dart and platform types | docs.flutter.dev *Write platform-specific code with platform channels* (2026-11-23) | 2026-12-08 |
| Handlers must reply exactly once with success, error or notImplemented; the handler runs on the platform thread | Same page | 2026-12-08 |
| Plugin packages use the federated model with an app-facing package, platform interface and implementations | docs.flutter.dev *Developing packages & plugins* (2026-11-23) | 2026-12-08 |
| Deep linking covers framework and plugin mechanisms, including migration from plugin-based delivery | docs.flutter.dev *Deep linking* (2026-11-23) | 2026-12-08 |
| Impeller is the rendering engine with per-platform availability that must be checked | docs.flutter.dev *Impeller rendering engine* (2026-08-21) | 2026-12-08 |
| `permission_handler` 13.1.1, `flutter_secure_storage` 11.2.0, `path_provider` 2.1.6, `app_links` 7.2.2, `flutter_local_notifications` 23.0.4, `package_info_plus` 10.2.2, `device_info_plus` 13.3.0 | pub.dev package API | 2026-12-08 |

## Pages consulted

- https://storage.googleapis.com/flutter_infra_release/releases/releases_linux.json
- https://docs.flutter.dev/platform-integration/platform-channels
- https://docs.flutter.dev/packages-and-plugins/developing-packages
- https://docs.flutter.dev/ui/navigation/deep-linking
- https://docs.flutter.dev/reference/supported-platforms
- https://docs.flutter.dev/perf/impeller
- https://docs.flutter.dev/testing/plugins-in-tests
- https://pub.dev/api/packages/

## Cautions

- Plugin APIs and native requirements change across majors. Read the installed package's changelog before quoting a method or option.
- Flutter's iOS dependency manager, Android Gradle integration and embedding APIs have changed across recent releases. Discover from the project's own files.
- Permission behavior depends on the OS version and `targetSdk`/deployment target, not only the plugin.
- The release manifest is authoritative for the SDK; the project may be on another version.
- Vendor docs (Apple developer documentation, Android developer documentation) are authoritative for platform policy and should be checked for the specific OS level.

## Sources

All sources above were opened on 2026-12-08. The project's lockfile, Gradle files, Xcode project and installed plugins override any general statement in this file.
