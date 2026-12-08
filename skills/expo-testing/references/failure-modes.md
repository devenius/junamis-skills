# Failure modes

## When to load this reference

Load when a suite is falsely green, a development build crashes, a device result is disputed, an update behaves differently from the tested build, or artifacts may contain real data.

## Diagnostic table

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Expo Go passes, development build crashes | Custom native code or config absent from Expo Go | Module list, config plugins, binary identity | Test on a development build; update the runbook |
| Development build crashes after a change | Stale client or JS/native mismatch | Commit, SDK, dev-client, native change history | Rebuild/reinstall; match runtime |
| New permission/config ignored | Prebuild not run or wrong app root | Resolved config and generated manifest | Prebuild, inspect diff, rebuild |
| Test passes but feature broken | Assertion checks render/call, not outcome | Test oracle | Assert visible/persisted result; prove it can fail |
| Suite green only with retries | Flake masked as success | First-failure logs, repeat runs | Fix cause, quarantine with owner, report residual flake |
| E2E fails on CI only | Shared data, timing, device/simulator difference | Run logs, state, versions | Unique data, deterministic waits, pin runner/device |
| Universal link passes locally, fails clean | Verification/associated files missing | Clean-install test, entitlement/asset links | Fix verification; retest from uninstalled state |
| Update passes on the wrong binary | Runtime/channel mismatch | Binary runtimeVersion and channel | Install the exact artifact; republish to matching runtime |
| Upgrade loses session/data | Migration bug hidden by fresh install | Previous-build upgrade test | Fix migration; keep fresh-install control |
| Notification tap does not route | Foreground-only handler or cold-start loss | Response listener coverage, initial response | Handle all states, route once after readiness |
| Camera/biometrics "works" in simulator | Simulator fakes hardware | Device model/OS | Move to a physical device |
| Artifact contains real token/PII | Production data or unredacted logs | Screenshots/video/traces/logs | Restrict/delete, notify owner, rotate exposed secrets |

## False-green patterns

- A component test asserts an internal state variable instead of the visible result.
- An E2E test asserts the screen loaded, not that the business action completed.
- A test mocks the native module and then claims the native integration works.
- Expo Go is used for a claim that requires a custom binary.
- A simulator is used for camera, biometrics, Bluetooth or true performance.
- An update is tested on a different binary/runtime than production.
- A fresh install is tested but the upgrade path is skipped.
- A skipped/blocked test is counted as a pass.

## Flake triage

1. Capture the first failure, not the retried result.
2. Record device/simulator, OS, build, runner and worker count.
3. Check shared accounts, permissions, keychain, cache and update state.
4. Replace sleeps with visible-state waits; replace coordinates with accessibility selectors.
5. Run the flow alone, then in the full suite, then repeated.
6. Fix the cause; quarantine only with owner, reason and expiry.

## Artifact incident

If a screenshot, video, trace or log contains a real session token, personal data or production order history:

1. Stop sharing and restrict access to the artifact.
2. Preserve only non-sensitive evidence for diagnosis.
3. Notify the owner and follow the project's incident process.
4. Treat exposed credentials as compromised; revoke/rotate.
5. Replace the fixture with synthetic data, redact and re-run.
6. Record the gap; a functional pass does not erase the data-handling failure.

## Reporting blocked or unverified work

Name the claim, the environment that could prove it, why it was unavailable, what was verified by inspection instead, and what the user must run. Do not write "tested" for a build, device action, update or store submission you did not observe.

## Sources

- Expo, *Unit testing with Jest* (updated 2026-11-30), https://docs.expo.dev/develop/unit-testing/ — accessed 2026-12-08.
- Expo, *Run E2E tests on Expo Workflows with Maestro* (updated 2026-11-18), https://docs.expo.dev/eas/workflows/examples/e2e-tests/ — accessed 2026-12-08.
- Expo, *Runtime versions and updates* (updated 2026-11-02), https://docs.expo.dev/eas-update/runtime-versions/ — accessed 2026-12-08.
- React Native, *Testing overview* (RN 0.88; component tests do not prove native code; updated 2026-10-27), https://reactnative.dev/docs/testing-overview — accessed 2026-12-08.
