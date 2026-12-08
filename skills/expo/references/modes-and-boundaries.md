# Expo modes and boundaries

## When to load this reference

Load when choosing how the app is built and run, deciding whether `ios/` and `android/` are generated or owned, or explaining why behavior differs between Expo Go, a development build, a preview binary and a store build.

## The four practical modes

| Mode | What it contains | Use for | Limits |
|---|---|---|---|
| Expo Go | A generic Expo client with a fixed set of included modules | Learning, quick prototypes, JavaScript-only changes against included packages | Cannot load custom native code, a project-specific config plugin, custom permissions or production signing configuration |
| Development build | The app compiled with `expo-dev-client`, plus a launcher and developer tooling | Daily development once custom native code exists; testing permissions, notifications, linking and config plugins | Contains development tooling; not a store artifact |
| Preview / internal distribution | A release-like binary distributed outside store review (ad hoc or enterprise on iOS, APK on Android) | Stakeholder testing, release-candidate smoke, testing a binary plus its channel | Not the store build; signing and distribution differ |
| Production / store build | Signed AAB for Google Play and IPA for App Store Connect | Review, TestFlight, staged and production rollout | Goes through the store; cannot be side-loaded in the ordinary case |

The mode is evidence, not a preference. A native behavior is verified only in a build that contains the native code.

## Managed versus prebuild and CNG

"Managed" is often used loosely. The durable distinction is who owns the native project:

- **Continuous Native Generation (CNG).** `ios/` and `android/` are generated from `app.config.*` and config plugins, usually not committed. `npx expo prebuild` regenerates them; `--clean` deletes and recreates them. `npx expo run:*` and `eas build` run prebuild automatically when the folders are absent.
- **Owned native projects.** `ios/` and `android/` are committed and edited directly. Useful for a brownfield app, a hand-written native module or an integration that config plugins do not cover. Prebuild can overwrite these edits, so ownership must be deliberate and documented.

A hybrid is common but dangerous: committed native folders plus config plugins that also edit them. Choose one source of truth for each native change.

## Decision checklist

- Does the app need a library that is not in Expo Go? Move to a development build.
- Does the change alter `app.config.*`, a config plugin, a permission, the SDK or native code? Plan a new binary.
- Is the project generating or committing native folders? Record the answer; do not silently mix.
- Is the change JavaScript, assets or copy only? It may ship as an EAS Update to a compatible binary.
- Does the project need multiple variants on one device? Use distinct bundle identifiers, package names and schemes per variant.
- Is the behavior platform-specific? Verify on iOS and Android separately; a simulator is not a device for camera, biometrics, push or performance.

## Rebuild triggers

Regenerate and rebuild the native app when:

- installing or updating a library that contains native code;
- changing app config that affects native output (identifier, permissions, plugins, icons, splash);
- upgrading the Expo SDK or React Native;
- changing native project files under an owned-native strategy.

Restart only the development server when changing JavaScript, styles or assets.

## What a JavaScript update cannot do

An over-the-air update cannot add a native module, change a permission, change the SDK, change native dependencies or alter the binary's native runtime. Those require a new build with a compatible runtime version. See [Release and updates](release-and-updates.md).

## Sources

- Expo, *Introduction to development builds* (modified 2026-11-02): build methods, rebuild triggers, Expo Go limits. Accessed 2026-12-08.
- Expo, *Introduction to config plugins* (modified 2026-09-17): CNG, prebuild and plugin ownership. Accessed 2026-12-08.
- Expo, *Expo SDK reference* (v58.0.0, modified 2026-09-17): SDK/React Native pairing. Accessed 2026-12-08.
- Expo, *Expo Update* (modified 2026-12-04): update-supported versus build-required changes. Accessed 2026-12-08.
