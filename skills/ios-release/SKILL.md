---
name: ios-release
description: "Use when the question is how an iOS build becomes a shipped app: Xcode signing and provisioning, certificates and entitlements, marketing version versus build number, TestFlight distribution and beta review, App Store metadata and review, privacy declarations and export compliance, phased release, and rollback or hotfix planning. Not app code, UI, architecture or system-capability implementation except where they affect submission."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ios
  category: mobile-desktop
  kind: capability
---

# iOS release

## Purpose and activation

Release is a chain of artifacts and declarations: a signed archive, an uploaded build, TestFlight review, App Store metadata, privacy answers, and a release decision. Each link can fail independently, and the failure messages often point at the wrong link. A signing error can be an entitlement mismatch; a rejected build can be a missing purpose string; a "successful" upload can sit in processing forever because of an export-compliance answer.

The outcome is a reproducible release: the exact scheme/configuration/archive, a named signing mode and team, a unique increasing build number, a TestFlight build verified by real testers, complete metadata and privacy declarations, and a release/rollback plan.

Activate when:

- signing, certificates, profiles, capabilities or entitlements block a build or upload;
- build numbers, version strings or multiple app targets must be coordinated;
- TestFlight groups, external testers or beta review are involved;
- App Store metadata, screenshots, privacy answers, age rating or review notes must be prepared;
- a phased release, pause, rollback or expedited fix is being planned;
- export compliance or encryption questions arise.

Deactivate when the failure is app code, UI, architecture or a missing platform capability; fix that first (`ios-platform` for entitlements and capabilities).

## When not to use

- Implementing a capability that the entitlement enables: use `ios-platform`.
- UI, accessibility or HIG review: use `ios-ui`.
- App structure or concurrency: use `ios-architecture`.
- Test strategy that is not release-specific: use `testing`; XCTest/XCUITest mechanics belong here.
- Cross-platform release policy: use `mobile-release`.
- Deployment infrastructure for a backend: use `devops-deployment`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Toolchain | Xcode version and build (`xcodebuild -version`), iOS SDK, macOS version. Current stable on 2026-12-08: Xcode 27.2 (27B52), iOS 27.2 SDK. |
| Project | Targets, schemes, configurations, `.xcworkspace` vs `.xcodeproj`, generated project. |
| Signing | `CODE_SIGN_STYLE`, `DEVELOPMENT_TEAM`, bundle IDs, entitlements, installed identities (`security find-identity -v -p codesigning`), provisioning profiles. |
| Versioning | `MARKETING_VERSION` / `CFBundleShortVersionString`, `CURRENT_PROJECT_VERSION` / `CFBundleVersion`, per-target values, previous App Store build numbers. |
| App Store Connect | App record, bundle ID, SKU, team roles, agreements in effect, TestFlight groups, existing version state, phased release setting. |
| Capabilities | Push, associated domains, app groups, Keychain sharing, background modes, Sign in with Apple, In-App Purchase. |
| Privacy/compliance | `PrivacyInfo.xcprivacy`, usage strings, tracking, App Store privacy answers, account deletion, export compliance/encryption. |
| CI/CD | Build machine, credentials storage, `xcodebuild archive`/`-exportArchive`, `ExportOptions.plist`, upload mechanism (Xcode Organizer, Transporter, or App Store Connect API automation). |
| Acceptance | What "shipped" means: internal TestFlight, external TestFlight, App Store review approval, or public release. |

Never ask for or handle production signing private keys in plain text. Use the owner's existing credential mechanism.

## Workflow

1. **Define the release outcome.** Internal TestFlight? External beta? App Store release? Each has different gates.
2. **Freeze the artifact.** Record scheme, configuration, Xcode version, commit SHA and destination. A release must be reproducible from a commit.
3. **Resolve signing first.** Choose automatic or manual deliberately. Confirm team, bundle ID, capabilities and profile type. Verify with `xcodebuild -showBuildSettings`.
4. **Set the version pair.** Marketing version for users, build number for App Store Connect uniqueness. Increment monotonically; never reuse a build number for the same version.
5. **Archive and validate.**
   ```bash
   xcodebuild archive -scheme <scheme> -configuration Release \
     -archivePath build/App.xcarchive -destination 'generic/platform=iOS'
   xcodebuild -exportArchive -archivePath build/App.xcarchive \
     -exportPath build/export -exportOptionsPlist ExportOptions.plist
   ```
6. **Upload** through Xcode Organizer, Transporter, or CI. Handle export compliance explicitly.
7. **TestFlight first.** Internal testers for smoke, external for a wider matrix. Write what to test and collect feedback.
8. **Prepare metadata and declarations.** Description, keywords, screenshots per device class, age rating, privacy answers, review notes, demo account, support URL.
9. **Submit for review.** Expect rejections; respond with evidence and a specific explanation, not vague claims.
10. **Plan the release.** Manual, automatic, or phased (1%, 2%, 5%, 10%, 20%, 50%, 100%). Define pause and rollback criteria.
11. **Rollback.** You cannot unpublish a version users already installed; you can pause a phased release, remove from sale, or ship a fixed build with an expedited review request. Plan the hotfix before you need it.
12. **Report.** Build number, version, artifact, test evidence, review status, release state, and what was not verified.

## Correctness, security and operations

**Signing.** Automatic signing lets Xcode manage profiles; manual signing requires the right profile installed on the machine. An entitlement not present in the profile fails at upload even if the local build succeeds. Inspect the built app's entitlements.

**Versioning.** `CFBundleShortVersionString` is the user-facing version; `CFBundleVersion` must be unique and increasing across uploads for a given app. Extensions and the watch app need consistent versioning. Do not rely on `agvtool` unless the project already uses it.

**Secrets and credentials.** App Store Connect API keys, certificates and profiles are high-value. Store them in the owner's secret manager or CI keychain, never in the repo, chat or logs. Revoke exposed credentials immediately.

**Privacy and review.** App Store Connect privacy answers, the privacy manifest, usage strings, tracking and third-party SDK behavior must agree. Account creation requires in-app deletion. Submissions must be complete, functional, and honest about what is new. TestFlight is for real betas, not a bypass of App Store review.

**Operations.** Keep the bundle ID and team stable. Use separate app records for distinct products. Verify which build is attached to which version before submitting. A phased release is the default rollback lever.

Version-dependent advice: as of 2026-12-08, uploads must target iOS 13+ (since 2026-09-09) and use Xcode 26+/iOS 26 SDK+ (since 2026-04-28); Xcode 27.2 is current. Re-check the upcoming requirements page before every release.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| "No profiles for … were found" | Check team, bundle ID, capability and profile type; let Xcode regenerate or create it manually. |
| Archive succeeds, export fails | Export method mismatch (development vs ad hoc vs app-store), missing certificate, wrong team. |
| Upload rejects entitlement mismatch | Enable the capability on the App ID, regenerate the profile, rebuild. |
| Duplicate build number | Increment `CFBundleVersion`; App Store Connect rejects reuse. |
| Build stuck in "Processing" | Usually privacy-manifest/SDK or export-compliance issues; read the email, fix, re-upload. |
| Missing purpose string rejection | Add the specific `Info.plist` key for every API used. |
| Rejected for incomplete metadata | Screenshots, demo account, review notes, support URL must be real. |
| Rejected for account deletion | Implement in-app deletion per guideline 5.1.1. |
| TestFlight build missing for external testers | Beta review not submitted/approved, group not assigned, export compliance missing. |
| Phased release cannot be paused | Check App Store Connect state; pause is limited to the phased window. |
| Bad version already public | Pause phased release, remove from sale if necessary, submit a fix with an expedited review request. |
| Credential leaked | Revoke the key/certificate, rotate, invalidate sessions, audit access. |

## Verification and completion criteria

```bash
xcodebuild -version
xcodebuild -showBuildSettings -scheme <scheme> -configuration Release |
  rg 'PRODUCT_BUNDLE_IDENTIFIER|DEVELOPMENT_TEAM|CODE_SIGN_STYLE|MARKETING_VERSION|CURRENT_PROJECT_VERSION|CODE_SIGN_ENTITLEMENTS'
security find-identity -v -p codesigning
xcodebuild test -scheme <scheme> -destination 'platform=iOS Simulator,name=<device>'
# After archive:
codesign -d --entitlements :- <path-to-app>
plutil -p <path-to-app>/Info.plist | rg 'CFBundleShortVersionString|CFBundleVersion'
```

Complete when:

- the artifact is tied to a commit, scheme and Xcode version;
- signing is reproducible and entitlements match the profile;
- the version pair is unique and increasing;
- tests pass and TestFlight smoke testing is reported;
- metadata and privacy declarations are complete and consistent;
- a release mode and rollback criteria are stated;
- credentials are handled by the owner;
- review/submission status is reported honestly (submitted, waiting, approved, rejected).

## Related first-party skills

- `ios` — family entry and toolchain discovery.
- `ios-platform` — entitlements, capabilities, privacy-manifest content and device verification.
- `ios-ui` / `ios-architecture` when a release blocker is actually a UI or structure defect.
- `mobile-release` — cross-platform release process and store policy.
- `testing`, `testing-end-to-end` — test strategy; this skill owns XCTest/XCUITest and shipping mechanics.
- `security-secrets` — certificate, key and secret handling.
- `devops-deployment` / `devops-ci-cd` when the build pipeline is the subject.

## External recommendations

None. `catalog/external-skills.yaml` lists no iOS- or Swift-specific external recommendation as of 2026-12-08. Do not install, copy or bundle external guidance; use Apple's App Store Connect help and the first-party skills above.

## Sources

- Apple, *App Review Guidelines*: https://developer.apple.com/app-store/review/guidelines/. Accessed 2026-12-08.
- Apple, *Upcoming requirements*: https://developer.apple.com/news/upcoming-requirements/. Accessed 2026-12-08.
- Apple, *App Store Connect Help*: https://developer.apple.com/help/app-store-connect/. Accessed 2026-12-08.
- Apple, *TestFlight*: https://developer.apple.com/testflight/. Accessed 2026-12-08.
- Apple, *Privacy manifest files*: https://developer.apple.com/documentation/bundleresources/privacy_manifest_files. Accessed 2026-12-08.
- Apple, *SDK and system requirements* (Xcode 27.2, iOS 27.2 SDK): https://developer.apple.com/support/xcode. Accessed 2026-12-08.
- Apple, *Releases*: https://developer.apple.com/news/releases/. Accessed 2026-12-08.
- The owner's App Store Connect account and signing assets are authoritative for what can be shipped.

## Reference map

| File | Load when |
|---|---|
| [Signing and builds](references/signing-and-builds.md) | Diagnosing certificates, profiles, entitlements, archives, export options and build numbers |
| [TestFlight and store](references/testflight-and-store.md) | Running beta groups, preparing metadata, submitting, phased release and rollback |
| [Privacy and review](references/privacy-and-review.md) | Reconciling privacy declarations, export compliance and common rejection reasons |
| [Failure modes](references/failure-modes.md) | Working through upload, processing, review and release failures |
| [Sources](references/sources.md) | Checking the exact Apple page, version and retrieval date behind a claim |
