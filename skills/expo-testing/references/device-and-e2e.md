# Device and E2E

## When to load this reference

Load when setting up Jest/RNTL tests for Expo code, writing Maestro/Detox flows, deciding which checks need a device, or testing permissions, links, notifications and network faults.

## Test-layer boundaries

| Layer | Use for | Do not use for |
|---|---|---|
| Jest unit | Pure logic, formatting, reducers, validation | Rendering, native modules, routing |
| Jest + RNTL component | Visible rendering, interaction, loading/error states, accessibility labels | Native permission prompts, camera, push, OS link delivery |
| Expo Router testing | Route matching, params, navigation, initial URL | OS-level universal-link verification |
| Maestro/Detox E2E | Critical journeys on a built binary | Exhaustive form validation or every visual state |
| Manual device smoke | Hardware, permissions, push, clean-install links | Regression coverage that automation can provide |

Component tests run in Node and do not exercise iOS/Android native code. A green RNTL suite is not evidence that a native module, permission or notification works.

## Jest setup notes (SDK 58)

- `jest-expo` is the Expo preset; SDK 58 requires Jest 30, so update `jest` and `@types/jest` together.
- `@testing-library/react-native` replaces the deprecated `react-test-renderer`, which does not support React 19 and above.
- Add `jest` to `tsconfig.json` `types` when using TypeScript.
- `transformIgnorePatterns` must include the Expo/React Native packages the project uses; pnpm and Bun need their virtual-store prefixes.
- Put tests in `__tests__` or a separate directory, not inside the Expo Router `app/` directory.
- Expo Router testing requires `@testing-library/react-native` 14 or later and uses `expo-router/testing-library`.

```ts
// Conceptual: replace with the project's installed APIs.
await renderRouter(['index', 'orders/[id]'], { initialUrl: '/orders/42' });
expect(screen).toHavePathname('/orders/42');
```

## Maestro flows

- Put flows in `.maestro/*.yml`; set `appId` to `android.package` or `ios.bundleIdentifier`.
- Start with `launchApp`, assert visible text or an accessibility label, and use stable selectors.
- A minimal flow: `launchApp` → `assertVisible` → `tapOn` → `assertVisible`.
- Prefer user-visible text and accessibility identifiers over coordinates or sleeps.
- Use a dedicated E2E build profile: Android APK; iOS simulator app; no production credentials.
- In Expo Workflows, `.eas/workflows/*.yml` can build with the `e2e-test` profile and run `type: maestro` with `flow_path`.
- Run flows locally with `maestro test .maestro/<flow>.yml` when the binary and emulator/simulator are available.

## Journey selection

Keep E2E for journeys whose failure blocks release:

- sign-in, session restore and sign-out;
- the primary task (order, booking, message, payment in sandbox);
- permission-dependent feature with grant and denial;
- deep link or notification tap that opens a protected destination;
- upgrade or update smoke where the binary/runtime is the risk.

Create users and data through an API/seed, one session per role, unique data per run, and reset app state between flows.

## Permission recipes

1. Install clean or reset the app's permissions.
2. Launch the flow that requests the permission.
3. Assert the rationale and the system prompt appears (device).
4. Choose allow; assert the feature works and the prompt does not repeat.
5. Reset; choose deny; assert degraded state and recovery.
6. Choose deny twice/permanent denial where the OS supports it; assert the settings path.
7. For biometrics, test enrollment change and cancellation on a real device.

## Link and notification recipes

- **Cold start:** terminate the app, deliver the link/tap, assert the destination after auth readiness.
- **Warm start:** app backgrounded on another screen, deliver, assert one navigation.
- **Logged out:** deliver a protected destination, assert sign-in then the intended route.
- **Malformed/expired:** assert a safe fallback, no crash and no token consumption.
- **Universal link:** test on a clean install with verification succeeding and failing.
- **Notification:** test foreground receipt, background tap and terminated tap; assert no duplicate routing.
- **Duplicate delivery:** send the same event twice and assert idempotent handling.

## Network-fault recipes

Use the platform network conditioner or a proxy rather than ad-hoc code:

- offline launch with a warm cache;
- airplane mode during a mutation;
- high latency and packet loss;
- captive portal (connected but no internet);
- timeout and 5xx from a controlled stub;
- reconnect mid-mutation and app kill during replay;
- expired session with queued writes.

Record what was injected and what the app did; do not claim offline safety from a single happy-path run.

## Flake control

- Wait on visible state, not fixed sleeps.
- Use accessibility labels/test ids that are stable and owned by the app.
- Reset permissions, keychain and app data; use unique accounts.
- Do not share a mutable account across parallel workers.
- Capture a screenshot/video/log on failure with synthetic data only.
- Quarantine only with an owner, reason and expiry.

## Sources

- Expo, *Unit testing with Jest* (updated 2026-11-30; SDK 58 requires Jest 30; RNTL replaces react-test-renderer), https://docs.expo.dev/develop/unit-testing/ — accessed 2026-12-08.
- Expo, *Testing configuration for Expo Router* (updated 2026-10-16; `renderRouter`, `initialUrl`, RNTL 14+), https://docs.expo.dev/router/reference/testing/ — accessed 2026-12-08.
- Expo, *Run E2E tests on Expo Workflows with Maestro* (updated 2026-11-18), https://docs.expo.dev/eas/workflows/examples/e2e-tests/ — accessed 2026-12-08.
- React Native, *Testing overview* (RN 0.88; unit, component and E2E; updated 2026-10-27), https://reactnative.dev/docs/testing-overview — accessed 2026-12-08.
- React Native, *Networking* (RN 0.88; platform network behaviour; updated 2026-11-12), https://reactnative.dev/docs/network — accessed 2026-12-08.
