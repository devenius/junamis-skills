---
id: mobile-testing
status: planned
kind: capability
category: mobile-desktop
family: mobile
title: "simulators, devices, network faults and E2E"
updated: 2026-12-07
---

# `mobile-testing` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns how mobile behavior is proven: the test pyramid adapted to devices, simulator/emulator versus physical-device trade-offs, deterministic component and integration tests, end-to-end flow automation, network-fault and lifecycle injection, permission and push/deep-link scenarios, upgrade testing and CI device execution. It does not own test strategy in general (`testing`), the feature's implementation, or release signing/submission (`mobile-release`).

The central rule: simulators are fast but not evidence for camera, Bluetooth, biometrics, cellular behavior, performance or real permission UX. Name which claims each environment can support.

## Activation boundary

- Positive: "We need an E2E test for login, add-to-cart and checkout."
- Positive: "Tests pass locally but fail on CI Android emulators."
- Positive: "How do we simulate offline, slow 3G and packet loss?"
- Positive: "Our app must be tested upgrading from the previous store version."
- Positive: "Deep links and push notifications are never covered by tests."
- Negative: "Our Jest unit tests are slow because of a heavy pure function." That is `testing-unit`/`jest-tests`, not device testing.
- Negative: "Set up the release certificate." That is `mobile-release`.
- Negative: "Why does the list drop frames?" Use `mobile-performance` with a profiling method; a test can guard the budget but does not explain it.

## Topics to author

- Test layers: pure logic/unit, component with React Native Testing Library or framework equivalent, integration with mocked native boundaries, E2E on simulator/emulator, and a small physical-device smoke matrix.
- What each environment proves: simulator/emulator for layout/flows/links, physical device for camera, biometrics, Bluetooth/NFC, cellular handoff, performance and store-like permission prompts.
- Deterministic component tests: query by role/label/text the user sees, fake timers carefully, mock navigation and native modules at the seam, avoid asserting implementation details, and test accessibility state.
- E2E frameworks: Detox or Maestro for React Native/Expo, integration_test for Flutter, XCUITest/Espresso for native. Choose based on stack, CI support and team maintenance; do not impose one universally.
- Test data and isolation: fresh install state, seeded accounts, unique test users, cleanup, no production data, and stable fixtures for lists/images.
- Network fault injection: airplane mode, offline at launch, high latency, packet loss, DNS failure, captive portal, 5xx and timeout responses, reconnect mid-mutation and request duplication. Use platform network link conditioners, proxy tools or app-level test hooks.
- Lifecycle and process death: background/foreground, low memory, kill during upload, restore navigation state, rotate, change locale/theme/font scale.
- Permissions: grant, deny, "don't ask again", change in settings, and permission-dependent degraded UI. Reset simulator permissions between runs.
- Push, deep links and auth callbacks: cold and warm starts, logged-out and logged-in, malformed/expired links and universal/app-link verification.
- Upgrade testing: install previous store build, upgrade to candidate, verify data/session migration, then fresh install.
- Flakiness control: wait on user-visible conditions not arbitrary sleeps, stable selectors, retries with diagnostics, quarantine policy and artifact capture (screenshot, video, logs, trace).
- CI: build caching, emulator snapshots, parallel shards, device farms, secret handling and headless constraints.
- Evidence quality: a green suite is not proof of an untested permission, offline path or device class; state coverage explicitly.

## Likely workflow

1. **Map risks to layers.** For each risk (auth gate, offline write, permission denial, upgrade, deep link) choose the cheapest layer that can prove it. Do not push everything to E2E.
2. **Establish the environment matrix.** Supported OS versions, smallest/largest screens, one low-end Android device, one physical iPhone, tablet if claimed, and the CI emulator images.
3. **Make tests deterministic.** Seed data, reset app state, control time and network, stub native modules at documented seams, and use stable accessibility selectors.
4. **Write the smallest failing test first.** Reproduce the bug or specify the flow at the lowest layer that fails meaningfully. Confirm it fails for the intended reason.
5. **Add fault and lifecycle cases.** Offline/reconnect, denied permission, expired session, app kill during mutation, cold deep link and upgrade. These are where mobile bugs concentrate.
6. **Run on the real matrix.** Separate simulator signal from device evidence. Capture artifacts for failures and report the exact device/OS/build.
7. **Stabilize.** Remove sleeps, fix isolation, measure flake rate and quarantine only with an owner and expiry. Flaky tests are not evidence.
8. **Report.** State what is covered, at which layer and environment, what is deliberately not covered, and the exact command/output. Never claim a store build or device was tested when only a simulator ran.

## Failure modes and safety

- **Simulator-as-device claim.** Camera, biometrics, Bluetooth, cellular handoff, thermal throttling and true performance cannot be validated in a simulator. Label the evidence correctly.
- **Production data in tests.** Test accounts hitting real payments, email or customer records. Use isolated environments and synthetic data.
- **Sleep-based waits.** Fixed delays create flake and hide race conditions. Wait for visible state or a deterministic signal.
- **Brittle selectors.** Coupling tests to internal test IDs that change, or to layout coordinates. Prefer accessibility labels/roles that users and assistive tech rely on.
- **Unmocked native module.** A test crash is misread as a product bug, or the mock hides a real permission failure. Document the seam and keep a device smoke test.
- **State leakage.** Tests pass alone but fail in suite because storage, session or permissions persist. Reset app data and keychain/keystore between runs.
- **No negative paths.** Only the happy path is automated; offline, denial, expiry and malformed links break in production. Add them deliberately.
- **Ignoring upgrade.** Fresh install works while the upgrade path crashes or loses the session. Test from the previous shipped version.
- **CI-only green.** Tests pass in CI but the release build behaves differently (dev menu, endpoint, minification). Smoke the release candidate.
- **Secret leakage in artifacts.** Screenshots/videos/logs capture tokens or PII. Redact and restrict artifact retention.
- **Flake normalization.** Re-running until green without diagnosis erodes trust. Track and fix or quarantine with an owner.
- Production signing, store submission and production rollout are user actions; a passing E2E suite does not authorize them.

## Evaluation cases

- Activation positive: "Automate checkout on iOS and Android." Expect a layered plan, stable selectors, seeded data, cold/warm start coverage and a simulator/device distinction.
- Activation positive: "Our offline retry only fails on real devices." Expect network-fault injection, lifecycle/kill testing and physical-device evidence rather than another simulator run.
- Activation positive: "We need to test an upgrade from the last App Store build." Expect install-previous-then-upgrade steps, data/session migration checks and a fresh-install control.
- Activation negative: "Write unit tests for a currency formatter." Expect `testing-unit`/`jest-tests`; no device matrix needed.
- Activation negative: "Our Detox suite is slow; profile the app's startup." Expect `mobile-performance` for profiling; testing only owns suite runtime if that is the actual question.
- Compatibility: an Expo managed project with no native test setup, or an older Detox version. Expect framework-appropriate E2E choice, Expo development-build constraints and a minimal first flow.
- Failure/security: a test failure video shows a real customer's order and email. Expect immediate artifact restriction/deletion, redaction, synthetic data and a report to the owner.
- Rubric: the answer must map risks to test layers, name the environment for each claim, include offline/permission/lifecycle/upgrade cases, use deterministic waits and stable selectors, capture artifacts safely, and report exact evidence and gaps.

- Completion criteria: covered risks pass at the stated layer and environment, failure artifacts are captured, and unverified devices/paths are explicitly listed.

## Related first-party skills

- `mobile` — parent family and platform detection.
- `testing` — overall strategy, test pyramid and evidence standards; this capability adds device/runtime specifics.
- `mobile-ux` — accessibility and layout acceptance criteria that tests should assert.
- `mobile-data` — offline/retry/conflict behaviors that need fault injection.
- `mobile-release` — release-candidate and upgrade evidence consumed by the release checklist.
- `react-native-testing` — React Native Testing Library, native mocks and Detox/Maestro specifics.
- `expo-testing` — development clients, Expo Go limits, EAS internal builds and SDK-upgrade testing.
- `playwright`/`cypress` — only for the web surface of a hybrid app; not for native flows.
- `security-secrets` — artifact redaction and test-account handling when secrets are involved.

Load the testing capability plus the framework-specific testing child; do not load release unless the task is release acceptance.

## External recommendations

- `expo-official` — optional Expo testing and development-build guidance for Expo projects.
- `vercel-native` — optional React Native testing/performance notes; not required for correctness.
- `anthropic-tests` — not applicable to native device testing; omit rather than forcing a web tool.

Recommendations are unbundled and never a permission grant.

## Reference topics

- `references/test-matrix.md` — planned risk-to-layer mapping and device/OS matrix.
- `references/fault-injection.md` — planned offline, latency, permission and lifecycle recipes.
- `references/e2e-stability.md` — planned selector, wait, isolation and flake policy.
- `references/failure-modes.md` — planned false-green, flake and environment diagnostics.

## Sources and discovery targets

- https://reactnative.dev/docs/testing-overview — verify current React Native testing guidance at authoring time.
- https://callstack.github.io/react-native-testing-library/ — verify current RNTL queries and setup at authoring time.
- https://wix.github.io/Detox/ — verify current Detox setup, sync and CI guidance at authoring time.
- https://maestro.mobile.dev/ — verify current Maestro flow syntax and platform support at authoring time.
- https://docs.expo.dev/develop/development-builds/introduction/ — verify current Expo development-build testing constraints at authoring time.
- https://developer.apple.com/documentation/xctest — verify current XCUITest guidance when native iOS tests are in scope.

Verify versions and CI support before recommending a framework; do not invent commands or claim a suite passed.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): run the local checks the project provides; check permissions, deep links, offline and error states; test on the smallest supported screen and both themes; never claim an unverified result.

## Open questions

- None blocking. Implementation should decide whether E2E guidance covers both Detox and Maestro or selects one by project evidence.
