# Sources and version gates

## When to load this reference

Load when a testing claim depends on an Expo SDK, Jest/RNTL, Maestro/Detox or EAS Update version, or when preparing the dated source register for review.

## Verified anchors

Checked 2026-12-08:

| Item | Anchor | Gate |
|---|---|---|
| Expo SDK | 58.1.1 | Read the manifest and `npx expo --version` |
| SDK 58 platform | React Native 0.88, React 19.3.0 | Confirm installed RN/React |
| `jest-expo` | SDK 58 requires Jest 30 | Align `jest` and `@types/jest` with the preset |
| RNTL | `@testing-library/react-native` 14+ for Expo Router testing | Older versions are for SDK 57; check the installed major |
| React test renderer | Deprecated; does not support React 19+ | Use RNTL instead |
| E2E | Maestro or Detox against a built binary | Expo Workflows `type: maestro` is one option, not the only one |
| EAS Update | `runtimeVersion` and platform must match the binary; channel links to branch | Verify the exact artifact before promotion |
| Internal distribution | Android APK; iOS ad hoc/enterprise; 100 ad hoc iPhones/year | Device UDID registration and re-sign/rebuild rules apply |

SDK 58.1.1 is a reference anchor, not an installed-version claim. Bare apps, older patches and canary releases differ.

## Claim-to-source map

| Claim | Source |
|---|---|
| Jest/RNTL setup and SDK 58 Jest 30 requirement | Expo, *Unit testing with Jest* |
| Expo Router test utilities and RNTL 14+ | Expo, *Testing configuration for Expo Router* |
| Development build setup and rebuild triggers | Expo, *Introduction to development builds* |
| Runtime/channel compatibility and updates | Expo, *Runtime versions and updates* and *How Expo Update works* |
| Internal distribution and device limits | Expo, *Internal distribution* |
| Maestro flows and Expo Workflows | Expo, *Run E2E tests on Expo Workflows with Maestro* |
| Component tests do not prove native code | React Native, *Testing overview* |
| Update config keys | Expo, *app.json / app.config.js* |

## Citation rules

- Cite the SDK 58 page for a runner API and the guide for setup/workflow.
- Name the installed Jest/RNTL/Maestro/Detox version before recommending an API.
- Distinguish a build result from an install/device result; they are different claims.
- Record access dates; page modification dates differ.
- Do not claim a test, build, update or store submission ran unless observed.
- Keep artifacts and citations free of tokens and personal data.

## Sources

- Expo, *Unit testing with Jest* (updated 2026-11-30), https://docs.expo.dev/develop/unit-testing/ — accessed 2026-12-08.
- Expo, *Testing configuration for Expo Router* (updated 2026-10-16), https://docs.expo.dev/router/reference/testing/ — accessed 2026-12-08.
- Expo, *Introduction to development builds* (updated 2026-11-02), https://docs.expo.dev/develop/development-builds/introduction/ — accessed 2026-12-08.
- Expo, *Runtime versions and updates* (updated 2026-11-02), https://docs.expo.dev/eas-update/runtime-versions/ — accessed 2026-12-08.
- Expo, *How Expo Update works* (updated 2026-11-02), https://docs.expo.dev/eas-update/how-it-works/ — accessed 2026-12-08.
- Expo, *Internal distribution* (updated 2026-11-30), https://docs.expo.dev/build/internal-distribution/ — accessed 2026-12-08.
- Expo, *Run E2E tests on Expo Workflows with Maestro* (updated 2026-11-18), https://docs.expo.dev/eas/workflows/examples/e2e-tests/ — accessed 2026-12-08.
- React Native, *Testing overview* (RN 0.88; updated 2026-10-27), https://reactnative.dev/docs/testing-overview — accessed 2026-12-08.
- Expo, *app.json / app.config.js* (v58.0.0), https://docs.expo.dev/versions/latest/config/app/ — accessed 2026-12-08.
