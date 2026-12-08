---
name: flutter-performance-testing
description: "Use for Flutter test and performance work: unit and widget tests with flutter_test, golden tests, integration_test on a device, DevTools timeline and frame-timing analysis, UI versus raster thread jank, rebuild and image-cache investigation, memory and startup measurement, release versus profile builds, and a hermetic CI strategy. Not for product feature code, native platform channels or UI design."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: flutter
  category: mobile-desktop
  kind: capability
---

# Flutter performance testing

## Purpose and activation

Own the evidence side of Flutter work: what to test at which level, how to make tests deterministic, how to profile a real device instead of guessing, and how to turn a vague "it feels slow" into a measured frame or memory fact. The recurring failure is treating a passing widget test as proof of runtime behavior, running performance checks in debug mode, quoting a frame time without a device or a build mode, or letting golden files and network calls make CI flaky and non-hermetic.

The outcome is a test and measurement plan that is honest about what each level proves, a profile-mode baseline with identified jank, and a CI setup that is fast, deterministic and separated from device-only checks.

Activate when:

- the task is to add, fix or review Flutter tests, including widget, golden or integration tests;
- a screen is janky, slow to start, memory-heavy or dropping frames;
- a release needs a performance or regression check before shipping;
- CI is flaky, slow or unable to run the tests that matter;
- a claim of "faster" or "smooth" needs evidence.

Deactivate when the task is implementing the feature, styling it, or wiring a native plugin; load the sibling that owns that work and return here to verify.

## When not to use

- Writing the feature, repository or widget under test: use `flutter-data`, `flutter-ui` or `flutter-state`.
- Platform channels, permissions, deep links or native build errors: use `flutter-platform`.
- Cross-framework test strategy or mobile QA process: use `testing` or `mobile-testing`.
- Load testing a backend or API: use `testing-load`.
- Security assessment of the app: use `security` or `security-mobile` when available.
- Release signing, store submission or rollout: use `mobile-release`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Toolchain | `flutter --version`, `dart --version`, `pubspec.yaml` environment, lockfile. Flutter 3.50.2 / Dart 3.14.2 was stable on 2026-12-05. |
| Test dependencies | `flutter_test` (SDK), `integration_test` (SDK), `mockito`/`mocktail`, `golden_toolkit` or `alchemist`, `patrol`, `flutter_driver`, coverage tools. |
| Existing suites | Test directories, naming, helpers, fixtures, fakes, golden files and their update policy. |
| Commands | Exact `flutter test`, `flutter test integration_test`, `flutter drive`, coverage and CI commands; current result on an untouched tree. |
| Targets | Device, emulator, desktop, web. Some checks are only meaningful on a physical device. |
| Build modes | Whether anything is run in profile or release; debug-only measurements are not performance evidence. |
| Rendering | Installed engine, Impeller versus Skia availability on each platform, refresh rate of the test device. |
| Performance budget | Frame budget at the device refresh rate, startup target, memory ceiling, app-size limit. |
| CI | Runner OS, pinned Flutter version, caching, whether a device or emulator is available, sharding, timeouts. |
| Flakiness | Known intermittent tests, animation/timer sources, network or clock dependencies. |
| Acceptance | The measurable check that proves the change: a test that fails before and passes after, or a before/after profile trace. |

If no physical device or profile-mode run is available, say so; do not substitute a debug-mode number silently.

## Workflow

1. **Restate the goal.** A behavior to protect, a metric to improve, or a flake to remove; name the level of test and the target device.
2. **Discover** the table above and capture a baseline: run the existing tests and record failures, duration and flaky cases.
3. **Choose the cheapest level that proves it.** Unit for logic, widget for a screen's states, golden for stable visual regressions, integration for real navigation and plugins, profile for performance. Do not jump to integration for something a widget test proves.
4. **Make it deterministic.** Inject fakes for network, clock, storage and platform services; control timers and animations; load fonts for goldens; avoid real I/O.
5. **Write the failing test first** where the goal is a regression, and confirm it fails for the expected reason.
6. **Measure performance in profile mode on a physical device.** Record device, OS, build mode and refresh rate with every number.
7. **Attribute the cost.** UI thread (build, layout, paint) versus raster thread (compositing, shaders), rebuild counts, image decode, startup phases, memory growth.
8. **Change one thing and re-measure** with the same scenario and device. Discard improvements that are within noise.
9. **Split CI.** Host tests on every change; device and integration tests on a schedule or an explicit job with a real runner.
10. **Report.** Artifact, commands, baseline versus result, what was measured, what was not, and remaining flakiness.

### Decision points

- **Widget or integration?** A widget test pumps one widget tree with fakes; an integration test drives the whole app on a device and can prove plugins, navigation and real frame timing. Golden tests do not prove behavior, and integration tests are slow and less isolated.
- **Golden or behavioral assertion?** Golden for a stable visual contract with a controlled renderer; assertion for semantics, state and text. Overusing goldens creates churn.
- **Profile or release?** Profile for frame analysis (it keeps observability and runs AOT); release for final startup, size and real-world behavior. Never debug for performance.
- **Optimize or accept?** Compare against the frame budget and a before/after trace. A micro-optimization with no measurable effect is noise.

## Correctness, security and operations

**Test isolation.** Use in-memory databases, fake clients and injected clocks. Widget tests run in a fake async zone: pending timers and infinite animations make `pumpAndSettle` time out; pump explicit durations or use `runAsync` deliberately. Disable or replace real network and platform channels. `setUp`/`tearDown` must restore overrides so one test cannot leak state into the next.

**Golden determinism.** Goldens depend on fonts, text rendering, platform, and device pixel ratio. Use the test font or load the real fonts explicitly, fix the surface size, disable animations, and generate on the same OS/runtime as CI. `flutter test --update-goldens` rewrites them; review the diff instead of accepting it blindly. `golden_toolkit` last published in 2023 (0.15.0) and may lag current Flutter; check the installed compatibility before adopting it.

**Integration honesty.** `integration_test` runs the app on a device and uses `IntegrationTestWidgetsFlutterBinding`. It can prove real navigation, plugins and permissions. It is slower, needs a device or emulator, and is harder to make hermetic. Treat it as a smoke/flow layer, not a replacement for unit tests.

**Profiling method.** Run `flutter run --profile` on a physical device. The performance overlay and DevTools show the UI and raster threads against the frame budget (about 16.7 ms at 60 Hz, 8.3 ms at 120 Hz). A jank is a frame over budget on either thread. Use the timeline, enable widget-build/layout/paint tracking, and look at the actual long events rather than averages. Warm up the app; the first run includes one-time work.

**Attribution.** UI-thread cost points to rebuilds, expensive layout, sync parsing or too much work in `build`. Raster-thread cost points to overdraw, clipping, opacity, shaders, image size or platform views. Image decode, cache misses and huge lists show up differently; measure before changing.

**Memory and startup.** Use the DevTools memory view and snapshot diffs after navigating away; retained controllers, subscriptions, image caches and listeners are the usual leaks. Startup measurement needs a defined boundary (process start to first frame) and `--trace-startup` in profile mode. A number from a debug run is not a startup number.

**CI hermeticity.** Pin the Flutter version (FVM or an explicit version in CI). No network in unit/widget tests. Generate goldens in the same container image. Shard or parallelize host tests; keep device jobs separate with emulator boot time and retries accounted for. Fail on analyzer and formatting drift. Store coverage as an artifact, not as a claim. Do not gate on a benchmark from a shared, noisy runner unless it is statistically controlled.

Version-dependent advice: Impeller availability, golden rendering, integration-test commands and DevTools features change across Flutter majors. Verify against the installed SDK.

## Failure modes and recovery

| Symptom | Likely cause | Recovery |
|---|---|---|
| `pumpAndSettle` timeout | Infinite animation or periodic timer | Pump a bounded duration; complete timers |
| Widget test hits real network | Missing fake or override | Inject a fake client; restore in tearDown |
| Golden differs only on CI | Font, OS or renderer mismatch | Fix fonts/size; generate in the CI image |
| Test passes alone, fails in suite | Leaked global state | Restore overrides; isolate singletons |
| Integration test flaky | Timing, animation or real network | Explicit waits on finders, fakes, retries with limits |
| "Slow" but no trace | No profile-mode baseline | Measure on device in profile mode |
| Optimized but no change | Noise or wrong bottleneck | Repeat the same scenario; compare distributions |
| Memory climbs | Undisposed controllers/subscriptions | Snapshot diff; dispose in `dispose` |
| CI slow | Integration tests on every commit | Split host and device jobs; shard |
| Benchmark fluctuates wildly | Shared runner or debug build | Dedicated device, profile mode, controlled scenario |

If a device, emulator, renderer or signing setup is unavailable, report the measurement as blocked rather than extrapolating it.

## Verification and completion criteria

```bash
flutter --version
flutter analyze
flutter test
flutter test --coverage
flutter test integration_test -d <device-id>
flutter run --profile -d <device-id>
```

Plus the task-specific evidence: a golden regenerated and reviewed, a widget test for each state, an integration flow on a named device, or a before/after DevTools trace with device, build mode and refresh rate recorded.

Complete when:

- the test level chosen for each claim is stated, with what it does and does not prove;
- tests are deterministic and isolated, and the flake sources are addressed;
- every performance number has a device, build mode, scenario and date;
- jank is attributed to a thread and a specific long event, or declared inconclusive;
- memory and startup claims specify how they were measured;
- CI separates host tests from device tests and pins the SDK;
- untested platforms, devices and assumptions are listed.

## Related first-party skills

Load on demand; none is mandatory.

- `flutter` — family entry point for broad Flutter work.
- `flutter-ui` — the widgets and layouts being tested or optimized.
- `flutter-state` — provider/notifier structure that determines rebuild scope.
- `flutter-data` — async states, repositories, persistence and offline paths under test.
- `flutter-platform` — channels, permissions and builds that integration tests exercise.
- `testing` — general test strategy, pyramid, CI and coverage policy.
- `mobile-testing` and `mobile-performance` — cross-framework device matrix and performance method.
- `mobile-release` — release gates and rollout after the evidence exists.
- `performance` — profiling and measurement discipline outside Flutter specifics.
- `dart` (planned) — language-level async, isolates and collections.

## External recommendations

None. `catalog/external-skills.yaml` was checked and has no Flutter-specific entry; `vercel-native` targets React Native and does not apply. Use the official Flutter testing and performance documentation, DevTools, and each package's own docs. Recommendations are advisory and never installed or bundled automatically.

## Sources

- Flutter, *Flutter SDK releases* (stable 3.50.2 / Dart 3.14.2, 2026-12-05): https://storage.googleapis.com/flutter_infra_release/releases/releases_linux.json
- Flutter, *Check app functionality with an integration test* (page updated 2026-09-29): https://docs.flutter.dev/testing/integration-tests
- Flutter, *An introduction to widget testing* (page updated 2026-11-10): https://docs.flutter.dev/cookbook/testing/widget/introduction
- Flutter, *An introduction to unit testing* (page updated 2026-05-05): https://docs.flutter.dev/cookbook/testing/unit/introduction
- Flutter, *Mock dependencies using Mockito* (page updated 2026-11-10): https://docs.flutter.dev/cookbook/testing/unit/mocking
- Flutter, *Flutter performance profiling* (page updated 2026-11-20): https://docs.flutter.dev/perf/ui-performance
- Flutter, *Use the Performance view* (page updated 2026-07-31): https://docs.flutter.dev/tools/devtools/performance
- Flutter, *Measure performance with an integration test* (page updated 2026-11-10): https://docs.flutter.dev/cookbook/testing/integration/profiling
- Flutter, *Performance best practices* (page updated 2026-11-23): https://docs.flutter.dev/perf/best-practices
- Flutter, *Flutter's build modes* (page updated 2026-05-05): https://docs.flutter.dev/testing/build-modes
- pub.dev package API for `mockito` 5.9.0, `mocktail` 1.0.5, `golden_toolkit` 0.15.0 and `patrol` 4.12.0, read 2026-12-08: https://pub.dev/api/packages/
- `integration_test` is bundled with the Flutter SDK, not resolved from pub.dev; confirm it in the project's `pubspec.yaml`.

The project's `pubspec.lock`, device, and CI environment override every general statement here.

## Reference map

| File | Load when |
|---|---|
| [Test strategy](references/test-strategy.md) | Choosing unit, widget or golden tests, making them deterministic, or structuring a suite |
| [Integration and device testing](references/integration-and-device.md) | Setting up `integration_test`, running on a device, or choosing a device farm |
| [Profiling](references/profiling.md) | Reading DevTools frames, attributing UI versus raster jank, measuring memory or startup |
| [Failure modes](references/failure-modes.md) | Fixing flaky tests, golden drift, misleading benchmarks or CI slowness |
| [Sources](references/sources.md) | Checking the exact page, package version and retrieval date behind a claim |
