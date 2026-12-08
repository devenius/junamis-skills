# Expo deployment sources

## When to load this reference

Load when a release recommendation depends on an EAS feature, an EAS CLI version, a store-policy rule or a version field, or when recording dated release evidence.

## Verified facts and dates

| Fact | Source | Retrieved |
|---|---|---|
| Default `eas.json` profiles are `development` (development client, internal), `preview` (internal) and `production` (empty) | Expo, *Configure Expo Build with eas.json* (modified 2026-11-02) | 2026-12-08 |
| Profiles may `extends` up to depth 5; `env` is used for local config evaluation and the build worker | Expo, *Configure Expo Build with eas.json* | 2026-12-08 |
| `cli.appVersionSource: "remote"` is recommended from EAS CLI 12.0.0; `autoIncrement` increments `versionCode`/`buildNumber` | Expo, *App version management* (modified 2026-11-02) | 2026-12-08 |
| A build's channel is fixed; `runtimeVersion` guarantees update compatibility | Expo, *Deploy updates* (modified 2026-11-02); *Runtime versions and updates* | 2026-12-08 |
| EAS Update cannot change native code, permissions, SDK or native dependencies | Expo, *Expo Update* (modified 2026-12-04) | 2026-12-08 |
| One rollout per branch/platform/runtime; `--force-end-active-rollout` requires EAS CLI 24.9.0+ | Expo, *Rollouts* (modified 2026-11-02) | 2026-12-08 |
| `eas submit` uploads a signed AAB/IPA; Android defaults to internal testing for a new app; iOS lands in TestFlight after processing | Expo, *Submit to app stores* (modified 2026-11-04) | 2026-12-08 |
| App Store guideline 2.5.2 restricts downloading code that changes app features | Apple, *App Review Guidelines* (living document) | 2026-12-08 |
| Staged rollouts apply to updates, not first releases, and do not auto-increase; halt stops new users only | Google Play Console Help, *Release app updates with staged rollouts* (living document) | 2026-12-08 |

## Pages consulted

- https://docs.expo.dev/build/eas-json/
- https://docs.expo.dev/build-reference/app-versions/
- https://docs.expo.dev/eas-update/runtime-versions/
- https://docs.expo.dev/eas-update/introduction/
- https://docs.expo.dev/eas-update/deployment/
- https://docs.expo.dev/eas-update/rollouts/
- https://docs.expo.dev/submit/introduction/
- https://developer.apple.com/app-store/review/guidelines/
- https://support.google.com/googleplay/android-developer/answer/6346149
- https://support.google.com/googleplay/android-developer/answer/9859348

## Cautions

EAS CLI flags and store policy change frequently. A page's modification date is not proof of the installed CLI or the current review outcome. Never quote a rollout percentage, review time or approval as a guarantee. The owner's dashboard and store account are the only authoritative source for release status.

## Sources

All sources above were accessed 2026-12-08. The installed EAS CLI, Expo project settings and store accounts override general statements in this file.
