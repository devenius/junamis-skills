# Profiles and channels

## When to load this reference

Load when designing `eas.json` profiles, mapping environments to channels and API hosts, or diagnosing a build that received the wrong configuration.

## Matrix to fill before editing

| Column | Example | Notes |
|---|---|---|
| Profile name | `development`, `preview`, `staging`, `production` | Names are conventions; behavior comes from the fields |
| Distribution | `internal` or `store` | Internal builds are not store artifacts |
| Development client | `true` for `development` | Never submit a development-client build to a store |
| Channel | `development`, `preview`, `staging`, `production` | Embedded in the binary; cannot change after build |
| API host | Staging or production URL | Must agree with the channel and the app config |
| Android build type | `apk` for internal, `aab` for store | APK is convenient for testers; AAB is the store default |
| iOS simulator | `true` only for a simulator profile | Simulator builds cannot run on a device |
| Version source | `local` or `remote` | Remote is the documented recommendation from EAS CLI 12.0.0 |

## Verified `eas.json` facts

- `eas build:configure` generates `development`, `preview` and `production` by default.
- `development` sets `developmentClient: true` and `distribution: "internal"`.
- `preview` sets `distribution: "internal"`.
- `production` is empty by default.
- Profiles may `extends` another profile, chained up to depth 5, with no cycles.
- `env` values are used to evaluate `app.config.js` locally and are set on the build worker.
- Omitting `--profile` uses the profile named `production` if it exists.

## Channel rules

- A binary subscribes to one channel for its lifetime.
- A branch is a stream of updates; a channel points at a branch.
- Channel surfing (SDK 54+) lets an installed release build request another channel at runtime, but it does not change the embedded channel.
- Publishing with `--channel` targets the branch currently linked to that channel; during a branch-based rollout the CLI cannot infer the branch, so publish with `--branch` instead.
- A staging build that points at the production channel is a release defect. Verify the embedded channel, not the profile name.

## Review checklist

- Does every profile have an explicit purpose and owner?
- Is the store-bound profile unmistakable?
- Does each profile map to exactly one channel and one API host?
- Are development tools absent from preview and production?
- Are identifiers and schemes distinct for variants installed side by side?
- Are secrets injected as EAS environment variables rather than committed in `env`?
- Is the build worker's Node/tool version pinned where reproducibility matters?

## Sources

- Expo, *Configure Expo Build with eas.json* (modified 2026-11-02): defaults, `extends`, `env`, resource and build-tool options. Accessed 2026-12-08.
- Expo, *Deploy updates* (modified 2026-11-02): channel semantics and staging/production mapping. Accessed 2026-12-08.
- Expo, *Rollouts* (modified 2026-11-02): branch-based rollout and `--branch` publishing. Accessed 2026-12-08.
