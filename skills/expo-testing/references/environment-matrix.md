# Environment matrix

## When to load this reference

Load when choosing where to prove a claim, explaining why Expo Go or a simulator is insufficient, planning a device matrix, or reviewing whether a test result is release evidence.

## Claim-to-environment table

| Claim | Lowest valid environment | Escalate when |
|---|---|---|
| Pure function, formatter, reducer | Jest | Needs rendering or native APIs |
| Component render, validation, accessibility labels | Jest plus React Native Testing Library | Behaviour depends on real routing, native UI or gestures |
| Route/deep-link mapping | Expo Router testing with `renderRouter` | OS-level link delivery or verification matters |
| Native module present and working | Development build on a device/simulator | Hardware, biometrics or push is involved |
| Permission prompt and denial UX | Physical device (or simulator where the OS prompt is faithful) | Background location, Bluetooth, biometrics, push |
| Camera, photos, microphone, NFC, Bluetooth | Physical device | Never fully provable in a simulator |
| Universal/app link | Clean-install physical device | Domain verification or associated files are the risk |
| Push notification receipt/tap | Physical device or supported emulator/simulator with push | Production push credentials or APNs/FCM behaviour |
| Offline/captive portal/retry | Development or preview build with network conditioning | Real cellular handoff is the risk |
| Release-like native/config behaviour | Preview/internal EAS build | Store packaging or production config |
| Store submission packaging | Store build (user-owned) | Never a safe experiment target |
| OTA update compatibility | Exact binary + matching runtimeVersion on a non-production channel | Rollout/rollback behaviour is the claim |
| Store upgrade/session migration | Previous store/internal build upgraded to candidate | Data migration across major versions |

## Capability matrix

| Environment | Native modules | Permissions | Push | Hardware | Release config |
|---|---|---|---|---|---|
| Expo Go | Included SDK modules only | Included modules only | Local notifications; Android remote unavailable since SDK 53 | Limited | No |
| Development build | Yes, from the current config | Yes | Yes, with dev credentials | Yes on device | Development |
| Preview/internal build | Yes | Yes | Usually | Yes on device | Release-like |
| Simulator/emulator | Yes | Limited/faked | Some simulators support push | Camera/biometrics/Bluetooth/NFC/cellular not faithful | Depends on profile |
| Physical device | Yes | Yes | Yes | Yes | Depends on build |
| Store build | Yes | Yes | Production | Yes | Production |

## Device matrix

Choose axes from the risk, not from a generic checklist:

- platforms actually shipped (iOS, Android, both);
- oldest supported OS and current OS;
- smallest and largest supported screens;
- one low-end Android device if performance or memory is claimed;
- tablet/foldable only if the product claims support;
- one non-default locale, both themes and a large font scale if layout or localization is claimed;
- at least one physical device per platform whenever native behaviour is claimed.

Record the exact model, OS version, build number/versionCode and install source.

## Clean-install rule

Universal links, notification permission, first-launch onboarding, keychain persistence and migration can all behave differently on a device that already has the app. For those claims, uninstall/reset and install the candidate as a new user, then repeat the upgrade path separately.

## Evidence rules

- A simulator screenshot does not prove camera, biometrics, push or performance.
- Expo Go passing does not prove custom native code or a custom permission.
- A JS reload does not prove a native/config change; the binary must be rebuilt.
- A preview build does not prove store review or production credentials.
- An update tested on a different binary/runtime does not prove production compatibility.

## Checklist

- [ ] The claim is written as one observable sentence.
- [ ] The chosen environment can actually observe it.
- [ ] The binary, runtime, channel, device and OS are pinned.
- [ ] Clean install versus upgrade is chosen deliberately.
- [ ] Simulator-only gaps are named.
- [ ] The user owns builds, installs, updates and submissions.

## Sources

- Expo, *Introduction to development builds* (updated 2026-11-02), https://docs.expo.dev/develop/development-builds/introduction/ — accessed 2026-12-08.
- Expo, *Notifications* (SDK 58; Expo Go Android push unavailable since SDK 53), https://docs.expo.dev/versions/latest/sdk/notifications/ — accessed 2026-12-08.
- Expo, *BackgroundTask* (SDK 58; iOS simulator unsupported), https://docs.expo.dev/versions/latest/sdk/background-task/ — accessed 2026-12-08.
- React Native, *Testing overview* (RN 0.88; component versus native confidence; updated 2026-10-27), https://reactnative.dev/docs/testing-overview — accessed 2026-12-08.
