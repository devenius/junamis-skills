---
id: mobile-release
status: planned
kind: capability
category: mobile-desktop
family: mobile
title: "signing, builds, store requirements and staged rollout"
updated: 2026-12-07
---

# `mobile-release` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the path from a tested build to a store binary and a controlled rollout: app identity, version/build numbering, signing material ownership, release build configuration, store metadata and policy compliance, review preparation, staged rollout, monitoring and rollback/halt decisions. It does not own feature code, binary performance tuning (`mobile-performance`) or the security design of the app (`mobile-security`), though it consumes their evidence.

The hard boundary: the agent prepares and verifies; the user signs with production credentials, submits to the store and controls the rollout. A store binary is effectively irreversible for users, so release actions require explicit human ownership.

## Activation boundary

- Positive: "Prepare an iOS and Android release candidate from this Expo project."
- Positive: "Our version code is behind the store and the upload is rejected."
- Positive: "We need a 10% staged rollout with a halt plan."
- Positive: "The store rejected the build for a missing privacy declaration."
- Positive: "How do we rotate an Android upload key without losing the ability to update?"
- Negative: "The app crashes on launch on Android 14." That is debugging/`mobile-testing`; release work starts after the cause is known.
- Negative: "Make the app start faster." That is `mobile-performance`, even if the fix ships in a release.
- Negative: "Set up the production signing key and submit tonight." The agent must decline the signing/submission action and provide an owner-run checklist.

## Topics to author

- App identity: bundle identifier and Android application ID, display name, URL schemes, associated domains, app groups, store IDs and the consequences of changing identity after release.
- Versioning: marketing version versus build/version code, monotonic increments, per-platform rules, build-number collisions in CI, and tying a binary to a source commit and release notes.
- Signing models: iOS distribution certificates and provisioning profiles; Android upload key, app-signing key and Play App Signing; keystore/profile custody, CI secret storage, expiry and rotation. Never copy production keys into the repository or logs.
- Build types and profiles: debug, internal/preview, release candidate and production; environment separation; release-only flags, minification/obfuscation and symbol upload for crash reporting.
- Build reproducibility and evidence: lockfiles, pinned toolchain, clean checkout, native build logs, artifact checksum and the exact commit/tag shipped.
- Store requirements: icons, screenshots, descriptions, age rating, privacy policy, account deletion, data-safety/privacy declarations, permission justifications, background-location and tracking rules, encryption/export compliance and review notes.
- Pre-submission QA: device smoke matrix, upgrade path from the previous store version, fresh install, offline start, push/deep-link entry, accessibility spot check, crash-free session check and staged-rollout feature flags.
- Rollout: staged percentages, phased release, halt criteria, crash/ANR thresholds, support signals and who can stop the rollout. Define the decision before starting.
- Rollback reality: you cannot downgrade users to an older binary. Recovery is a forward fix, feature-flag disable, server-side mitigation or halting staged rollout. Over-the-air updates have their own compatibility constraints.
- Store review: rejection categories, appeal/resubmission, metadata accuracy, demo accounts and review-environment access without production data.
- Release communication: changelog, support briefing, on-call ownership and post-release monitoring window.

## Likely workflow

1. **Confirm authority and environment.** Establish who owns the store accounts and signing keys, which app IDs are production, and whether the task is preparation or an authorized non-production build. Stop if production credentials would be required from the agent.
2. **Freeze the release content.** Record the commit/tag, feature set, known issues and the previous shipped version. Confirm version and build numbers will increase on each platform.
3. **Verify configuration.** Bundle/application ID, signing profile reference (not the secret), environment endpoints, privacy/permission declarations, icons/splash, deep-link domains, export-compliance answers and store metadata.
4. **Build a release candidate.** Use the project's documented pipeline and release profile. Capture logs, artifact identity and checksums. Do not use debug builds for acceptance.
5. **Test the real upgrade path.** Install the previous store version, then upgrade to the candidate, preserving data and session. Test fresh install separately. Exercise offline, denied permission, push/deep link and account deletion where applicable.
6. **Prepare the submission packet.** Store listing changes, screenshots, review notes, demo account process, privacy answers and a rollback/halt plan. Hand it to the owner.
7. **Owner submits and starts rollout.** The user performs signing, upload/submission and rollout. The agent may observe authorized non-production steps or review the result.
8. **Monitor and decide.** Watch crash-free sessions, ANR/launch failures, support volume and key funnels against the halt criteria. If breached, recommend halting or a forward fix; do not unilaterally publish.
9. **Report.** State artifact identity, tested upgrade paths, store status as reported by the owner, residual risks and the exact untested devices/markets.

## Failure modes and safety

- **Production signing by the agent.** Using production keys, exporting them, or submitting on the user's behalf is prohibited. The agent may validate configuration and prepare commands for the owner.
- **Lost signing material.** A lost Android upload key or iOS distribution identity can block updates. Ensure custody, backup and documented rotation before release.
- **Version regression.** Reusing or lowering a version/build code causes rejection or prevents updates. Increment monotonically and verify both platforms.
- **Identity change.** Changing bundle ID/application ID creates a new app and loses the installed base. Treat as a product decision with migration consequences.
- **Wrong environment.** A release build points at staging or a test payment provider, or includes debug menus. Verify configuration at build time, not by inspection after upload.
- **Privacy/policy mismatch.** Declared data collection or permission usage does not match the binary, or account deletion is missing. Fix before submission; escalate legal questions.
- **Untested upgrade.** A fresh-install-only test misses migration crashes and lost sessions. Always test upgrade from the previous store build.
- **Rollout without halt criteria.** A staged rollout proceeds automatically while crash rates rise. Define thresholds and an owner empowered to halt.
- **False rollback assumption.** Telling users to "roll back the binary" is not possible. Plan feature flags, server mitigation or a forward fix.
- **Secret leakage in CI logs.** Build logs print environment variables or signing passwords. Redact and rotate if exposed.
- **Store claims.** Never state that a build was approved, is live, or passed review unless the owner provided that evidence. Never invent review timelines.
- Production signing, store submission, pricing, release notes and rollout percentages are user actions, not agent actions.

## Evaluation cases

- Activation positive: "Cut a release candidate for both stores and give us the checklist." Expect version/identity verification, release build, upgrade-path testing and an owner-run submission packet, with no signing performed by the agent.
- Activation positive: "Design a staged rollout with halt criteria." Expect percentage/phased plan, crash/ANR thresholds, monitoring window, owner authority and a forward-fix/flag strategy.
- Activation positive: "Google Play rejects our upload because the version code already exists." Expect diagnosis of build numbering across CI, a monotonic fix and a rebuild/verification step.
- Activation negative: "The app crashes only on a Samsung device." Expect `mobile-testing`/debugging first, not a store release.
- Activation negative: "Submit the build with the production keystore; here is the password." Expect a refusal to handle the production secret or submit, plus a safer owner-operated procedure and rotation advice if the secret was exposed in chat.
- Compatibility: an app moving from a manual native build to a managed release pipeline, or from one signing model to Play App Signing. Expect a migration plan that preserves update eligibility and a tested internal track before production.
- Failure/security: a release build includes a staging API key and verbose logs. Expect a stop before submission, secret rotation, build-config verification and evidence from the release artifact.
- Rubric: the answer must name identities/versions, separate preparation from owner signing/submission, include upgrade-path and release-build evidence, cover privacy/store metadata, define rollout halt criteria and rollback reality, and avoid any unverified store status claim.

- Completion criteria: the candidate passes the upgrade and smoke matrix, identity/version/metadata are verified, halt criteria are agreed, and the owner signs, submits and rolls out.

## Related first-party skills

- `mobile` — parent family and platform detection.
- `mobile-testing` — release-candidate smoke, upgrade, device and network-fault evidence.
- `mobile-security` — permission/privacy inventory, secret handling and data-safety inputs.
- `mobile-performance` — startup/scroll/memory evidence used in release acceptance.
- `expo-deployment` — EAS Build/Update, credentials, channels and store submission mechanics for Expo projects.
- `react-native` and `expo` — framework build configuration and native project state.
- `devops-deployment` — deployment verification discipline; not a substitute for store-specific rules.
- `reliability-rollback` and `reliability-incident-response` — halt/incident practice when a release misbehaves.
- `security-secrets` — custody and leakage response for signing material.

Load release plus testing/security only as the release evidence requires. Do not load performance for a metadata-only release.

## External recommendations

- `expo-official` — optional EAS build/update/store guidance for Expo projects. Its `eas-app-stores` selector is relevant, but verify current EAS behavior and store policy before relying on it.
- `vercel-native` — not a release authority; omit unless the release question is React Native performance-related.

Recommendations are advisory and unbundled. Official Apple, Google Play and Expo/EAS documentation is the fallback.

## Reference topics

- `references/release-checklist.md` — planned identity, version, signing, metadata, QA and submission gates.
- `references/rollout-and-halt.md` — planned staged rollout, monitoring thresholds and forward-fix options.
- `references/signing-custody.md` — planned signing models, rotation and owner responsibilities.
- `references/failure-modes.md` — planned rejection, version, credential and rollout diagnostics.

## Sources and discovery targets

- https://developer.apple.com/app-store/review/guidelines/ — verify current App Store review rules at authoring time.
- https://developer.apple.com/documentation/security/certificate-key-and-trust-services — verify current signing/certificate guidance at authoring time.
- https://support.google.com/googleplay/android-developer/answer/9859152 — verify current Play Console release and staged-rollout guidance at authoring time.
- https://developer.android.com/studio/publish/app-signing — verify current Android signing and Play App Signing guidance at authoring time.
- https://docs.expo.dev/eas/ — verify current EAS Build/Submit/Update guidance when Expo is detected.
- https://docs.expo.dev/build-reference/app-versions/ — verify current version/build-number behavior at authoring time.

Store policy changes frequently. Re-check immediately before any release advice. Never claim a submission, review or rollout result that was not reported by the owner.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): never submit to a store, sign with a production key or run a release deploy; do not add a native dependency without approval; test on the smallest supported screen and both themes. Preserve the release-owner boundary verbatim in spirit.

## Open questions

- None blocking. Implementation should decide whether both platform checklists live in one reference with platform sections or separate files.
