# Expo release and updates map

## When to load this reference

Load when mapping a task to EAS Build, Submit or Update, explaining the owner boundary, or deciding whether a change can ship over the air.

## EAS service map

| Service | Purpose | Agent boundary |
|---|---|---|
| EAS Build | Compile a signed or internal binary from a build profile | May prepare profiles and run an authorized internal/preview build if the environment allows; production signing belongs to the owner |
| EAS Submit | Upload an AAB/IPA to Google Play or App Store Connect | Preparation only; the owner submits |
| EAS Update | Publish a JavaScript/assets bundle to a channel for a compatible runtime | Compatibility analysis and test plan; the owner promotes to production |
| EAS Metadata | Automate store listing information | Draft and review; the owner publishes |

## Build profiles

A profile is a named group of build configuration in `eas.json`. The generated default contains `development` (`developmentClient: true`, `distribution: "internal"`), `preview` (`distribution: "internal"`) and `production` (empty).

Common verified options include `extends`, `distribution`, `developmentClient`, `channel`, `env`, `node`, `resourceClass`, `android.buildType`, `ios.simulator`, `autoIncrement` and `cli.appVersionSource`. Do not invent options; check the EAS JSON schema for the installed EAS CLI.

## Channels, branches and runtime versions

- A **channel** is what a binary subscribes to. A build cannot change its embedded channel after it is created.
- A **branch** is a stream of published updates. A channel points at a branch.
- A **runtime version** identifies the native layer an update is compatible with.
- `runtimeVersion` may be set manually, per platform, or by policy. `appVersion` derives it from the user-facing app version; `fingerprint` derives it from native-relevant inputs and is documented as experimental in current guidance.
- `eas update:configure` commonly sets `runtimeVersion` to `{ "policy": "appVersion" }`; verify the generated config rather than assuming.
- If native code changes, create a new build and make the runtime version reflect it. Never publish an update that calls native code absent from the installed binary.

## Update compatibility test

1. Identify the target binary, its channel and its runtime version.
2. Confirm the change is JavaScript/assets only and uses no new native module or permission.
3. Publish to a preview/staging channel first where the project supports it.
4. Install the actual binary and load the update; verify cold start, deep links and critical flows.
5. Promote with `eas update:republish` or publish to the production channel only as an owner action.
6. Monitor crash-free sessions and support signals against the halt criteria.

## Rollout and rollback reality

- Per-update rollouts use `eas update --rollout-percentage`; `eas update:edit` changes the percentage. At most one rollout per branch, platform and runtime version is active.
- A binary cannot be downgraded for users. An OTA rollback is limited to updates compatible with the installed runtime.
- `eas update:rollback` targets a previous update; `eas update:roll-back-to-embedded` returns users to the update embedded in the build.
- `eas update:revert-update-rollout` reverts a rollout; `--force-end-active-rollout` (EAS CLI 24.9.0+) ends an active rollout before publishing a replacement.
- Have a forward-fix and server-side mitigation option ready. A store binary fix has review latency.

## Owner boundary

The agent never uses production signing credentials, submits to a store, starts a production rollout or publishes a production update. It may prepare configuration, verify compatibility and run an internal build when explicitly authorized. Never claim a build, review, update or rollout outcome that the owner has not reported.

## Sources

- Expo, *Configure Expo Build with eas.json* (modified 2026-11-02): profile schema and defaults. Accessed 2026-12-08.
- Expo, *Runtime versions and updates* (modified 2026-11-02): native/update layers and policies. Accessed 2026-12-08.
- Expo, *Expo Update* (modified 2026-12-04): supported/unsupported scenarios and platform-rule reminder. Accessed 2026-12-08.
- Expo, *Deploy updates* (modified 2026-11-02): channels, runtime versions, staging and production. Accessed 2026-12-08.
- Expo, *Rollouts* (modified 2026-11-02): per-update and branch rollouts, revert and force-end behavior. Accessed 2026-12-08.
- Expo, *Submit to app stores* (modified 2026-11-04): Submit scope and store handoff. Accessed 2026-12-08.
