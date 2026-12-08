---
name: mobile-release
description: "Prepare and verify a mobile release without performing the irreversible parts: app identity, marketing version and build/version code, iOS certificates and provisioning, Android upload and app-signing keys, release build profiles, store metadata and policy declarations, review notes, staged rollout with halt criteria, OTA/update policy, rollback reality and kill switches. Use when cutting a release candidate, fixing a rejected upload, planning a staged rollout, or rotating signing material. The owner signs, submits and controls the rollout; the agent prepares evidence and checklists."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: mobile
  category: mobile-desktop
  kind: capability
---

# Mobile release

A release is the one mobile action users cannot undo. You cannot downgrade an installed binary: recovery is a forward fix, a feature flag, a server-side mitigation, or halting a staged rollout. Treat every release step as evidence-producing preparation until an owner with production credentials takes the irreversible action.

This skill covers the path from a tested build to a store binary and a controlled rollout. It does not cover feature code, binary performance tuning (`mobile-performance`) or app security design (`mobile-security`), though it consumes their evidence.

## Purpose and activation

Activate when the task is to:

- prepare an iOS and/or Android release candidate from a project;
- diagnose a rejected upload: duplicate version code, missing privacy declaration, signing mismatch;
- design a staged rollout with halt criteria and a monitoring window;
- plan signing-key custody, expiry or rotation;
- decide OTA/update policy and what may ship outside the store;
- prepare store metadata, review notes and a demo-account process;
- write a release checklist, changelog or rollback plan.

Outcome: a verified release candidate, a submission packet for the owner, an agreed rollout and halt plan, and an honest statement of residual risk.

## When not to use

- The app crashes on launch and the cause is unknown: debug with `mobile-testing` first; release work starts after the cause is known.
- The task is to make the app faster or smaller: use `mobile-performance` (bundle size for download may still touch this skill).
- The task is store privacy declarations, token storage or permissions design: use `mobile-security`, which supplies the data inventory this skill submits.
- The task is EAS Build/Update/Submit mechanics in an Expo project: load `expo-deployment` with this skill.
- The request is "sign with the production key and submit tonight": decline the signing/submission action and provide an owner-run checklist.
- The task is a web deploy: use `devops-deployment`.

## Project discovery

Establish before advising. The store rules move every year; the project's actual configuration decides what applies.

| Area | Evidence |
|---|---|
| Framework and toolchain | Expo/EAS or bare RN, Flutter, native iOS (Xcode), native Android (Gradle/AGP). Version files: `app.json`/`app.config.*`, `eas.json`, `pubspec.yaml`, `Podfile`/`Package.swift`, `build.gradle(.kts)`. |
| Identity | iOS bundle identifier, Android application ID, display name, URL schemes, associated/universal-link domains, app groups, store IDs. |
| Versioning | Current marketing version and build/version code per platform, and how CI increments them (`autoIncrement`, `cli.appVersionSource`, Gradle `versionCode`, Xcode `CURRENT_PROJECT_VERSION`). |
| Signing | iOS distribution certificate and provisioning profile owner/expiry; Android upload key, app-signing key and Play App Signing enrollment. Where secrets live (CI secret store), never their values. |
| Build profiles | debug, preview/internal, release candidate, production; environment endpoints and release-only flags. |
| Store state | Current live version per platform, open testing tracks, rollout percentage, review status as reported by the owner. |
| Policy inputs | Data collected, permissions used, account deletion, tracking, background location, encryption/export compliance. |
| Target levels | Android `targetSdk`/`compileSdk` against Play's current requirement; iOS deployment target and SDK against Apple's current requirement. |
| Acceptance | What "release ready" means: smoke matrix, upgrade path, halt thresholds, who signs off. |

If identity, version or signing ownership cannot be established, stop before recommending release commands.

## Workflow

1. **Confirm authority and environment.** Establish who owns the store accounts and keys, which IDs are production, and whether this is preparation or an authorized non-production build. Stop if the task would require production credentials from the agent.
2. **Freeze the release content.** Record commit/tag, feature set, known issues and the previous shipped version. Confirm version and build numbers will increase on each platform.
3. **Verify configuration.** Bundle/application ID, signing profile reference (not the secret), environment endpoints, privacy/permission declarations, icons and splash, deep-link domains, export-compliance answers and store metadata. Check at build time, not by inspection after upload.
4. **Build a release candidate.** Use the documented pipeline and release profile. Capture logs (redacted), artifact identity and checksums. Never use a debug build for acceptance.
5. **Test the real upgrade path.** Install the previous store version, then upgrade to the candidate preserving data and session. Test fresh install separately. Exercise offline, denied permission, push and deep-link entry, and account deletion where applicable.
6. **Prepare the submission packet.** Listing changes, screenshots, review notes, demo-account process, privacy answers and the rollout/halt plan. Hand it to the owner.
7. **Owner signs, uploads and starts the rollout.** The user performs these steps. The agent may review results the owner provides or observe authorized non-production steps.
8. **Monitor and decide.** Watch crash-free sessions, ANR/launch failures, support volume and key funnels against the halt criteria. Recommend halting or a forward fix if breached; do not unilaterally publish.
9. **Report.** Artifact identity, tested upgrade paths, store status as reported by the owner, residual risks and untested devices/markets.

### Who does what

The boundary is deliberate: a store binary is effectively irreversible for users.

| Step | Agent | Owner with production credentials |
|---|---|---|
| Verify identity, version, config | Prepares checklist and inspects source/artifact | Confirms account ownership |
| Build a release candidate | May run an authorized non-production build | Provides CI secrets and signing |
| Sign with production key | Never | Signs |
| Upload / submit | Never | Submits |
| Start / halt rollout | Recommends with criteria | Controls the percentage and halt |
| Privacy / legal answers | Drafts from the data inventory | Approves |
| Post-release mitigation | Prepares flag/forward fix | Flips the switch, publishes |

If a task asks the agent to cross the right column, decline and hand back an owner-run procedure.

## Correctness, security and operations

- **Signing is an owner action.** Never use, export, print or copy production signing keys or passwords. Validate configuration and prepare owner-run commands only.
- **Custody and rotation.** A lost Android upload key or iOS distribution identity can block updates. Confirm custody, backup and documented rotation before release. Play App Signing delegates the app-signing key; the upload key remains the developer's.
- **Monotonic versions.** Reusing or lowering a build/version code causes rejection or blocks updates. Increment on both platforms and verify after the build.
- **Identity is permanent.** Changing the bundle ID/application ID creates a new app and loses the installed base. Treat as a product decision with migration consequences.
- **Environment leakage.** A release build pointing at staging, a test payment provider, or carrying debug menus. Verify the built artifact's configuration.
- **Privacy/policy mismatch.** Declared collection or permission usage must match the binary, and account deletion must exist where required. Escalate legal questions to the owner.
- **Rollback is forward.** Plan a feature flag, server mitigation, or rollout halt; do not tell users to "roll back the binary". OTA updates have their own runtime-version constraints and store-rule limits.
- **Store claims.** Never state a build was approved, is live, or passed review unless the owner provided that evidence. Never invent review timelines.
- **Kill switches.** A server-controlled flag that disables a broken feature is often the only fast mitigation after a bad release. Agree who can flip it before rollout.

## Failure modes and recovery

- **Duplicate or lower version code.** Recovery: find the source of truth across CI branches, bump monotonically, rebuild and re-verify both platforms.
- **Signing mismatch or expired profile.** Recovery: identify the profile/certificate in the artifact, renew or re-issue, rebuild; escalate key rotation to the owner.
- **Lost signing material.** Recovery: follow the platform's key-reset/rotation process if eligible; otherwise the update path may be permanently blocked. Prevent by custody and backup.
- **Untested upgrade.** Fresh-install-only testing misses migration crashes and lost sessions. Recovery: install previous store build, upgrade, verify.
- **Rollout without halt criteria.** A staged rollout proceeds while crashes rise. Recovery: define thresholds and an owner empowered to halt before starting.
- **Staging config in a release build.** Recovery: stop before submission, fix config, rotate any exposed secret, rebuild and verify from the artifact.
- **Review rejection.** Recovery: read the cited guideline, fix metadata or behavior, resubmit with review notes; appeal if the rejection is factually wrong.
- **Blocked work.** If the store account, device or signing owner is unavailable, say so and report which steps remain unverified.

## Verification and completion criteria

Evidence to collect:

- version/build numbers per platform, and the commit/tag they map to;
- release artifact checksum and (redacted) build log;
- upgrade-from-previous-store-version result plus fresh install;
- smoke matrix results with exact device/OS/build;
- metadata and policy declarations matching the binary;
- an agreed halt threshold and the named owner who can halt;
- the exact release command output, never summarized as "passed" if not run.

Completion test: the candidate passes the upgrade and smoke matrix, identity/version/metadata are verified, halt criteria are agreed, and the owner signs, submits and rolls out. Do not claim a store submission, review or rollout result that the owner did not report.

## Related first-party skills

- `mobile` - parent family and platform detection.
- `mobile-testing` - release-candidate smoke, upgrade, device and network-fault evidence.
- `mobile-security` - permission/privacy inventory, secret handling and data-safety inputs.
- `mobile-performance` - startup/scroll/memory evidence used in release acceptance.
- `expo-deployment` - EAS Build/Update, credentials, channels and store submission for Expo projects.
- `devops-deployment` - deployment verification discipline; not a substitute for store rules.
- `reliability-rollback`, `reliability-incident-response` - halt and incident practice when a release misbehaves.
- `security-secrets` - custody and leakage response for signing material.
- `android-release`, `ios-release` - platform-specific signing and store steps.
- `authentication` - only if the release changes session or auth behavior.

Load release plus testing/security only as the release evidence requires. Do not load performance for a metadata-only release.

## External recommendations

- `expo-official` - optional EAS build/update/store guidance for Expo projects. Its `eas-app-stores` selector is relevant; verify current EAS behavior and store policy first.
- `vercel-native` - not a release authority; omit unless the release question is React Native performance-related.

Recommendations are advisory and unbundled. Official Apple, Google Play and Expo/EAS documentation is the fallback.

## Sources

- Apple, *App Store Review Guidelines*, https://developer.apple.com/app-store/review/guidelines/, checked 2026-12-08.
- Apple, *Submitting*, https://developer.apple.com/app-store/submitting/ and *Xcode system requirements*, https://developer.apple.com/xcode/system-requirements, checked 2026-12-08.
- Apple, *Certificate, Key, and Trust Services*, https://developer.apple.com/documentation/security/certificate-key-and-trust-services, checked 2026-12-08.
- Google Play Console Help, *Target API level requirements*, https://support.google.com/googleplay/android-developer/answer/11926878, checked 2026-12-08.
- Google Play Console Help, *Release app updates with staged rollouts*, https://support.google.com/googleplay/android-developer/answer/6346149, checked 2026-12-08.
- Android Developers, *Sign your app*, https://developer.android.com/studio/publish/app-signing, checked 2026-12-08.
- Expo, *EAS Build/Submit/Update*, https://docs.expo.dev/eas/ and *App versions*, https://docs.expo.dev/build-reference/app-versions/, checked 2026-12-08.

Store policy changes frequently; re-check immediately before any release advice. See `references/sources.md`.

## Reference map

- `references/release-checklist.md` - load when preparing a release candidate and the submission packet.
- `references/signing-and-versioning.md` - load for identity, build numbers, signing models, custody and rotation.
- `references/rollout-and-rollback.md` - load when planning a staged rollout, halt criteria, OTA policy or a kill switch.
- `references/sources.md` - load when a claim depends on a store rule, tool version or requirement date.
