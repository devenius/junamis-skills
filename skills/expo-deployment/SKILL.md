---
name: expo-deployment
description: "Use for Expo release engineering: EAS project setup, build profiles, app identifiers and versions, iOS/Android signing credentials, EAS Submit, channels and runtime versions, OTA compatibility, store metadata, staged rollout and rollback. It prepares and verifies configuration; the user signs with production credentials, submits to stores and promotes production updates."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: expo
  category: mobile-desktop
  kind: capability
---

# Expo deployment

## Purpose and activation

Own Expo's distributed release pipeline: `eas.json`, EAS Build, EAS Submit and EAS Update, plus the store-facing configuration that makes a binary releasable. The work is compatibility and evidence, not pressing the final button. A successful build proves compilation; it does not prove the binary points at the right environment, carries the right identifiers, is signed for the right store or can receive the update you intend to publish.

The outcome is a release packet: mapped profiles and channels, verified identifiers and versions, named credential custody, a tested internal artifact, runtime-compatible update rules, store metadata, and an owner-controlled rollout with halt criteria.

Activate when:

- creating or reviewing development, preview and production EAS profiles;
- EAS Build fails on credentials while a local build works;
- preparing an iOS/Android submission or store metadata;
- designing an OTA update, channel, runtime-version guard or rollout;
- diagnosing an update that reached an incompatible binary;
- planning a staged rollout, halt threshold or rollback.

Deactivate when the failure is native code or SDK alignment, or when the request is to execute production signing/submission.

## When not to use

- A native module or config plugin breaks the build: use `expo-native` or `react-native` (planned).
- SDK, Router or workspace alignment is the cause: use `expo-architecture`.
- UI, data, auth or offline behavior is the subject: use `expo-frontend` or `expo-networking`.
- Device/E2E/release-candidate test design: use `expo-testing` and `testing`.
- General deployment verification, environment parity or release records: use `devops-deployment`.
- Incident command or rollback execution during an outage: use `reliability-incident-response` and `reliability-rollback`.
- Store policy interpretation or legal/privacy advice: defer to the platform owner and legal; this skill lists the obligations, not a legal conclusion.
- The request supplies production credentials or asks the agent to submit: refuse the credential handling and hand off an owner-run checklist.

## Project discovery

Build the release inventory before changing profiles.

| Area | Evidence to collect |
|---|---|
| Project identity | Expo account/owner, project ID, `slug`, iOS `bundleIdentifier`, Android `package`, URL scheme and associated domains. |
| SDK and runtime | Installed SDK, React Native, `expo-updates` version, `runtimeVersion` policy or value, `expo-dev-client` presence. |
| Native delta | Native dependencies, permissions, config plugins and app-config changes since the last shipped binary. |
| Profiles | `eas.json` `cli` settings, every build profile, `extends`, `distribution`, `channel`, `env`, build type and resource class. |
| Versions | `version`, `android.versionCode`, `ios.buildNumber`, `cli.appVersionSource` and `autoIncrement`. |
| Credentials | Which EAS-managed or local credentials exist, who owns them, expiry/backup state, and whether the agent must not access them. |
| Channels | Which binary points at which channel, branch mapping, and whether channel surfing is used. |
| Store state | Existing app records, tracks, review status, privacy/data-safety declarations and metadata completeness. |
| Evidence | Build ID, commit, artifact checksum, device smoke results, crash-free signal and the owner who can approve or halt. |
| Acceptance | What "released" means for this task and which evidence the owner must provide. |

If production credentials, store ownership or the production profile cannot be identified, stop before any release action.

## Workflow

1. **Confirm authority and scope.** Identify the Expo project, store accounts, credential owner and which profile is production. Decide whether the task is preparation or an explicitly authorized internal build.
2. **Verify the app and SDK state.** Confirm SDK, React Native, identifiers, versions and whether native/config changes since the last binary require a new runtime.
3. **Design the profile map.** Map each environment to a profile, channel, API host and distribution type. Keep development, preview and production isolated. Record which profile is store-bound.
4. **Verify credentials without exposing them.** Confirm the right credential exists and is valid for the target. Never print, copy or commit secrets. Hand production signing to the owner.
5. **Prepare identifiers and versions.** Confirm bundle/package identity, version name, monotonic build number/version code and remote or local version source. A store rejects a reused build number.
6. **Build an internal/preview artifact** under an authorized profile. Record build ID, commit, profile, channel, version and logs. Smoke-test on a device.
7. **Prepare the release packet.** Store metadata, privacy/data-safety answers, permission justifications, review notes, demo account process, rollout plan and halt criteria.
8. **Owner signs, submits and rolls out.** The user performs production signing, submission and rollout. The agent may review owner-provided results.
9. **For OTA, prove compatibility first.** Publish to a non-production channel, install the actual binary, load the update and test cold start and critical flows. The owner promotes.
10. **Report.** State artifact identity, profile/channel, compatibility, evidence, store status only as reported by the owner, and residual release risk.

### Profile and channel mapping

| Environment | Typical profile | Distribution | Channel | Store-bound |
|---|---|---|---|---|
| Local development | `development` | Internal, development client | development/preview | No |
| Stakeholder preview | `preview` | Internal (ad hoc/enterprise/APK) | preview | No |
| Staging | `staging` or `preview` | Internal or beta track | staging | Usually no |
| Production | `production` | Store | production | Yes |

The names are conventions, not requirements. What matters is that each profile's distribution, channel and API host are explicit and cannot be confused.

## Correctness, security and operations

**Correctness.** A binary's channel is fixed when it is built. A runtime version identifies its native layer. Updates must match both. Build numbers and version codes must increase monotonically per platform; `autoIncrement` with `cli.appVersionSource` reduces manual collisions but does not replace a release check. Verify the public app config and the native identifiers before building.

**Security and credentials.** Treat signing keys, keystores, provisioning profiles, App Store Connect keys and Google service-account keys as production secrets. Never print, paste into logs, commit or transmit them. EAS-managed credentials still require account security and custody planning. If a secret appears in `eas.json`, a log or a commit, stop, remove it, rotate it and audit access.

**Performance.** Release configuration affects binary size, startup and update payload. Avoid shipping development-only assets, unbounded source maps or oversized update bundles. Build caching and resource class change build time, not runtime correctness. Measure the artifact you ship; do not infer performance from a development build.

**Store policy.** OTA updates must comply with App Store and Google Play rules. Apple's guideline 2.5.2 restricts downloading code that introduces or changes app features; the current EAS Update guidance also tells publishers to follow platform rules. Declare only permissions and data collection the binary actually uses. Keep account-deletion, privacy and review-note obligations current. Escalate legal questions.

**Operations and evidence.** Record build ID, commit, profile, channel, version and smoke result. Define crash/ANR and support thresholds before a rollout. A halt stops new users from receiving a staged release; it does not downgrade users who already have it. A store binary cannot be rolled back for users, so plan a forward fix, feature flag or server mitigation.

Version-dependent advice: `runtimeVersion` policies, `autoIncrement`, remote versioning and rollout commands depend on the installed EAS CLI and SDK. `--force-end-active-rollout` requires EAS CLI 24.9.0 or later. Channel surfing exists from SDK 54 and later. Verify the CLI version before naming a command.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Agent asked to use production signing | Refuse credential handling; prepare profiles and a checklist, and let the owner execute. |
| Lost Android keystore or iOS identity | Updates can be blocked. Establish custody and backup before release; rotate through the store's documented process. |
| Wrong profile/environment | A preview build points at production or vice versa. Fix the profile-to-host mapping, rebuild and re-verify. |
| Version collision | Reusing or lowering a build number is rejected. Increment monotonically on both platforms and verify. |
| Runtime mismatch | An update targets a binary with different native code. Enforce a runtime policy, build a compatible binary and test on it. |
| OTA carries a native change | Old binaries crash or never apply it. Ship a new binary; never assume an update adds native code. |
| Channel confusion | A staging branch is linked to production. Verify the build's embedded channel and branch mapping before publishing. |
| Secret in `eas.json` or logs | Stop, remove, rotate, migrate to EAS secrets and audit build logs and access. |
| Store metadata mismatch | Privacy, permissions or account deletion do not match the binary. Fix before submission; escalate legal questions. |
| No halt plan | Define thresholds and an owner empowered to halt before starting a rollout. |
| False rollback expectation | A binary cannot be downgraded. Use a forward fix, OTA rollback to a compatible update, feature flag or server mitigation. |
| Unverified store/update claim | State only what the owner reported. Never say a build is approved, an update is live or a rollout succeeded without evidence. |

## Verification and completion criteria

Run read-only or authorized checks and record exact output:

```bash
eas --version
eas whoami
npx expo config --type public
npx expo install --check
npx expo-doctor
```

Inspect `eas.json`, identifiers, `runtimeVersion`, version/build fields and credential ownership. For an authorized internal build, record the build ID, profile, channel, commit, artifact and device smoke result. For OTA, record the target runtime, channel, update group/ID and the test on the actual binary. For a store release, record only owner-provided submission, review and rollout evidence.

Complete when:

- the profile/channel/environment map is explicit and free of collisions;
- identifiers, version/build numbers and `runtimeVersion` are verified;
- credential ownership and custody are named without exposing secrets;
- an internal artifact passed a device smoke test, or the reason it was not run is stated;
- OTA compatibility is proven on the actual binary before promotion;
- store metadata and permission declarations match the binary;
- rollout percentage, halt criteria, monitoring window and rollback reality are documented;
- production signing, submission and OTA promotion remain owner actions;
- no unverified build, review, update or rollout claim is made.

## Related first-party skills

- `expo` — parent family and mode selection.
- `expo-architecture` — SDK, app config, identifiers and monorepo project root.
- `expo-native` — native modules, permissions and deep links that require a new binary.
- `expo-testing` — development-client and release-candidate verification.
- `mobile-release` (planned) — vendor-neutral signing, store and rollout principles; this skill owns Expo/EAS mechanics.
- `mobile-testing` (planned) — device, upgrade and network evidence.
- `mobile-security` (planned) — privacy/permission inventory.
- `devops-deployment` — deployment verification and environment discipline.
- `security-secrets` — credential custody and leakage response.
- `reliability-rollback`, `reliability-incident-response` — halt and incident practice.
- `testing` — release test strategy beyond the smoke.

Load deployment plus the release/testing evidence skill. Do not load UI or data skills for a pipeline-only task.

## External recommendations

None. No external skill is recommended for Expo deployment. EAS behavior, Apple App Store Connect and Google Play Console documentation are the authority; apply this skill and record any gap rather than importing an unbundled recommendation.

## Sources

- Expo, *Configure Expo Build with eas.json* (modified 2026-11-02): profiles, defaults, `extends`, environment and resource options. Accessed 2026-12-08.
- Expo, *App version management* (modified 2026-11-02): `version`, `versionCode`, `buildNumber`, remote/local source and `autoIncrement`. Accessed 2026-12-08.
- Expo, *Runtime versions and updates* (modified 2026-11-02): native/update layers and policies. Accessed 2026-12-08.
- Expo, *Expo Update* (modified 2026-12-04): supported and unsupported update scenarios; platform-rule obligation. Accessed 2026-12-08.
- Expo, *Deploy updates* (modified 2026-11-02): channels, branches, staging/production and republish. Accessed 2026-12-08.
- Expo, *Rollouts* (modified 2026-11-02): per-update and branch rollouts, halt/revert and CLI requirement. Accessed 2026-12-08.
- Expo, *Submit to app stores* (modified 2026-11-04): Submit scope, tracks, TestFlight and metadata limits. Accessed 2026-12-08.
- Apple, *App Review Guidelines*, guideline 2.5.2 (living document). Accessed 2026-12-08.
- Google Play Console Help, *Release app updates with staged rollouts* (living document). Accessed 2026-12-08.
- Google Play Console Help, *Prepare and roll out a release* (living document). Accessed 2026-12-08.
- The installed EAS CLI, Expo project and store accounts are authoritative for what applies.

## Reference map

| File | Load when |
|---|---|
| [Profiles and channels](references/profiles-and-channels.md) | Designing the environment/profile/channel matrix and resolving channel confusion |
| [Credentials](references/credentials.md) | Reviewing signing models, custody, expiry and rotation without exposing secrets |
| [Updates and rollout](references/updates-and-rollout.md) | Planning runtime-compatible OTA, staged rollout, halt and rollback |
| [Failure modes](references/failure-modes.md) | A build, credential, channel, version or update symptom needs a cause and recovery path |
| [Sources](references/sources.md) | Verifying the EAS, store-policy or CLI fact and date behind a release claim |
