# Integration and device testing

Load when tests must run on a device or emulator, when plugins and permissions are involved, or when designing a CI device strategy.

## `flutter test` versus `integration_test`

| | `flutter test` | `flutter test integration_test` |
|---|---|---|
| Runs on | Host VM (Dart) | A connected device, emulator, desktop or browser |
| Speed | Fast | Slow: build, install, launch |
| Plugins | Mocked or unavailable | Real platform implementations |
| Frame timing | Fake async | Real engine frames |
| Best for | Unit, widget, golden | End-to-end flows, permissions, channels, smoke |

Add the SDK dependency:

```yaml
dev_dependencies:
  integration_test:
    sdk: flutter
```

## Writing an integration test

```dart
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:my_app/main.dart' as app;

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('login then open orders', (tester) async {
    app.main();
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('email')), 'test@example.com');
    await tester.enterText(find.byKey(const Key('password')), 'test-password');
    await tester.tap(find.byKey(const Key('sign-in')));
    await tester.pumpAndSettle();
    expect(find.text('Orders'), findsOneWidget);
  });
}
```

- Call `ensureInitialized()` once.
- Prefer a test entrypoint with fake servers or seeded data over production backends.
- Do not use production credentials or real customer data.
- Replace fixed `sleep`s with bounded polling on a finder.
- Reset app state between tests; a shared device keeps state.

## Running

```bash
flutter devices
flutter test integration_test -d <device-id>
flutter test integration_test/login_test.dart -d <device-id>
```

Desktop and web targets are supported with their own device ids; a web run needs a browser driver setup. Confirm the exact flags for the installed Flutter version with `flutter test --help`.

`flutter drive` with a driver script is the older approach; it still matters when you need to drive the app from outside or collect timeline data. `integration_test` is the current default for app-level tests.

## Performance from integration tests

The integration-test binding can collect frame timings while a scenario runs, and Flutter's *Measure performance with an integration test* page documents the current API and report format for the installed SDK. The shape is: drive a scenario (scroll, transition), record timings, write the report, then analyze it.

```bash
flutter drive --profile \
  --driver=test_driver/perf_driver.dart \
  --target=integration_test/perf_test.dart \
  -d <device-id>
```

The exact binding methods, driver file and report keys change between Flutter versions; copy them from the installed SDK docs rather than from memory. Treat the result as a distribution (p50/p90/p99 and jank count), not one number.

## Device and CI strategy

- **Local/emulator:** fast feedback for logic and navigation; emulators have unreliable frame timing and graphics, so not for performance claims.
- **Physical device:** required for camera, biometrics, notifications, secure storage, real frame timing and startup.
- **Device farm** (Firebase Test Lab, a vendor cloud): broad OS/device coverage for smoke tests; slower feedback and needs credentials.
- **Patrol** (4.12.0 on 2026-12-08) extends integration testing with native interactions such as permission dialogs; use it only if the project adopts it.

A practical split:

1. Every pull request: analyze, format check, unit, widget and golden tests on a pinned SDK.
2. Nightly or pre-release: integration smoke on one Android and one iOS device.
3. Pre-release: profile-mode trace of the critical journeys on a representative low-end device.
4. Before store submission: manual permission, deep-link and notification walkthrough (see `flutter-platform`).

## Flakiness control

- Wait on finders, not on time.
- Disable animations where the framework allows, or pump through them.
- Isolate each test's data and network.
- Retry at most once in CI and record retries; a test that needs retries is a bug to fix.
- Capture logs, screenshots and the device/OS version on failure.
- Pin the device image and Flutter version so a failure is reproducible.
