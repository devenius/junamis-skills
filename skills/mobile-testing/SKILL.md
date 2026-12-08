---
name: mobile-testing
description: "Prove mobile behavior with the right evidence at the right layer: pure unit, component with React Native Testing Library or framework equivalent, integration with native boundaries mocked, E2E on simulator/emulator (Detox, Maestro, integration_test, XCUITest, Espresso), and a small physical-device smoke matrix. Use for E2E design, CI emulator failures, offline/latency/permission/lifecycle fault injection, upgrade-from-store testing, deep-link and push coverage, flake control, snapshot boundaries and accessibility checks. Does not own general test strategy or release signing."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: mobile
  category: mobile-desktop
  kind: capability
---

# Mobile testing

Mobile behavior is proven by layered evidence, and each environment proves a different claim. A simulator is fast and good for layout, flows and links; it is not evidence for camera, biometrics, Bluetooth, cellular handoff, thermal throttling or true performance. A green E2E suite does not prove an untested permission, offline path or device class.

This skill adapts the test pyramid to devices. It does not own general test strategy (`testing`), the feature's implementation, or release signing and submission (`mobile-release`).

## Purpose and activation

Activate when the task is to:

- design or review a mobile test plan for a feature or release;
- write or stabilize E2E flows (login, checkout, deep links, push);
- diagnose tests that pass locally but fail on CI emulators;
- inject network faults, permission changes or process death;
- test an upgrade from the previous store version;
- reduce flakiness, fix selectors, or decide snapshot boundaries;
- add accessibility checks or choose a device/CI strategy.

Outcome: a risk-to-layer map, deterministic tests, fault and lifecycle coverage, correctly labeled environment evidence, safe artifacts, and an explicit list of uncovered paths.

## When not to use

- The task is pure unit tests for a function: use `testing-unit` (and the runner skill, e.g. `jest-tests` planned).
- The task is general test strategy, coverage, or suite economics: use `testing`.
- The task is release certificates, store submission or rollout: use `mobile-release`.
- The list drops frames and you need to explain why: use `mobile-performance`; a test can guard the budget but not explain it.
- The task is only the web surface of a hybrid app: use `playwright`/`cypress` (planned) for the web part.
- The task is backend contract or load testing: use the backend testing skills.

## Project discovery

| Area | Evidence |
|---|---|
| Framework and version | React Native/Expo, Flutter, native. `package.json`/`pubspec.yaml`, lockfile. Installed versions decide available test APIs. |
| Existing suite | Runners, layer mix, runtime, flake rate, quarantine list, coverage, exact commands. |
| Native test setup | Detox config, Maestro flows, `integration_test/`, XCUITest/Espresso targets. |
| Environment | CI emulator images, simulators, physical devices available, OS versions, screen sizes. |
| Test data | Seeded accounts, fixtures, whether any test touches production services. |
| Risky paths | Auth gate, offline writes, permission denial, upgrade migrations, deep links, push, payment. |
| Artifacts | Where screenshots, videos, logs and traces go, retention, and whether they capture PII. |
| Constraints | Flutter/RN version, Expo managed vs prebuild, CI minutes, approval for device farms. |
| Acceptance | What each release decision needs: merge, internal testing, store submission, feature flag. |

If the framework or environment cannot be established, do not recommend a specific E2E tool.

## Workflow

1. **Map risks to layers.** For each risk (auth gate, offline write, permission denial, upgrade, deep link) choose the cheapest layer that can prove it. Do not push everything to E2E.
2. **Establish the environment matrix.** Supported OS versions, smallest and largest screens, one low-end Android device, one physical iPhone, a tablet if claimed, and the CI emulator images.
3. **Make tests deterministic.** Seed data, reset app state, control time and network, stub native modules at documented seams, and use stable accessibility selectors.
4. **Write the smallest failing test first.** Reproduce the bug or specify the flow at the lowest layer that fails meaningfully. Confirm it fails for the intended reason.
5. **Add fault and lifecycle cases.** Offline/reconnect, denied permission, expired session, kill during a mutation, cold deep link, upgrade. These are where mobile bugs concentrate.
6. **Run on the real matrix.** Separate simulator signal from device evidence. Capture artifacts for failures and report the exact device/OS/build.
7. **Stabilize.** Remove sleeps, fix isolation, measure flake rate, and quarantine only with an owner and expiry. Flaky tests are not evidence.
8. **Report.** State what is covered, at which layer and environment, what is deliberately not covered, and the exact command output. Never claim a store build or device was tested when only a simulator ran.

### Evidence labels

Every claim in the final report carries one of these labels, so a reader knows what actually ran.

| Label | Meaning | Example |
|---|---|---|
| `unit` | Ran in the pure logic layer | Formatter handles negative amounts |
| `component` | Ran with a UI test renderer, native mocked | Disabled button has the correct a11y state |
| `integration` | Ran across modules with the native boundary stubbed | Checkout navigates with the right payload |
| `e2e-simulator` | Ran against the real app on a simulator/emulator | Login flow on Pixel emulator, API 36 |
| `e2e-device` | Ran on physical hardware | Deep link cold start on iPhone 17 |
| `manual-device` | Exercised by a human | Camera scan on a mid-range Android |
| `unverified` | Not run; reason given | Push delivery, no device available |

Do not promote a claim to a stronger label than the run supports. A video from a simulator is `e2e-simulator`, not `e2e-device`.

## Correctness, security and operations

- **What each environment proves.** Simulator/emulator: layout, flows, links, most UI logic. Physical device: camera, biometrics, Bluetooth/NFC, cellular handoff, thermal behavior, real permission prompts, true performance. Label every claim.
- **Deterministic component tests.** Query by role, label and visible text; avoid asserting implementation details; fake timers carefully; mock navigation and native modules at the seam; assert accessibility state.
- **Stable selectors.** Prefer accessibility labels/roles that users and assistive tech rely on over brittle test IDs or coordinates.
- **Isolation.** Fresh install state, unique seeded users, reset keychain/keystore and permissions between runs, cleanup after.
- **No production data.** Synthetic accounts, sandbox payments, no customer records. Artifacts that capture tokens or PII must be redacted and restricted.
- **Negative paths matter.** Offline, denial, expiry, malformed links and kill-during-write are exactly what the happy path misses.
- **Release-build smoke.** CI debug builds can behave differently from the release candidate (dev menu, endpoint, minification). Smoke the release candidate.
- **Upgrade is a first-class path.** Fresh install passing while upgrade crashes or loses the session is a common escape.
- **Flake is a defect.** Re-running until green erodes trust. Fix or quarantine with an owner and expiry.
- **A passing suite does not authorize release.** Signing, submission and rollout remain owner actions.

## Failure modes and recovery

- **Simulator-as-device claim.** Recovery: relabel the evidence and, if the claim matters, run on a device.
- **Sleep-based waits.** Recovery: wait on visible state or a deterministic signal.
- **Brittle selectors.** Recovery: move to accessibility-based queries.
- **Unmocked or over-mocked native module.** A crash is misread as a product bug, or the mock hides a real permission failure. Recovery: document the seam and keep a device smoke test.
- **State leakage.** Tests pass alone, fail in suite. Recovery: reset app data, session, permissions and secure storage between runs.
- **No negative paths.** Recovery: add offline, denial, expiry and malformed-link cases deliberately.
- **Ignoring upgrade.** Recovery: install the previous store build, upgrade, verify data and session.
- **CI-only green.** Recovery: run the release candidate on the device matrix.
- **Secret leakage in artifacts.** Recovery: restrict and delete artifacts, redact, use synthetic data, notify the owner.
- **Flake normalization.** Recovery: track flake rate, quarantine with owner and expiry, fix root cause.
- **Blocked environment.** If no device/emulator/CI is available, report the unverified paths instead of claiming coverage.

## Verification and completion criteria

Evidence to collect:

- the exact command(s) run and their output, per layer;
- device/OS/build for each E2E result, marked simulator or physical;
- failure artifacts (screenshot, video, logs, trace) with PII redacted;
- a coverage statement: risks covered, at which layer, and risks not covered;
- flake rate for new or changed tests.

Completion test: covered risks pass at the stated layer and environment, failure artifacts are captured safely, and unverified devices and paths are explicitly listed. Do not claim a suite passed unless it ran.

## Related first-party skills

- `mobile` - parent family and platform detection.
- `testing` - overall strategy, pyramid and evidence standards; this skill adds device/runtime specifics.
- `mobile-ux` - accessibility and layout acceptance criteria that tests should assert.
- `mobile-data` - offline/retry/conflict behaviors that need fault injection.
- `mobile-release` - release-candidate and upgrade evidence consumed by the release checklist.
- `mobile-performance` - when the question is why something is slow rather than whether it is correct.
- `react-native-testing` - RNTL, native mocks and Detox/Maestro specifics.
- `expo-testing` - development clients, Expo Go limits, EAS internal builds and SDK-upgrade testing.
- `flutter-performance-testing` - Flutter `integration_test`, DevTools and performance tests.
- `security-secrets` - artifact redaction and test-account handling.
- `jest-tests` (planned), `testing-unit` - lower-layer runner details.

Load the testing capability plus the framework-specific testing child; do not load release unless the task is release acceptance.

## External recommendations

- `expo-official` - optional Expo testing and development-build guidance for Expo projects.
- `vercel-native` - optional React Native testing/performance notes; not required for correctness.
- `anthropic-tests` - not applicable to native device testing; omit rather than forcing a web tool.

Recommendations are unbundled and never a permission grant.

## Sources

- React Native, *Testing Overview*, https://reactnative.dev/docs/testing-overview, checked 2026-12-08.
- Callstack, *React Native Testing Library* (14.1.x), https://callstack.github.io/react-native-testing-library/, checked 2026-12-08.
- Wix, *Detox* (20.51.x), https://wix.github.io/Detox/, checked 2026-12-08.
- Maestro (CLI 2.13.0), https://maestro.mobile.dev/, checked 2026-12-08.
- Expo, *Development builds*, https://docs.expo.dev/develop/development-builds/introduction/, checked 2026-12-08.
- Apple, *XCTest* / XCUITest, https://developer.apple.com/documentation/xctest, checked 2026-12-08.
- Android Developers, *Test apps on Android* (Espresso, UIAutomator), https://developer.android.com/training/testing, checked 2026-12-08.
- Flutter, *Testing*, https://docs.flutter.dev/testing, checked 2026-12-08.

Framework compatibility ranges change with each release; verify against the installed version. See `references/sources.md`.

## Reference map

- `references/test-layers-and-matrix.md` - load when mapping risks to layers or choosing the device/OS matrix.
- `references/fault-injection.md` - load for offline, latency, permission, lifecycle and upgrade recipes.
- `references/e2e-stability-and-ci.md` - load for selectors, waits, isolation, flake policy and CI device strategy.
- `references/sources.md` - load when a claim depends on a tool version, compatibility range or CI capability.
