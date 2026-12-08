# Expo SDK and toolchain

## When to load this reference

Load when aligning Expo SDK, React Native, React and native package versions; diagnosing dependency drift; or planning a staged SDK upgrade.

## Verified SDK 58 anchor

The following values are documented for Expo SDK 58 as of 2026-12-08. They describe the SDK, not the project.

| Area | SDK 58 documented value |
|---|---|
| Expo SDK | 58.0.0 release line; 58.1.1 is the authoring orientation point |
| React Native | 0.88 |
| React | 19.3.0 |
| React Native Web | 0.21.0 |
| Minimum Node.js | 22.13.x |
| Android | 7+, `compileSdkVersion` 37, `targetSdkVersion` 36 |
| iOS | 16.4+, Xcode 26.4+ |

Never apply one row without checking the installed project. A project can be on SDK 57 or a canary and still call itself "Expo".

## Discovery commands

```bash
npx expo --version
node -p "require('expo/package.json').version"
node -p "require('react-native/package.json').version"
node -p "require('react/package.json').version"
node -p "require('expo-router/package.json').version"
npx expo install --check
npx expo-doctor
```

The lockfile is the resolved record. `npx expo install --check` reports packages whose installed version does not match the SDK's expected range and exits non-zero in CI. `--fix` updates them.

## Version alignment rules

- One SDK major per project. Do not mix packages from two SDK lines.
- Let `npx expo install` choose versions for Expo and React Native packages instead of copying "latest" from npm.
- Native packages must be compatible with the installed React Native version, not only with the JavaScript API they expose.
- Duplicate React or React Native copies are a runtime defect, not a warning. Check the package manager's `why` output and deduplicate at the workspace root.
- `expo.install.exclude` in `package.json` intentionally excludes a package from version validation. Treat an exclusion as a documented exception, not a default.

## Upgrade order

1. Read the SDK changelog and deprecations for every SDK step crossed.
2. Inventory native dependencies and config plugins, including transitive native modules.
3. Upgrade one SDK step at a time. Do not combine an SDK bump with a Router rewrite or a monorepo move.
4. Update the `expo` package, then run `npx expo install --fix` to align the SDK set.
5. Regenerate the native project (`npx expo prebuild --clean`) under CNG, or update owned native projects deliberately.
6. Run `npx expo-doctor` and the resolved config checks.
7. Build a development client and smoke the critical native flows on a device.
8. Keep a rollback branch or tag. A binary already shipped to users cannot be downgraded.

## Version register discipline

Record the exact SDK, React Native, React, Expo Router, Metro, EAS CLI and Node versions in the change report. The EAS CLI version matters for features such as `--force-end-active-rollout` (EAS CLI 24.9.0 or later) and remote versioning. Do not claim a version was used because documentation mentions it.

## Sources

- Expo, *Expo SDK reference* (v58.0.0, modified 2026-09-17): compatibility and platform floors. Accessed 2026-12-08.
- Expo, *Expo CLI* (modified 2026-12-01): `expo install --check/--fix`, config and export commands. Accessed 2026-12-08.
- Expo, *Tools for development* (modified 2026-11-02): Expo Doctor checks. Accessed 2026-12-08.
- Expo, *Work with monorepos* (modified 2026-11-17): duplicate React/React Native and isolated dependencies. Accessed 2026-12-08.
- Expo, *App version management* (modified 2026-11-02): remote version source and EAS CLI 12.0.0 behavior. Accessed 2026-12-08.
