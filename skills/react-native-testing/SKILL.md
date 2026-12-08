---
name: react-native-testing
description: "Use for React Native test work that spans the native seam: choosing between logic, hook, component and screen layers, configuring Jest (or Vitest) with the React Native preset, writing React Native Testing Library queries and accessibility assertions, mocking native modules, permissions, navigation, safe area, gesture handler and storage, adding Detox or Maestro E2E flows, and verifying iOS/Android debug and release builds. It proves which layer backs which claim and keeps at least one real-device check for hardware behavior; it does not replace general test strategy or diagnose performance."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: react-native
  category: mobile-desktop
  kind: capability
---

# React Native testing

## Purpose and activation

Own the React Native-specific evidence for a change: what runs in Node with native modules mocked, what needs a real navigation container, what needs an emulator or simulator, and what only a physical device can prove. The recurring problem is the native seam: most component tests run in Node, while the failures users see often live in the real native build.

Activate when:

- a screen uses React Navigation and a native permission module and needs tests;
- Jest fails with "NativeModule is null" after adding a library;
- an E2E flow for login, deep links or push needs to be written;
- a release build with Hermes and minification must be smoke-tested;
- RNTL queries are brittle and break on every refactor;
- accessibility semantics need assertions.

## When not to use

- Designing the overall test pyramid for the product: use `testing`; this skill implements the RN layers.
- Diagnosing why the app is slow: use `react-native-performance`; a test can guard a budget but cannot diagnose it.
- Testing a Node/backend API with no native runtime: use backend and `testing` skills.
- Navigation structure itself is the question: use `react-native-navigation`.
- UI semantics being asserted are the question: use `react-native-ui`.
- Native module implementation or permission wiring: use `react-native-native-modules`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | `react-native`, `react`, `jest` or `vitest`, `@testing-library/react-native`, `@react-native/babel-preset`, `detox`, Maestro CLI, `@testing-library/jest-native` (if used) |
| Runner | Jest config/preset, setup files, transform, `testEnvironment`, moduleNameMapper, fake timers |
| Mocks | Existing `__mocks__`, jest setup mocks, MSW or a test server, native module stubs |
| Navigation | React Navigation version and container, linking config, auth gate, deep-link scheme |
| E2E | Detox config and devices, or Maestro flows and `appId`; CI emulator/simulator images |
| Build | iOS scheme/workspace, Android variant, Hermes enabled, R8/ProGuard, New Architecture flag |
| Environment | Node, Xcode, Android SDK/JDK, Gradle, CocoaPods versions pinned in CI |
| Acceptance | Which claim must be proven, at which layer, on which device |

If the runner or E2E tooling is unknown, inspect the repo before proposing a setup.

## Workflow

1. **Map the risk to a layer.** Decide whether the claim is logic, rendering, navigation, native integration or a full user flow. Never automate a native permission claim only in Jest.
2. **Read the existing setup.** Runner, preset, setup files, mocks, E2E tooling, CI commands and known flaky tests. Reuse conventions.
3. **Write the failing test at the lowest useful layer.** Screen bug: RNTL with a real navigation container. Native module: a contract test plus a device smoke. Flow: one E2E path.
4. **Control the environment.** Fixed fixtures, seeded API, deterministic time, mocked permissions, reset storage/keychain, stable selectors.
5. **Assert user-visible behavior and accessibility.** Prefer role/label/state over internal props. Include the negative path: denied permission, expired session, offline, malformed link.
6. **Run the native build.** Type-check/lint, unit/component tests, then iOS and Android builds. Add E2E on at least one simulator and a physical-device smoke for hardware/permissions.
7. **Stabilize and capture evidence.** Remove sleeps, fix isolation, record commands and artifacts. Track flake rate instead of hiding it with retries.
8. **Report.** State layer, environment, exact commands/results, what remains unverified, and whether the artifact is debug or release.

Depth is in `references/layer-matrix.md`, `references/rntl-patterns.md`, `references/e2e-ci.md` and `references/failure-modes.md`.

## Correctness, security and operations

**Layers prove different claims.** A Node component test cannot prove native code, camera, biometrics, push delivery, Bluetooth or real performance. Say explicitly which layer backs each claim.

**Version alignment.** React Native, React, the Jest preset and RNTL must be compatible. RN 0.88 pairs with React 19.3; RNTL 14.x adds RN 0.88 support. A mismatched preset or RNTL version produces misleading failures. Read the lockfile and each library's compatibility table.

**Mock only the seam.** Mock native modules, permissions, device APIs, navigation, safe-area insets, gesture handler, Reanimated, image components and storage at documented boundaries. Do not mock the component under test or its data hook.

**Accessibility assertions are behavior.** Query by role and accessible name, assert `disabled`, `checked`, `expanded`, `busy`, value and live-region state. These are what screen-reader users experience and they survive refactors better than snapshots.

**E2E choice.** Detox gives gray-box synchronization with the app; Maestro gives framework-agnostic YAML flows and broad platform reach. Choose by stack and CI, not preference. Pin CLI versions.

**Security.** Screenshots, videos and logs can capture tokens, customer data and PII. Use synthetic fixtures, redact, restrict retention, and treat a leaked artifact as an incident.

**Operations.** A green suite is not release authorization. Production signing, submission and rollout remain owner actions.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Over-mocking | Mocking the component or its data hook proves nothing. Mock only native/network boundaries. |
| NativeModule null | Missing Jest mock or a real module imported in Node. Mock the seam; keep a native/device test for behavior. |
| Snapshots as truth | Large snapshots pass while accessibility and behavior regress. Assert semantics and interactions. |
| Brittle selectors | Test IDs tied to layout or localized text. Prefer roles and labels users rely on. |
| Missing navigation context | `useNavigation` crashes in isolation. Render inside a real container or a typed wrapper. |
| Timer/async flake | Arbitrary sleeps and unawaited updates. Use `waitFor`/`findBy` and fake timers deliberately. |
| State leakage | AsyncStorage, keychain, permissions or query cache persists between tests. Reset in setup/teardown. |
| Simulator-only claim | Camera, biometrics, Bluetooth, push and performance are not proven in a simulator. State the limitation. |
| Debug-only verification | Release differs by minification/Hermes/config. Smoke the release artifact. |
| CI drift | Local tests use a different Node/Xcode/Gradle/emulator. Pin and document the toolchain. |
| Secret/PII in artifacts | Screenshots/videos/logs capture tokens or customer data. Use synthetic data, redact, restrict retention. |
| Retry-to-green | Re-running flaky tests hides races. Diagnose, fix, or quarantine with owner and expiry. |

When a device or build is unavailable, report the blocker and the highest layer you actually verified.

## Verification and completion criteria

Record exact commands and their output. Typical evidence, adjusted to the project:

```bash
npx tsc --noEmit
npx eslint .
npx jest --ci                      # or: npx vitest run
npx detox test --configuration ios.sim.release
maestro test .maestro/login.yaml
npx react-native run-android --mode release     # native build smoke
```

Complete when:

- each claim is mapped to the layer that proves it;
- RNTL tests query by role/label and cover a negative path;
- native mocks are minimal and their limits are stated;
- the iOS and Android builds compile (debug and, where relevant, release);
- E2E runs on at least one simulator and hardware behavior has a device smoke or an explicit gap;
- the suite is deterministic and artifacts are captured and sanitized;
- unverified OS versions, devices and store builds are listed;
- no test, build or device result is claimed unless it was run.

## Related first-party skills

Load on demand; none is mandatory. If a named skill is absent, apply this skill's method and record the gap.

- `react-native` — parent framework, version and architecture context.
- `react-native-navigation` — navigation and link behavior under test.
- `react-native-ui` — accessibility semantics tests should assert.
- `react-native-native-modules` — native contract and permission behavior needing device coverage.
- `react-native-performance` — performance measurement, not test assertions.
- `testing` — strategy, pyramid and evidence standards.
- `mobile` and `mobile-testing` — device matrix, network faults and E2E risk selection.
- `expo-testing` and `expo` — development clients and Expo Go limits when Expo is detected.
- `jest-tests` (planned) — generic Jest configuration when the question is not RN-specific.
- `typescript` — typed test fixtures and props.
- `security-secrets` — artifact leakage and credential handling.

## External recommendations

None. The catalog lists no verified external recommendation for this skill, so nothing is proposed, installed or bundled. First-party fallback: this skill and the official RN, RNTL, Jest, Detox and Maestro documentation cited below.

## Sources

Versions checked 2026-12-08; the project's installed versions remain authoritative.

- React Native 0.88.1 (2026-10-27) with React 19.3.0. `https://reactnative.dev/releases/overview`.
- React Native, *Testing Overview* (0.88, updated 2026-10-27): layers, component-test limits, RNTL, Detox/Appium/Maestro. `https://reactnative.dev/docs/testing-overview`.
- React Native Testing Library 14.1.1 (published 2026-12-01); 14.1.0 added RN 0.88 / React 19.3 support. `https://github.com/callstack/react-native-testing-library/releases`, `https://oss.callstack.com/react-native-testing-library`.
- Jest 30.5.2 (2026-09-18). `https://jestjs.io/`, `https://jestjs.io/docs/tutorial-react-native`.
- Detox 20.51.4 stable (published 2026-06-16); 21.x in release candidate. `https://github.com/wix/Detox`, `https://wix.github.io/Detox/`.
- Maestro CLI 2.13.0 (2026-11-27). `https://maestro.mobile.dev/`, `https://github.com/mobile-dev-inc/Maestro`.

See `references/sources.md` for the full dated table.

## Reference map

| File | Load when |
|---|---|
| [Layer matrix](references/layer-matrix.md) | Deciding which claim belongs at which test layer and where to mock |
| [RNTL patterns](references/rntl-patterns.md) | Writing queries, user events, navigation wrappers and accessibility assertions |
| [E2E and CI](references/e2e-ci.md) | Choosing Detox or Maestro, device matrix, artifacts and flake control |
| [Failure modes](references/failure-modes.md) | Null modules, flake, false-green and leakage diagnostics |
| [Sources](references/sources.md) | Checking the exact version, URL and retrieval date behind a claim |
