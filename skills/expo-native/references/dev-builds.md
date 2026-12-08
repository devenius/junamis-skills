# Development builds

## When to load this reference

Load when deciding whether Expo Go is sufficient, setting up `expo-dev-client`, explaining why a native/config change needs a rebuild, or choosing between a local, cloud and preview build.

## Runtime comparison

| Runtime | Contains | Good for | Not evidence for |
|---|---|---|---|
| Expo Go | A fixed set of Expo SDK modules and the `exp://` launcher | Fast JS iteration on included modules | Custom native code, new permissions, custom schemes, push on Android since SDK 53 |
| Development build | Your app plus `expo-dev-client` and any native modules/plugins | Daily development, native integration, dev menu, project switching | Store packaging, production credentials, release performance |
| Preview/internal build | A release-like binary for testers | QA, internal distribution, pre-release smoke | App Store/Play review, production configuration |
| Production/store build | Signed release artifact | Store submission and production behaviour | Safe experimentation with real customer data |

The same JavaScript can run on all four, but only the binary that contains the native layer can prove a native claim.

## Setup runbook

1. Read `package.json`, `app.config.*`, `eas.json` and whether `android/`/`ios/` exist. Confirm the SDK, React Native and `expo-dev-client` versions.
2. Install the development client with the project's package manager: `npx expo install expo-dev-client` (or the matching `yarn`/`pnpm`/`bun` form).
3. Choose one build path and let the user execute it:
   - Local: `npx expo run:android` or `npx expo run:ios`; add `--device` for a physical device.
   - Cloud: `eas build --platform <platform> --profile development`.
   - Local EAS: the same command with `--local`.
4. For a simulator profile, set `ios.simulator` to `true`; a simulator build cannot install on a device and vice versa.
5. Start Metro with `npx expo start`. With `expo-dev-client` installed it targets the development build; `--dev-client` can target a build without the library.
6. Connect from the launcher, switch projects deliberately, and record which project URL and binary are in use.

## Rebuild triggers

A JavaScript reload is enough when only JS/TS or assets change. Regenerate and rebuild when any of these change:

- a library that contains native code is installed or updated;
- `app.config.*` changes, including plugins, permissions, schemes, associated domains, icons or entitlements;
- the Expo SDK or React Native version changes;
- a config plugin's resolved output changes.

For CNG projects the sequence is `npx expo prebuild --clean`, then `npx expo run:android|ios` or a new EAS build. Do not hand-edit generated `android/` or `ios/` files and expect the change to survive.

## Monorepo and bare notes

- Confirm the Expo project root and the workspace package manager before running installs or builds.
- In a monorepo, the development build must be created for the app that owns the native config, not the repository root by assumption.
- A bare React Native app needs `expo` and the Expo modules installed and configured before `expo-dev-client` behaves like an Expo development build.
- If native directories are committed, a config plugin change may require an explicit prebuild and a reviewed diff rather than a silent overwrite.

## Checklist

- [ ] The claim needs native code, a permission, a scheme or a plugin.
- [ ] The library supports the installed SDK/RN range and has current install instructions.
- [ ] The development build was created from the current commit and config.
- [ ] The binary was installed on the named device/simulator and matches the Metro project.
- [ ] The team knows the rebuild trigger and has a runbook for stale clients.
- [ ] Production signing and submission remain with the user.

## Sources

- Expo, *Introduction to development builds* (updated 2026-11-02), https://docs.expo.dev/develop/development-builds/introduction/ — accessed 2026-12-08.
- Expo, *Expo SDK reference* (v58.0.0; SDK 58 targets React Native 0.88), https://docs.expo.dev/versions/latest/ — accessed 2026-12-08.
- Expo, *Config plugins introduction* (updated 2026-09-17), https://docs.expo.dev/config-plugins/introduction/ — accessed 2026-12-08.
