# SDK upgrade procedure

## When to load this reference

Load when moving an Expo app to a new SDK or React Native version, especially when native dependencies, config plugins or a committed native project are present.

## Preflight inventory

| Item | Record |
|---|---|
| Current SDK and target SDK | Exact versions, including canary/beta status |
| React Native and React | Installed and target versions |
| Expo Router and Metro | Installed versions and any typed-route output |
| Native packages | Every library with iOS/Android code, its peer range and config plugin |
| Config plugins | Order, options, local plugins, known idempotency issues |
| Native ownership | CNG or committed `ios/`/`android/`; any manual edits |
| Build/release state | Profiles, channels, runtime policy, current production binary version |
| Baseline checks | `expo install --check`, `expo-doctor`, type-check, current build status |

## Upgrade sequence

1. **Read the changelog for every step crossed.** Identify deprecations, removed config fields and native build changes.
2. **Upgrade one SDK step at a time.** Crossing two majors in one change makes attribution impossible.
3. **Update the `expo` package**, then align the SDK set with `npx expo install --fix`.
4. **Resolve third-party native packages individually.** Check the library's compatibility statement against the installed React Native version; do not assume the newest release is correct.
5. **Update config and plugins.** Remove deprecated fields, fix plugin options and ordering, and make local plugins idempotent.
6. **Regenerate native projects.** Under CNG, run `npx expo prebuild --clean`; under owned-native, apply the equivalent changes deliberately.
7. **Run static checks.** `npx expo-doctor`, `npx expo install --check`, type-check, lint and export.
8. **Build a development client** and smoke native flows: launch, navigation, permissions, deep links, secure storage, notifications and any changed module.
9. **Record rollback.** Keep the prior branch/tag and note that a shipped binary cannot be downgraded.

## Stop conditions

- A native dependency has no release compatible with the target React Native version. Stop and report the library, not just the error.
- The project mixes SDK majors and the owner cannot say which package set is intended.
- A config plugin is not idempotent and the owner will not accept a clean prebuild.
- The only available test device cannot exercise the changed native behavior.

## Evidence to report

- Old and new SDK, React Native, React, Router and Metro versions.
- Package changes, including libraries left behind and why.
- Resolved config diff and clean-prebuild diff summary.
- Doctor/install/type-check results with exact commands.
- Development-build device results and any untested platform.
- Runtime-version and new-binary decision.
- Rollback location and residual risk.

## Sources

- Expo, *Expo SDK reference* (v58.0.0, modified 2026-09-17): compatibility table and platform floors. Accessed 2026-12-08.
- Expo, *Expo CLI* (modified 2026-12-01): `install --check/--fix`, prebuild, doctor companion. Accessed 2026-12-08.
- Expo, *Introduction to development builds* (modified 2026-11-02): rebuild triggers after SDK and config changes. Accessed 2026-12-08.
- Expo, *Introduction to config plugins* (modified 2026-09-17): prebuild and plugin evaluation. Accessed 2026-12-08.
