# Flutter performance and testing sources

## When to load this reference

Load when a claim depends on a Flutter version, a test API, a DevTools feature or a package version, or when recording dated evidence for a test or performance report.

## Verified facts and dates

Checked 2026-12-08.

| Fact | Source | Retrieved |
|---|---|---|
| Flutter stable is 3.50.2 with Dart 3.14.2, released 2026-12-05 | Flutter release manifest | 2026-12-08 |
| The documentation site reflects Flutter 3.50 | docs.flutter.dev page footers | 2026-12-08 |
| Integration tests run the real app on a device using `IntegrationTestWidgetsFlutterBinding`; `integration_test` ships with the SDK | docs.flutter.dev *Check app functionality with an integration test* (2026-09-29) | 2026-12-08 |
| Widget tests use `testWidgets`, `WidgetTester`, finders and matchers; `pump` advances a frame and `pumpAndSettle` repeats until settled | docs.flutter.dev *An introduction to widget testing* (2026-11-10) | 2026-12-08 |
| Flutter has debug, profile and release build modes; profile is for performance analysis and is not available on all targets | docs.flutter.dev *Flutter's build modes* (2026-05-05) | 2026-12-08 |
| Profiling requires a physical device in profile mode; DevTools shows UI and raster threads against the frame budget | docs.flutter.dev *Flutter performance profiling* (2026-11-20) | 2026-12-08 |
| The Performance view separates UI and raster work and exposes jank and shader-compilation frames | docs.flutter.dev *Use the Performance view* (2026-07-31) | 2026-12-08 |
| Frame timing and jank figures from an integration test are documented and version-dependent | docs.flutter.dev *Measure performance with an integration test* (2026-11-10) | 2026-12-08 |
| `mockito` 5.9.0, `mocktail` 1.0.5, `golden_toolkit` 0.15.0 (last published 2023-02-21) and `patrol` 4.12.0 | pub.dev package API | 2026-12-08 |

## Pages consulted

- https://storage.googleapis.com/flutter_infra_release/releases/releases_linux.json
- https://docs.flutter.dev/testing/integration-tests
- https://docs.flutter.dev/cookbook/testing/widget/introduction
- https://docs.flutter.dev/cookbook/testing/unit/introduction
- https://docs.flutter.dev/cookbook/testing/unit/mocking
- https://docs.flutter.dev/cookbook/testing/integration/profiling
- https://docs.flutter.dev/perf/ui-performance
- https://docs.flutter.dev/perf/best-practices
- https://docs.flutter.dev/perf/impeller
- https://docs.flutter.dev/tools/devtools/performance
- https://docs.flutter.dev/testing/build-modes
- https://pub.dev/api/packages/

## Cautions

- Frame budgets (about 16.7 ms at 60 Hz, 8.3 ms at 120 Hz) are device-refresh dependent; a measurement is only valid for the device, build mode and scenario recorded with it.
- DevTools APIs, integration-test reporting and golden rendering change between Flutter majors. Confirm against the installed SDK.
- `golden_toolkit` has not published since 2023; verify compatibility before adopting it.
- Emulator timing and debug builds are not performance evidence.
- The release manifest is authoritative for the SDK; the project may be on another version.

## Sources

All sources above were opened on 2026-12-08. The project's lockfile, device and CI environment override any general statement in this file.
