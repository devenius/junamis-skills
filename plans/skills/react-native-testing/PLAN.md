---
id: react-native-testing
status: planned
kind: capability
category: mobile-desktop
family: react-native
title: "component, native build and device tests"
updated: 2026-12-07
---

# `react-native-testing` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns React Native-specific evidence: Jest with React Native preset, React Native Testing Library queries and accessibility assertions, mocking native modules and navigation, integration tests against a controlled API, Detox/Maestro E2E on simulator/emulator/device, native build verification and release-build smoke tests. It does not own general test strategy (`testing`), business-flow risk selection (`mobile-testing`) or performance profiling (`react-native-performance`).

The distinctive problem is the native seam: most component tests run in Node with native modules mocked, while the failures users see often live in the real native build. The capability must be explicit about which layer proves which claim.

## Activation boundary

- Positive: "Write tests for a screen that uses React Navigation and a native permission module."
- Positive: "Our Jest tests fail with 'NativeModule is null'."
- Positive: "We need an E2E test for login and push-notification deep links."
- Positive: "Verify the release build still works with Hermes and minification."
- Positive: "Our RNTL queries are brittle and break on every refactor."
- Negative: "Design the overall test pyramid for the product." Use `testing`; this capability implements the RN layers.
- Negative: "Why is the app slow?" Use `react-native-performance`.
- Negative: "Test our Node API." Use backend/testing skills; no native runtime.

## Topics to author

- Layer selection: pure logic, hooks, component/RNTL, screen integration with a navigation container, E2E, and native build/device smoke. Choose the cheapest layer that can fail for the right reason.
- Jest setup: React Native preset/transform config, module resolution, setup files, fake timers, `act`, asynchronous utilities and isolation. Version compatibility with React and the RN preset matters.
- React Native Testing Library: query by role/label/text/placeholder, `userEvent` versus `fireEvent`, accessibility state assertions, `waitFor` semantics, and avoiding snapshots as the primary contract.
- Mocking the native seam: native modules, permissions, device APIs, navigation, safe-area insets, gesture handler, Reanimated, image components and storage. Mock at documented boundaries; keep at least one real-device check for hardware behavior.
- Navigation tests: render with a real navigation container and initial route, assert the destination and params, test auth gates and link parsing separately.
- API integration: MSW or a controlled test server, deterministic fixtures, auth token stubs, error/timeout cases and no production endpoints.
- E2E: Detox synchronization and matchers, or Maestro YAML flows; launch args, deep links, permissions, biometrics mocks, push payloads and screenshots. Choose based on stack/CI, not preference alone.
- Native build verification: iOS/Android debug and release builds, Hermes enabled/disabled as configured, ProGuard/R8, new-architecture flags and native dependency linking. A JS test cannot prove the app compiles.
- Release-build smoke: install the actual release candidate, verify startup, navigation, API host, deep links, permissions and crash-free basic flows.
- Device/environment: simulator versus physical device, OS versions, screen sizes, locale, theme, font scale and network conditions.
- CI: caching CocoaPods/Gradle, emulator snapshots, parallel shards, artifact capture (logs, screenshots, video) and secret isolation.
- Flake control: wait for user-visible state, stable accessibility selectors, reset app state, quarantine with owner/expiry and never "retry until green".

## Likely workflow

1. **Map the risk to a layer.** Decide whether the claim is logic, rendering, navigation, native integration or a full user flow. Do not automate a native permission claim only in Jest.
2. **Read the existing setup.** Test runner, preset, setup files, mocks, E2E tooling, CI commands and known flaky tests. Reuse the project's conventions.
3. **Write the failing test at the lowest useful layer.** For a screen bug, RNTL with a real navigation container; for a native module, a contract test plus a device smoke; for a flow, one E2E path.
4. **Control the environment.** Fixed fixtures, seeded API, deterministic time, mocked permissions, reset storage/keychain and stable selectors.
5. **Assert user-visible behavior and accessibility.** Prefer role/label/state over internal props. Include the negative path: denied permission, expired session, offline, malformed link.
6. **Run the native build.** Type-check/lint, unit/component tests, then iOS and Android builds. Add E2E on at least one simulator and a physical-device smoke for hardware/permissions.
7. **Stabilize and capture evidence.** Remove sleeps, fix isolation, record commands and artifacts. Track flake rate rather than hiding it with retries.
8. **Report.** State layer, environment, exact commands/results, what remains unverified (other OS versions, real push, store build) and whether the build is a debug or release artifact.

## Failure modes and safety

- **Over-mocking.** Mocking the component under test or its data hook proves nothing. Mock only the native/network boundary.
- **NativeModule null.** A missing Jest mock or a real module imported in a Node test. Mock the seam and keep a native build/device test for behavior.
- **Snapshots as truth.** Large snapshots pass while accessibility and behavior regress. Assert semantics and interactions.
- **Brittle selectors.** Test IDs tied to layout or text that changes with localization. Prefer accessible roles/labels that users rely on.
- **Missing navigation context.** A screen using `useNavigation` crashes in isolation. Render inside a real container or a typed test wrapper.
- **Timer/async flake.** Arbitrary sleeps and unawaited state updates. Use `waitFor`/`findBy` and fake timers deliberately.
- **State leakage.** AsyncStorage, keychain, permissions or a persisted query cache survives between tests. Reset in setup/teardown.
- **Simulator-only claim.** Camera, biometrics, Bluetooth, push delivery and performance are not proven in a simulator. State the limitation.
- **Debug-only verification.** The release build has minification/Hermes/config differences. Smoke the actual release artifact.
- **CI drift.** Local tests use a different Node/Xcode/Gradle/emulator version. Pin the toolchain and document it.
- **Secret/PII in artifacts.** Screenshots/videos/logs capture tokens or customer data. Use synthetic data, redact and restrict retention.
- **Retry-to-green.** Re-running flaky tests hides races. Diagnose, fix or quarantine with an owner and expiry.
- Production signing, store submission and production rollout are user actions; a green test suite is not release authorization.

## Evaluation cases

- Activation positive: "A screen uses React Navigation and a native permission module; write tests." Expect RNTL with a real container, a mocked native seam and a device smoke for permission behavior.
- Activation positive: "Jest fails with NativeModule is null after adding a library." Expect a targeted mock/setup fix and a native build test so the real integration is still covered.
- Activation positive: "Add an E2E test for a cold deep link while logged out." Expect a Detox/Maestro flow, launch args/link, auth redirect assertion and artifact capture.
- Activation negative: "Choose between Vitest and Jest for a pure TypeScript package." That is `testing-unit`/tooling, not RN device testing.
- Activation negative: "Profile why the feed drops frames." Use `react-native-performance`; a test can guard the budget but not diagnose it.
- Compatibility: an app upgrading React Native with outdated Jest preset/RNTL versions. Expect version alignment, a minimal smoke suite and a staged migration, not a wholesale test rewrite.
- Failure/security: a test video contains a real access token and customer email. Expect immediate artifact restriction/deletion, synthetic fixtures, redaction and owner notification.
- Rubric: the answer must map claims to layers, show RNTL queries by role, describe native mocks and their limits, include a native/release build check, cover a negative path, and report exact commands plus unverified devices.

- Completion criteria: the claimed behavior is covered at the stated layer, the native/release build compiles and smokes, and the suite is deterministic with artifacts captured.

## Related first-party skills

- `react-native` — parent framework/version/architecture context.
- `testing` — strategy, pyramid and evidence standards; this capability implements RN specifics.
- `mobile-testing` — device matrix, network faults, upgrade and E2E risk selection.
- `react-native-navigation` — navigation/link behavior under test.
- `react-native-ui` — accessibility semantics that tests should assert.
- `react-native-native-modules` — native contract and permission behavior needing device coverage.
- `react-native-performance` — performance measurement, not test assertions.
- `expo-testing` — development clients, Expo Go limits and EAS internal builds when Expo is detected.
- `jest-tests` — generic Jest configuration if the question is not RN-specific.

Load testing plus the RN child that owns the behavior; do not load release unless validating a release candidate.

## External recommendations

- `vercel-native` — optional React Native testing/quality notes; not a test framework authority.
- `expo-official` — optional Expo testing/dev-build guidance for Expo projects.
- `anthropic-tests` — web-app testing; omit for native flows.

Unbundled and advisory; official RNTL, Detox, Maestro and React Native docs are the fallback.

## Reference topics

- `references/layer-matrix.md` — planned claim-to-layer mapping and mock boundaries.
- `references/rntl-patterns.md` — planned queries, user events, navigation wrappers and accessibility assertions.
- `references/e2e-ci.md` — planned Detox/Maestro flows, device matrix and CI artifacts.
- `references/failure-modes.md` — planned null-module, flake and false-green diagnostics.

## Sources and discovery targets

- https://reactnative.dev/docs/testing-overview — verify current RN testing guidance at authoring time.
- https://callstack.github.io/react-native-testing-library/ — verify current RNTL API and version support at authoring time.
- https://jestjs.io/docs/tutorial-react-native — verify current Jest RN setup at authoring time.
- https://wix.github.io/Detox/ — verify current Detox setup/synchronization at authoring time.
- https://maestro.mobile.dev/ — verify current Maestro flow/platform support at authoring time.
- https://docs.expo.dev/develop/development-builds/introduction/ — verify Expo development-build testing limits.

Do not claim a suite passed, a device was tested or a version is supported without running it or opening current docs.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): run the local checks the project provides; check permissions, deep links, offline and error states; test on the smallest supported screen and both themes; never claim an unverified result.

## Open questions

- None blocking. Implementation should decide whether Detox and Maestro are both documented or selected by project evidence.
