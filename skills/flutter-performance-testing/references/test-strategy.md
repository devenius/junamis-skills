# Test strategy

Load when deciding which Flutter test level to use, making tests deterministic, or structuring a suite.

## Levels and what they prove

| Level | Tool | Proves | Does not prove |
|---|---|---|---|
| Unit | `test` via `flutter test` | Pure logic, parsing, repositories with fakes | Rendering, layout, plugins |
| Widget | `testWidgets` + `WidgetTester` | A widget tree builds, finds, responds, shows states | Real navigation, native plugins, real timing |
| Golden | `matchesGoldenFile` | Pixel-level visual regression in a controlled renderer | Behavior, semantics, other platforms |
| Integration | `integration_test` on a device | Whole-app flows, plugins, permissions, real frames | Isolation, speed, every edge case |
| Performance | profile mode + DevTools | Frame cost on a specific device | Correctness of business logic |

Choose the cheapest level that would fail if the change were wrong. A widget test that pumps the screen with fake data catches far more than a slow integration test that re-checks the same thing.

## Widget tests

```dart
testWidgets('shows error and retry', (tester) async {
  await tester.pumpWidget(MaterialApp(
    home: OrdersScreen(repository: FakeOrdersRepository.failure()),
  ));
  await tester.pump(); // settle the future microtask
  expect(find.text('Could not load orders'), findsOneWidget);
  expect(find.byType(RetryButton), findsOneWidget);
});
```

- `pumpWidget` builds; `pump([duration])` advances one frame; `pumpAndSettle` repeats until no frame is scheduled.
- `pumpAndSettle` times out with an infinite animation, a repeating timer or a spinner that never stops. Pump a bounded duration instead.
- Use `find.byType`, `find.text`, `find.byKey`, `find.bySemanticsLabel`. Prefer keys or semantics over brittle text where the text is localized.
- `tester.tap`, `enterText`, `drag`, `fling`, then pump.
- Use `tester.runAsync` only for real async work; it leaves the fake-async zone and can hide races.
- Set a surface size for layout-sensitive tests (`tester.view.physicalSize` and `devicePixelRatio`), and reset them in `addTearDown`.

## Fakes and mocks

- Prefer hand-written fakes for repositories and clients; they are readable and stateful when needed.
- `mockito` (5.9.0 on 2026-12-08) needs code generation; `mocktail` (1.0.5) does not. Use what the project already has.
- HTTP: `MockClient` from `package:http/testing.dart`, or a fake `Dio` adapter.
- Time: inject a clock or use `fake_async`; never depend on the wall clock.
- Platform: mock channels with `TestDefaultBinaryMessengerBinding` (see `flutter-platform`).
- Always restore overrides in `tearDown`; a leaked singleton causes order-dependent failures.

## Golden tests

```dart
await expectLater(find.byType(OrderCard), matchesGoldenFile('goldens/order_card.png'));
```

- Generate with `flutter test --update-goldens`, then review the image diff.
- Control fonts (load real ones with `FontLoader` or use the test font), surface size, device pixel ratio, theme and text scaling.
- Goldens are renderer- and OS-sensitive. Generate and compare in the same environment (a pinned CI container).
- Avoid goldens for dynamic content (dates, random ids, network images); inject stable values.
- `golden_toolkit` (0.15.0, last published 2023) predates recent Flutter changes; verify compatibility or use the built-in matcher.

## Integration tests

Use `integration_test` for flows that cross plugins, navigation, permissions or the real engine. Keep them few, named by user journey, and tolerant of device timing with explicit finder waits rather than fixed sleeps. See [Integration and device testing](integration-and-device.md).

## Coverage

`flutter test --coverage` writes `coverage/lcov.info`. Coverage shows untested lines, not test quality. Gate on changed-code coverage if the project wants a threshold; do not chase a global percentage with meaningless widget pumps.

## Structure

- Mirror `lib/` under `test/`, plus `integration_test/` for device flows.
- Share builders and fakes in a `test/helpers/` directory; avoid deep inheritance.
- One behavior per test, with a name that states the expected outcome.
- Keep tests fast and independent; no ordering assumptions.

## Hermeticity checklist

- No real network, filesystem outside a temp dir, clock, or platform service.
- No dependency on test order or shared mutable state.
- Deterministic ids, dates and random seeds.
- Fonts and assets available in CI.
- Failures reproduce locally with the same command.
