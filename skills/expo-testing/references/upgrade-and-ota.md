# Upgrade and OTA

## When to load this reference

Load when planning SDK-upgrade testing, verifying an internal/preview build, testing an EAS Update before promotion, checking a store-version upgrade, or explaining runtimeVersion and channel/branch compatibility.

## Runtime model

An Expo build has two layers: a native layer baked into the binary and an update layer (JS and assets) that can be swapped. An update is compatible only when platform and `runtimeVersion` match the binary; the channel links the build to a branch. Any change to native code, a config plugin, a permission, an entitlement or a native module requires a new binary and usually a new runtime version.

Do not test an update on a different binary "because it looks the same". Install the exact artifact and confirm its runtime/channel.

## SDK-upgrade test plan

1. Record the previous SDK/RN, the target SDK/RN, native module versions and known breaking changes.
2. Install the previous binary and note session, data, permissions and navigation state.
3. Upgrade dependencies with the SDK's install/fix workflow, then read `expo-doctor` output.
4. Prebuild clean and build a development client from the new config; inspect the generated native diff.
5. Test native modules, permissions, links, notifications, filesystem, secure storage and background tasks.
6. Test login/session migration and persisted cache/schema migration.
7. Run the critical E2E/smoke set on the new binary and device matrix.
8. Install the candidate over the previous binary (upgrade path), then repeat on a fresh install as the control.
9. Report native modules that lack SDK support, residual gaps and whether a store release is required.

## Store-version upgrade plan

- Install the previous store/internal build, sign in and create realistic local state.
- Upgrade to the candidate build (same signing identity where required).
- Verify session restoration, data migration, deep links, notification permission and navigation.
- Compare with a fresh install to separate migration bugs from general bugs.
- Test a downgrade/rollback expectation only if the product supports it; otherwise state that it is unsupported.

## EAS Update test plan

1. Confirm the exact binary's `runtimeVersion`, channel, platform and app version.
2. Publish to a non-production branch/channel with the same runtime as the target binary.
3. Install the exact binary, launch it, and confirm the update is offered, downloaded and applied.
4. Verify the changed behaviour and the surrounding critical paths, including offline launch and a restart.
5. Test a second update over the first to catch caching/manifest issues.
6. Test rollback/republish or a channel switch back to the previous branch.
7. Confirm the update contains no native change; if it does, stop and ship a new binary.
8. Record the update ID/group, branch, channel, runtime and binary.

`eas update --auto` publishes an update bundle; channels and branches are linked explicitly (`eas channel:edit <channel> --branch <branch>`). A rollout can limit exposure, but a gradual rollout is not a substitute for testing the exact binary.

## Internal distribution checks

- `"distribution": "internal"` changes Android output to an installable APK and uses ad hoc/enterprise iOS provisioning.
- iOS ad hoc requires each device UDID to be registered (`eas device:create`) and is limited to 100 iPhones per year; adding a device requires a rebuild or re-sign.
- Internal build URLs may be accessible to anyone with the link unless the project restricts unauthenticated access.
- Install the artifact on the named device before claiming it works; a successful build is not an install test.

## Evidence table

| Path | Required record |
|---|---|
| SDK upgrade | Previous/target SDK, native module versions, generated diff, device results |
| Store upgrade | Previous build number, candidate build number, migrated state, fresh-install control |
| EAS Update | Update ID/group, branch, channel, runtimeVersion, exact binary, apply/rollback result |
| Internal install | APK/IPA identity, device UDID/model/OS, install source, smoke result |

## Safety

The user builds, installs, publishes updates, promotes channels and submits to stores. The agent may prepare config, flows and commands and inspect user-provided output. Never claim an update applied, a build installed or a store release passed without observed evidence.

## Sources

- Expo, *Runtime versions and updates* (updated 2026-11-02; runtime compatibility, policies, rollouts), https://docs.expo.dev/eas-update/runtime-versions/ — accessed 2026-12-08.
- Expo, *How Expo Update works* (updated 2026-11-02; channels, branches, platform/runtime matching), https://docs.expo.dev/eas-update/how-it-works/ — accessed 2026-12-08.
- Expo, *Internal distribution* (updated 2026-11-30; APK, ad hoc/enterprise, device limits), https://docs.expo.dev/build/internal-distribution/ — accessed 2026-12-08.
- Expo, *app.json / app.config.js* (v58.0.0; `runtimeVersion`, update settings), https://docs.expo.dev/versions/latest/config/app/ — accessed 2026-12-08.
- Expo, *Introduction to development builds* (updated 2026-11-02; rebuild after native/config change), https://docs.expo.dev/develop/development-builds/introduction/ — accessed 2026-12-08.
