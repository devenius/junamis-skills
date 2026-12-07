---
id: expo-testing
status: planned
kind: capability
category: mobile-desktop
family: expo
title: "Build Expo applications and release workflows: development clients, devices, simulators and upgrades"
updated: 2026-12-07
---

# `expo-testing` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns evidence for Expo apps across development clients, Expo Go, simulators/emulators, physical devices, internal EAS builds, updates and SDK upgrades. It covers what each environment can prove, how to install and test the right binary, how to validate native modules/permissions/deep links, and how to regression-test an SDK or runtime upgrade.

It does not own general test strategy (`testing`), React Native component-test mechanics (`react-native-testing`), feature risk selection (`mobile-testing`) or release signing/submission (`expo-deployment`).

## Activation boundary

- Positive: "Our app works in Expo Go but the development build crashes."
- Positive: "We need a device matrix for the new SDK upgrade."
- Positive: "How do we test an EAS Update before promoting it?"
- Positive: "Deep links and push taps are not covered by tests."
- Positive: "The internal EAS build won't install on a physical iPhone."
- Negative: "Write RNTL tests for a component." That is `react-native-testing`.
- Negative: "Define the overall test pyramid." Use `testing`/`mobile-testing`.
- Negative: "Fix the EAS Build credential error." That is `expo-deployment`.

## Topics to author

- Environment capabilities: Expo Go (limited native modules), development build (custom native code, dev menu), preview/internal EAS build (release-like), simulator/emulator (no camera/biometrics/cellular/true performance), physical device (hardware/permissions/performance) and production/store build.
- Development client testing: installing the correct dev client, loading the project URL, switching projects, clearing Metro cache, verifying the native runtime matches the JS, and re-building after native/config changes.
- Device matrix: supported iOS/Android versions, smallest/largest screens, a low-end Android device, tablet/foldable if claimed, locale/font scale/theme and at least one physical device per platform when native behavior is claimed.
- Test layers in Expo: Jest/RNTL component tests (via `react-native-testing`), integration against a controlled API, Maestro/Detox E2E on a dev or preview build, and manual device smoke for permissions/push/camera.
- Deep links and notifications: cold/warm/background start, logged-out and logged-in, universal/app-link verification on a clean install, malformed/expired links and notification tap payloads.
- Permissions: grant/deny/permanent denial/settings changes, resetting permissions between runs, and testing the rationale/degraded path. Use real device prompts where the OS behavior matters.
- Network faults: offline launch, airplane mode, high latency, packet loss, captive portal, 5xx/timeout, reconnect mid-mutation and request duplication. Prefer platform network conditioners/proxies over ad-hoc code.
- SDK/runtime upgrades: install the previous binary, upgrade the JS/SDK, test a development build, verify native module compatibility, test an EAS Update against the actual binary and check data/session migration.
- EAS Update testing: branch/channel/runtime selection, installing the exact binary, verifying the update applies, testing rollback/republish and confirming the update cannot add native code.
- Upgrade from store version: install the previous store build, upgrade to the candidate, verify data/session/navigation restoration and compare with a fresh install.
- CI/device execution: build caching, simulator snapshots, EAS internal distribution, device farms, artifact capture and secret isolation.
- Flake and evidence: deterministic waits, stable selectors, reset state, capture screenshots/video/logs, and never claim a device/store result that was not observed.

## Likely workflow

1. **State the claim to prove.** Is it JS behavior, native module integration, permission UX, deep link, upgrade compatibility, update compatibility or performance? Choose an environment that can actually prove it.
2. **Pin the binary and runtime.** Record Expo SDK, app version/build, dev-client version, channel/runtime version, commit and install source. A JS reload is not a new native binary.
3. **Prepare isolated test data.** A test account/environment, seeded API, reset permissions/storage and no production data. Capture the exact setup.
4. **Test in the lowest environment that can prove the claim.** RNTL for component behavior, development build for native integration, preview build for release-like behavior, physical device for hardware.
5. **Exercise the failure paths.** Offline, denied permission, expired session, malformed link, background/cold start and update-runtime mismatch. These are the Expo-specific failure surfaces.
6. **Test the upgrade/update path.** Previous binary → new binary/update, with data/session migration, then a fresh install as a control.
7. **Stabilize and capture.** Remove sleeps, reset app state, and collect screenshots/logs/video with synthetic data. Record flake and environment.
8. **Report.** State the exact binary/runtime/device, what passed, what remains unverified (other OS versions, real store build, production push) and whether a new build is required. Do not submit or promote.

## Failure modes and safety

- **Expo Go as release evidence.** Expo Go lacks custom modules and does not represent the production binary. State its limits and use a development/preview build for native claims.
- **Wrong dev client.** The installed dev client predates a native/config change; the app crashes or a module is missing. Rebuild/reinstall and match the runtime.
- **JS reload mistaken for native rebuild.** A config plugin/permission change requires a new binary. Reloading Metro cannot apply it.
- **Simulator-only claim.** Camera, biometrics, Bluetooth, NFC, cellular handoff and true performance are not proven in a simulator. Use a physical device.
- **Stale or shared state.** A previous test's session, permissions, cache or update survives. Reset app data/keychain and use isolated accounts.
- **Permission-state blindness.** Tests only cover "allow"; denial/permanent denial breaks the feature in production. Reset and test all states.
- **Universal-link false pass.** The link works on a device that already has the app, but not on a clean install or after verification fails. Test a clean install.
- **Update/runtime mismatch.** An EAS Update is tested on a different binary than production. Install the exact binary and runtime version.
- **Upgrade gap.** Fresh install passes; upgrade crashes or loses the session. Always test previous-store-version upgrade.
- **Flaky E2E.** Sleeps, unstable selectors and shared state create false failures. Wait on visible state, use accessibility selectors, isolate data.
- **Artifact leakage.** Screenshots/videos/logs contain tokens or PII. Use synthetic data, redact and restrict retention.
- **False green.** A passing suite does not prove store review, production push or a device class. Report coverage explicitly.
- **Production signing/submission/promotion are user actions.** Testing may produce evidence; it must not submit, sign or promote.

## Evaluation cases

- Activation positive: "Expo Go works but the development build crashes on launch." Expect runtime/dev-client mismatch diagnosis, a clean rebuild and a physical-device test.
- Activation positive: "Test an EAS Update before promoting it." Expect exact-binary/runtime matching, channel/branch verification, update-applied evidence and a rollback plan.
- Activation positive: "Plan SDK-upgrade testing." Expect previous-binary upgrade, native module/permission/link checks, device matrix and fresh-install control.
- Activation negative: "Write a unit test for a price formatter." Expect `testing-unit`/`jest-tests`; no Expo runtime needed.
- Activation negative: "Fix the iOS provisioning profile." Expect `expo-deployment`; testing only verifies the installed build.
- Compatibility: an app moving from Expo Go to development builds with custom native modules. Expect a dev-client rollout, updated runbook and a device test plan.
- Failure/security: a test recording shows a real user's session token and order history. Expect immediate artifact restriction/deletion, synthetic data, redaction and owner notification.
- Rubric: the answer must name the claim, choose an environment that can prove it, pin the binary/runtime, cover permission/offline/link/update failures, test the upgrade path, capture evidence safely, and report exact unverified surfaces.

- Completion criteria: the claim is proven in an environment capable of proving it, the binary/runtime is pinned, upgrade/update paths are tested, and gaps are listed.

## Related first-party skills

- `expo` — parent family and mode selection.
- `expo-native` — development builds, modules, permissions and links under test.
- `expo-deployment` — EAS profiles, channels, runtime versions and submission.
- `expo-architecture` — SDK upgrade and config changes that invalidate a binary.
- `react-native-testing` — RNTL/Jest component and native-contract mechanics.
- `mobile-testing` — device matrix, fault injection, E2E and upgrade strategy.
- `testing` — test pyramid and evidence standards.
- `mobile-performance` / `react-native-performance` — performance claims, which need physical devices.
- `mobile-security` — permission/privacy and artifact redaction.

Load Expo testing plus the specific execution skill (RN testing, deployment, native) the task needs; do not load them all.

## External recommendations

- `expo-official` — optional Expo development-build, upgrade and EAS guidance; verify the selector, license and current SDK applicability.
- `vercel-native` — optional React Native testing/performance notes; not an Expo test authority.

Unbundled and advisory; official Expo and EAS docs are the fallback.

## Reference topics

- `references/environment-matrix.md` — planned Expo Go/dev build/preview/device capabilities.
- `references/upgrade-and-update-testing.md` — planned SDK upgrade and EAS Update verification.
- `references/fault-and-links.md` — planned offline/permission/deep-link test recipes.
- `references/failure-modes.md` — planned stale-build, false-green and environment diagnostics.

## Sources and discovery targets

- https://docs.expo.dev/develop/development-builds/introduction/ — verify current development-build behavior at authoring time.
- https://docs.expo.dev/develop/development-builds/use-development-builds/ — verify current dev-client usage.
- https://docs.expo.dev/eas-update/ — verify current update concepts and testing/rollout guidance at authoring time.
- https://docs.expo.dev/eas-update/runtime-versions/ — verify current runtime-version behavior.
- https://docs.expo.dev/build/internal-distribution/ — verify current internal-distribution guidance.
- https://docs.expo.dev/develop/tools/ — verify current CLI/tooling commands.
- https://maestro.mobile.dev/ — verify current E2E flow support for Expo/dev builds.

Verify current docs and device support before naming commands; do not claim a build, update or device test passed.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): run the local checks the project provides; check permissions, deep links, offline and error states; test on the smallest supported screen and both themes; never claim an unverified result.

## Open questions

- None blocking. Implementation should decide whether EAS Update testing is a first-class section or part of upgrade testing.
