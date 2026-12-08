---
name: expo-testing
description: "Prove Expo app behaviour with evidence from the environment that can actually observe the claim: Jest and React Native Testing Library for JS behaviour, development and preview builds for native integration, Maestro/Detox on devices for journeys, then SDK-upgrade, EAS Update, store-upgrade and release smoke checks. Use when Expo Go works but a development build crashes, an update needs testing before promotion, or a device matrix and permission/link/offline coverage must be planned. Does not own runner mechanics, signing or submission."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: expo
  category: mobile-desktop
  kind: capability
---

# Expo testing

An Expo app has several runtimes: Expo Go, a development client, a preview build, a store build and an OTA update layered on a native binary. Each can prove a different claim. Testing is the discipline of matching the claim to an environment, pinning the exact binary and runtime, exercising the failure paths that only mobile has, and reporting the surfaces that remain unverified.

## Purpose and activation

Activate when the task is to:

- decide whether a claim needs Jest, a development build, a simulator, a physical device or a store-like build;
- plan or review unit and component tests for Expo code;
- set up or debug device/E2E flows for login, navigation, permissions, links or notifications;
- build a device/OS matrix for a feature or an SDK upgrade;
- verify an internal EAS build installs and behaves like the candidate release;
- test an EAS Update against the exact binary and runtime before promotion;
- test an upgrade from the previous store version with session and data migration;
- diagnose a suite that is flaky, falsely green or only runs in Expo Go.

Outcome: a claim-by-claim evidence plan, a pinned binary/runtime/device record, deterministic failure-path coverage, safe artifacts, and an explicit list of what remains unverified.

## When not to use

- The task is writing a React Native component test or fixing RNTL queries, fake timers, providers or native mocks: use `react-native-testing` (planned) and `react-native` (planned); apply `react-testing` for behaviour-first patterns meanwhile.
- The task is the overall test pyramid, risk ranking or coverage policy: use `testing`.
- The task is EAS credentials, signing, provisioning profiles, channels or store submission: use `expo-deployment`; this skill verifies an installed build, it does not create or submit one.
- The task is native module implementation, permissions or deep-link wiring: use `expo-native`; this skill tests the result.
- The task is SDK alignment, app structure or choosing an upgrade path: use `expo-architecture`.
- The task is performance profiling, frame timing or memory: use `mobile-performance` (planned) or `react-native-performance` (planned); a correctness test is not a performance measurement.
- The task is API/data contract design or offline policy: use `expo-networking` and `api-design`.
- The task is permission/privacy policy or artifact redaction policy: use `mobile-security` (planned) and `security-privacy`.
- Only production data or a live store build is available and no sandbox can be provisioned: stop; that is not a safe test target.

## Project discovery

Record before proposing tests:

1. **Claim to prove.** JS logic, component behaviour, native module integration, permission UX, deep link, notification tap, offline transition, upgrade compatibility, update compatibility or release smoke. Write it as one sentence.
2. **Versions.** Expo SDK and patch, React Native, React, `expo-dev-client`, Jest, `jest-expo`, `@testing-library/react-native`, Maestro/Detox, and EAS CLI. SDK 58.1.1 is the reference anchor; `jest-expo` in SDK 58 requires Jest 30, and Expo Router testing requires RNTL 14 or later.
3. **Binary identity.** App version and build number/versionCode, commit, build profile, channel, `runtimeVersion` and install source. A Metro reload is not a new binary.
4. **Existing suite.** Test levels, runners, commands, runtime, flake history, skipped tests, coverage, artifact retention and CI budget.
5. **Environments.** Expo Go, development builds, preview/internal builds, simulators/emulators, physical devices, device farm and store track. Which environments are actually available?
6. **Data and auth.** Test accounts, seeded API, feature flags, reset procedure, sandbox payments and whether any production data could leak into artifacts.
7. **Device matrix.** Supported iOS/Android versions, smallest/largest screens, low-end Android, tablet/foldable, locale, font scale, theme and at least one physical device per platform where native behaviour is claimed.
8. **Acceptance.** Which decision depends on the result: merge, internal release, store submission, OTA promotion or upgrade sign-off.

If the environment cannot observe the claim, record the gap before writing a test that pretends to cover it.

## Workflow

1. **State the claim and the oracle.** "A cold-start notification tap opens the order route while logged in" is testable; "notifications work" is not. Name what makes the check fail.
2. **Choose the lowest environment that can prove it.** Jest/RNTL for pure logic and component rendering; a development build for native modules, permissions, links and push; a preview build for release-like behaviour; a physical device for camera, biometrics, Bluetooth, NFC, push and true performance.
3. **Pin the runtime.** Record SDK, app version/build, dev-client version, channel/runtime version, commit and install source. Reinstall when the native/config layer changes; do not debug a stale client.
4. **Isolate state.** Use a dedicated test account and environment, reset permissions/keychain/app data between runs, seed through an API or fixture rather than setup UI, and never use production data.
5. **Write the behaviour contract.** For each state list what the user sees and can do: happy path, loading, empty, error, offline, denied permission, expired session and retry. Component tests assert visible outcomes, not internal state.
6. **Test the mobile failure surfaces.** Cold and warm deep links, notification taps in foreground/background/terminated, permission grant/deny/permanent denial, offline launch, captive portal, timeout, 5xx and reconnect mid-mutation.
7. **Run E2E on a built binary.** Use Maestro or Detox against a development/preview build, stable accessibility labels, deterministic waits and a fresh install where link verification matters. A JS-only test cannot prove native wiring.
8. **Test the upgrade path.** Install the previous store/internal build, upgrade to the candidate, verify data/session/navigation restoration, then repeat on a fresh install as the control.
9. **Test the update path.** Install the exact binary with the matching `runtimeVersion`, publish to a non-production channel/branch, confirm the update applies and the app still works, then test rollback/republish. An update cannot add native code.
10. **Stabilize and capture.** Remove sleeps, reset state, capture screenshots/video/logs with synthetic data and correlation ids, and record flake and environment.
11. **Report.** State the exact binary/runtime/device, what passed, what failed, what remains unverified and whether a new binary is required. Stop before signing, submission or production promotion.

### Environment capability matrix

| Environment | Proves | Cannot prove |
|---|---|---|
| Expo Go | JS, routing and included Expo SDK modules | Custom native code, custom permissions, push on Android since SDK 53 |
| Development build | Native modules, config, permissions, links, dev menu | Release signing, store review, production push credentials |
| Preview/internal build | Release-like native/runtime behaviour | Store distribution, production configuration |
| Simulator/emulator | Layout, navigation, most JS and network flows | Camera, biometrics, Bluetooth, NFC, cellular handoff, true performance |
| Physical device | Hardware, permissions, push, universal links, performance | Store review, every OS version/font scale |
| Store/production build | Submission packaging and production config | A safe place to experiment or use real customer data |
| EAS Update on a binary | JS/assets delivery for the matching runtime | Any new native code or permission |

### Device and journey matrix

| Axis | Minimum coverage | Escalate when |
|---|---|---|
| Platform | One iOS and one Android build | A native feature is platform-specific |
| OS version | Oldest supported and current | API/permission behaviour changed |
| Screen | Smallest and largest supported | Tablet/foldable is claimed |
| Hardware | One physical device per platform for native claims | Camera, biometrics, Bluetooth, NFC or push |
| Locale/theme/font | One non-default locale and both themes | RTL, large text or localization is claimed |
| Network | Wi-Fi plus offline/latency/captive portal | Offline or retry is part of the feature |

### Upgrade and update test matrix

| Path | Setup | Checks |
|---|---|---|
| SDK upgrade | Previous binary, upgraded JS/SDK, new development build | Native module compatibility, permissions, links, notifications, session/data migration |
| Store upgrade | Previous store/internal build to candidate | Data, session, navigation restoration; fresh install as control |
| EAS Update apply | Exact binary/runtime, non-production channel | Update downloads, applies and runs; no missing native module |
| EAS Update rollback | Republish or roll back the branch | App recovers to a working update; error rate returns to baseline |
| Runtime mismatch | Update targeted at a different runtime | Update is not offered; no crash or partial load |

## Correctness, security, performance and operations

**Correctness.** Assert the user-visible or persisted outcome, not that a screen rendered. Prove the check can fail by breaking the route, permission branch or token refresh and watching the intended test fail. A test that only passes in Expo Go does not cover the shipped runtime.

**Security.** Never use production accounts, real customer data, live payment cards or production push. Use synthetic identities and a sandbox. Screenshots, videos, traces, logs and crash reports can contain tokens and PII: redact, restrict access and expire retention. Report a leaked artifact immediately and treat the exposed credential as compromised.

**Performance and operations.** Treat suite runtime and device minutes as a budget. Keep smoke flows small, run the full matrix on a schedule or release gate, and avoid sleeps and oversized snapshots. Record flake, retries and environment; a suite that is green only on retry is not evidence. Keep an owner and expiry on quarantined tests.

**Safety.** The user runs builds, installs binaries, triggers E2E, sends test pushes, publishes updates and submits to stores. The agent may prepare config, flows and commands and may inspect results the user provides; it must never claim a build, device test, update or submission ran without observed evidence.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Expo Go as release evidence | Native claim "passes" only in Expo Go | State its limits; use a development/preview build |
| Wrong dev client | Crash or missing module after a native/config change | Rebuild/reinstall; match the runtime |
| JS reload mistaken for rebuild | Config plugin/permission change not reflected | Rebuild the binary; reload cannot apply native changes |
| Simulator-only claim | Camera/biometrics/Bluetooth/push/performance "verified" | Move to a physical device; mark the simulator gap |
| Stale or shared state | Previous session, permission, cache or update survives | Reset app data/keychain; isolate accounts; fresh install |
| Permission-state blindness | Only "allow" is tested | Test deny, permanent denial, settings recovery and rationale |
| Universal-link false pass | Works on an installed app, fails on a clean install | Test clean-install verification and fallback |
| Update/runtime mismatch | Update tested on a different binary than production | Install the exact binary/runtime; verify channel/branch |
| Upgrade gap | Fresh install passes, upgrade crashes or loses session | Test previous-store-version upgrade and migration |
| Flaky E2E | Sleeps, unstable selectors, shared data | Wait on visible state, use accessibility selectors, isolate data |
| Artifact leak | Real token or order history in a recording | Restrict/delete artifacts, notify the owner, rotate exposed secrets |
| False green | Suite passes while store review, push or a device class is untested | Report coverage explicitly; keep the decision open |

## Verification and completion criteria

Use the project's real commands and record exact output. The user executes builds, devices, updates and submissions.

- Focused then full Jest run for the changed unit/component tests, plus type check and lint.
- Expo Router integration tests with `renderRouter` and `initialUrl` where routes or deep links are the claim.
- A development or preview build installed on the named device, with SDK, build, channel, runtime and commit recorded.
- Maestro/Detox smoke for the critical journeys, run on a clean install where link verification matters.
- Permission matrix: grant, deny, permanent denial, settings recovery.
- Link matrix: cold/warm, logged-out/logged-in, malformed and unverified universal link.
- Notification matrix: foreground, background tap and terminated tap.
- Network matrix: offline launch, latency/timeout, captive portal, 5xx and reconnect mid-mutation.
- Upgrade/update matrix: previous binary to candidate, fresh-install control, exact-runtime update and rollback.
- Artifact review: confirm no token, PII or production data is retained.

Complete when the claim is proven in an environment capable of observing it; the binary, runtime, channel, device and OS are pinned; failure paths include permission denial, offline, links and notifications; the upgrade and update paths are tested against the exact binary; evidence is safe to retain; and every unrun or simulator-only surface is reported as a gap rather than a pass.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `expo` | The question is broad or the environment is unclear | Family routing |
| `expo-native` | The claim is a native module, permission, link or notification behaviour | Native implementation |
| `expo-deployment` | EAS profiles, channel/runtime setup, signing or submission is the issue | Release mechanics |
| `expo-architecture` | An SDK/config change invalidates the binary or test plan | Project structure and upgrades |
| `expo-networking` | Offline, cache, retry or auth-refresh behaviour is under test | API/data design |
| `react-native` (planned) | The app is bare React Native rather than Expo-managed | RN framework guidance |
| `react-native-testing` (planned) | Jest/RNTL component and native-mock mechanics are the task | Runner and component-test APIs |
| `react-testing` | Behaviour-first component patterns are needed before RNTL specifics | React test design |
| `testing` | The evidence must fit a broader risk portfolio | Test strategy |
| `testing-end-to-end` | Journey selection, selectors, isolation and flake policy need depth | E2E design |
| `mobile-testing` (planned) | Device matrix, fault injection and mobile E2E strategy need depth | Mobile test strategy |
| `mobile-security` (planned) | Permission/privacy policy and artifact redaction need review | Mobile security |

Load Expo testing plus the one execution skill the task needs; do not load the whole family.

## External recommendations

None for this capability. The Expo family records optional `expo-official` and `vercel-native` guidance, but neither is bundled or authoritative for test strategy, and per-skill license and SDK applicability must be checked before use. First-party fallback: this skill, its references, the official Expo/EAS and React Native documentation below.

## Sources

- Expo, *Unit testing with Jest* (updated 2026-11-30; `jest-expo`, Jest 30 in SDK 58, RNTL replaces `react-test-renderer`), https://docs.expo.dev/develop/unit-testing/ — accessed 2026-12-08.
- Expo, *Testing configuration for Expo Router* (updated 2026-10-16; `renderRouter`, `initialUrl`, matchers, RNTL 14+), https://docs.expo.dev/router/reference/testing/ — accessed 2026-12-08.
- Expo, *Introduction to development builds* (updated 2026-11-02; dev-client setup and rebuild triggers), https://docs.expo.dev/develop/development-builds/introduction/ — accessed 2026-12-08.
- Expo, *Runtime versions and updates* (updated 2026-11-02; runtime compatibility, policies, rollouts), https://docs.expo.dev/eas-update/runtime-versions/ — accessed 2026-12-08.
- Expo, *How Expo Update works* (updated 2026-11-02; channels, branches, runtime and platform matching), https://docs.expo.dev/eas-update/how-it-works/ — accessed 2026-12-08.
- Expo, *Internal distribution* (updated 2026-11-30; APK/ad hoc, device registration, install limits), https://docs.expo.dev/build/internal-distribution/ — accessed 2026-12-08.
- Expo, *Run E2E tests on Expo Workflows with Maestro* (updated 2026-11-18; Maestro flows, `e2e-test` profile, workflow syntax), https://docs.expo.dev/eas/workflows/examples/e2e-tests/ — accessed 2026-12-08.
- React Native, *Testing overview* (RN 0.88; unit, component and E2E layers; updated 2026-10-27), https://reactnative.dev/docs/testing-overview — accessed 2026-12-08.
- Expo, *app.json / app.config.js* (v58.0.0; `runtimeVersion`, update settings and build identity), https://docs.expo.dev/versions/latest/config/app/ — accessed 2026-12-08.

Version-dependent note: Expo SDK, `jest-expo`, RNTL, Maestro/Detox and EAS Update behaviour change by release. SDK 58.1.1 is an orientation anchor, not an installed-version claim; discover the project's test tool versions and the binary's runtime before naming commands.

## Reference map

| File | Load when |
|---|---|
| [Environment matrix](references/environment-matrix.md) | Choosing Expo Go, development, preview, simulator, device or store evidence for a claim |
| [Device and E2E](references/device-and-e2e.md) | Building the device matrix, Jest/RNTL boundaries, Maestro/Detox flows, permissions, links, notifications and network faults |
| [Upgrade and OTA](references/upgrade-and-ota.md) | Planning SDK-upgrade, store-upgrade, EAS Update apply/rollback and runtime-compatibility evidence |
| [Failure modes](references/failure-modes.md) | Diagnosing stale builds, simulator-only claims, false green, flake and artifact leaks |
| [Sources](references/sources.md) | Checking an Expo/EAS/React Native version, date or official claim before citing it |
