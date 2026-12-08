# E2E stability and CI

## When to load this reference

Load for selectors, waits, isolation, flake policy, artifact handling and CI device strategy.

## 1. Determinism rules

- **No arbitrary sleeps.** Wait for a visible condition or a deterministic signal (element visible, network idle, animation settled).
- **Stable selectors.** Use accessibility labels/roles and visible text. Test IDs are acceptable when they are stable and not coupled to layout; coordinates are last.
- **Fresh state.** Reset app data, keychain/keystore, permissions and session before each run or suite.
- **Seeded data.** Unique test users per run, deterministic fixtures for lists and images, cleanup after.
- **Controlled time and network.** Fake timers where possible; a controllable proxy or app hook for network faults.
- **Deterministic animations.** Disable or settle animations in E2E builds where the framework allows.

## 2. Framework choice (by stack, not by fashion)

| Stack | Common E2E choices | Notes |
|---|---|---|
| React Native / Expo | Maestro, Detox | Maestro drives the finished binary with YAML flows; Detox is gray-box JS with synchronization. Check RN compatibility ranges against the installed version. |
| Flutter | `integration_test` | Runs on device/emulator; pairs with the Flutter test driver. |
| Native iOS | XCUITest | Apple's UI testing framework. |
| Native Android | Espresso (in-app), UIAutomator (cross-app) | Espresso is fast and in-process; UIAutomator for system UI. |

Selection criteria: installed framework support, CI runner availability, team maintenance capacity, debugging output quality. Do not impose one tool universally.

## 3. Flake policy

1. Detect: run each test repeatedly or track failures across runs; compute a flake rate.
2. Triage: is it the test (timing, selector, isolation) or the product (race, bug)?
3. Fix or quarantine: quarantined tests need an owner and an expiry date.
4. Never normalize "re-run until green". Retries hide real failures unless each retry is recorded and triaged.
5. Delete tests that no longer prove a risk.

## 4. Artifacts on failure

Capture screenshot, video, logs, and the trace when available. Then:

- Redact tokens and PII before upload.
- Restrict access and set a short retention.
- Store the device/OS/build identifier with the artifact.
- If an artifact shows a real customer's data, delete it, rotate anything exposed, and notify the owner.

## 5. CI device strategy

| Approach | Good for | Costs |
|---|---|---|
| Emulator/simulator in CI | Fast flow checks, PR gating | Not evidence for hardware or true perf |
| Emulator snapshots | Faster boot | Snapshot drift; re-create periodically |
| Parallel shards | Large suites | Coordination and shared state |
| Self-hosted runners / macOS runners | iOS builds and simulators | Maintenance, cost |
| Device farm | Physical-device coverage, broad OS matrix | Cost, slower feedback, artifact access |

Practical defaults:

- Build once, test the same artifact everywhere.
- Cache dependencies, not test state.
- Pin emulator images and OS versions.
- Separate PR-fast jobs from nightly/pre-release device jobs.
- Keep secrets in the CI secret store; never in logs.

## 6. Snapshot boundaries

Use snapshots for stable, low-churn output (serialized data, a small component's structure). Avoid them for whole screens that change often, and never let a snapshot update become a blind "accept". Review the diff as you would code. Prefer explicit assertions for behavior.

## 7. Accessibility checks

- Assert accessible roles, labels and state in component tests.
- Run an automated a11y scan where the framework provides one, then do a manual screen-reader pass on key screens in E2E or on device.
- Include large font and dark mode in at least one flow.

## 8. Store pre-release testing

- Internal testing / TestFlight for real builds before production.
- Verify the build from the store track, not just a local build.
- Test the upgrade path from the previous store version.

## 9. Report

State the framework and version, the device/OS matrix, the exact command and output, the flake rate, and the risks not covered. A passing E2E suite on a simulator is not evidence for camera, biometrics, Bluetooth, cellular or performance.
