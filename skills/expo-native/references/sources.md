# Sources and version gates

## When to load this reference

Load when a claim depends on an Expo SDK version, package minor, platform requirement or documentation date, or when preparing the dated source list for a review.

## Verified anchors

Checked 2026-12-08 against the live Expo documentation:

| Item | Anchor | Gate |
|---|---|---|
| Expo SDK | 58.1.1 | Read `package.json` and `npx expo --version`; patch versions change package minors |
| SDK 58 platform | React Native 0.88, React 19.3.0, Node 22.13.x minimum | Confirm the app's installed RN/React/Node, not the table alone |
| Android/iOS | SDK 58 lists Android 7+ and iOS 16.4+ minimums | Store requirements and Xcode versions move independently |
| `expo-notifications` | ~58.1.11 | Push in Expo Go on Android unavailable since SDK 53; local notifications remain |
| `expo-file-system` | ~58.0.16 | New `File`/`Directory`/`Paths` API; legacy import remains |
| `expo-secure-store` | ~58.0.3 | Keychain/Keystore behaviour and biometric options are platform-specific |
| `expo-background-task` | ~58.0.14 | 15-minute minimum, roughly 12-hour default, iOS simulator unsupported |
| `expo-linking` | ~58.0.17 | `createURL`, `parse`, initial URL and dev-client unwrapping |
| `expo-dev-client` | Installed with the SDK | A client is tied to its native runtime and config |

Do not treat a "recommended version" as installed. A project can be on an older patch or a canary, and a bare app can use different native tooling.

## Claim-to-source map

| Claim | Source |
|---|---|
| Why a development build is needed | Expo, *Introduction to development builds* |
| How plugins and prebuild modify native files | Expo, *Introduction to config plugins* |
| Permission and notification behaviour | Expo, *Notifications* and *Push notifications setup* |
| File, cache and document semantics | Expo, *FileSystem* |
| Secure storage persistence and biometrics | Expo, *SecureStore* |
| Background scheduling limits | Expo, *BackgroundTask* |
| Deep and universal-link behaviour | Expo, *Linking into your app* and *Linking* |
| App config keys and runtime version | Expo, *app.json / app.config.js* |

## Citation rules

- Prefer the SDK 58 reference page for API names, and the guide page for workflow.
- State the package minor when recommending an API that changed recently.
- Record the access date; Expo pages carry modification dates that differ from the retrieval date.
- If a page has moved, cite the live URL you actually read, not a remembered path.
- Do not cite a store policy as an Expo requirement, or an Expo default as a platform guarantee.
- Never claim a build, device test, push send or submission happened. The user owns those actions.

## Sources

- Expo, *Expo SDK reference* (v58.0.0), https://docs.expo.dev/versions/latest/ — accessed 2026-12-08.
- Expo, *Introduction to development builds* (updated 2026-11-02), https://docs.expo.dev/develop/development-builds/introduction/ — accessed 2026-12-08.
- Expo, *Introduction to config plugins* (updated 2026-09-17), https://docs.expo.dev/config-plugins/introduction/ — accessed 2026-12-08.
- Expo, *Notifications* (SDK 58), https://docs.expo.dev/versions/latest/sdk/notifications/ — accessed 2026-12-08.
- Expo, *FileSystem* (SDK 58), https://docs.expo.dev/versions/latest/sdk/filesystem/ — accessed 2026-12-08.
- Expo, *SecureStore* (SDK 58), https://docs.expo.dev/versions/latest/sdk/securestore/ — accessed 2026-12-08.
- Expo, *BackgroundTask* (SDK 58), https://docs.expo.dev/versions/latest/sdk/background-task/ — accessed 2026-12-08.
- Expo, *app.json / app.config.js* (v58.0.0), https://docs.expo.dev/versions/latest/config/app/ — accessed 2026-12-08.
