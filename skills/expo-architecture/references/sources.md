# Expo architecture sources

## When to load this reference

Load when a structural recommendation depends on an Expo version, a prebuild/config-plugin behavior, a Router convention or a monorepo rule, or when recording dated evidence.

## Verified facts and dates

| Fact | Source | Retrieved |
|---|---|---|
| SDK 58 pairs with React Native 0.88 and React 19.3.0; minimum Node.js 22.13.x | Expo, *Expo SDK reference* (v58.0.0, modified 2026-09-17) | 2026-12-08 |
| `npx expo install --check` exits non-zero in CI; `--fix` updates invalid versions | Expo, *Expo CLI* (modified 2026-12-01) | 2026-12-08 |
| Config plugins are synchronous except for rare async native communication; mods run during prebuild | Expo, *Introduction to config plugins* (modified 2026-09-17) | 2026-12-08 |
| Automatic Metro monorepo support applies from SDK 52; isolated dependencies from SDK 54; autolinking module resolution automatic in monorepos from SDK 55 | Expo, *Work with monorepos* (modified 2026-11-17) | 2026-12-08 |
| Duplicate React Native versions in one monorepo are not supported; duplicate React causes runtime errors | Expo, *Work with monorepos* | 2026-12-08 |
| Dynamic app config cannot return a promise; `extra` is readable at runtime and not secret | Expo, *Configure with app config* (modified 2026-12-07) | 2026-12-08 |
| Expo Router derives routes from the `app/` directory and supports protected routes and typed routes | Expo, *Introduction to Expo Router* (modified 2026-11-17); *Authentication in Expo Router* | 2026-12-08 |
| Native changes require a new build and compatible runtime version | Expo, *Runtime versions and updates* (modified 2026-11-02) | 2026-12-08 |

## Pages consulted

- https://docs.expo.dev/versions/v58.0.0/
- https://docs.expo.dev/more/expo-cli/
- https://docs.expo.dev/config-plugins/introduction/
- https://docs.expo.dev/workflow/configuration/
- https://docs.expo.dev/guides/monorepos/
- https://docs.expo.dev/router/introduction/
- https://docs.expo.dev/router/advanced/authentication/
- https://docs.expo.dev/develop/development-builds/introduction/
- https://docs.expo.dev/eas-update/runtime-versions/

## Cautions

Prebuild and config-plugin behavior is SDK-specific. Router conventions changed across versions. Recheck the resolved `expo-router` and SDK before relying on a route or plugin example. A page's modification date is not proof that the installed project behaves the same way.

## Sources

All sources above were accessed 2026-12-08. The project's lockfile, `npx expo config` output and generated native diff override general statements in this file.
