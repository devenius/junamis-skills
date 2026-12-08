---
name: android-release
description: "Use for Android build and distribution: Gradle build types, product flavors and variant matrices, signing with upload keys and Play App Signing, versionCode/versionName strategy, producing and inspecting an AAB, Play Console tracks and staged rollout, policy declarations, and halting or rolling back a release. Owns packaging and delivery; defers app code to the other Android children."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: android
  category: mobile-desktop
  kind: capability
---

# Android release

## Purpose and activation

Release is where a working app becomes a distributed artifact. On Android that
means a Gradle variant matrix, a signed upload, an Android App Bundle (AAB) that
Google Play turns into per-device APKs, and a Play Console release with tracks,
review, staged rollout and a rollback plan. Most release incidents are not code
bugs: they are a wrong `versionCode`, a debug key, a missing declaration, a
flavor that shipped the wrong base URL, or a rollout nobody could halt.

This skill produces a release with a named variant, a versioning rule, a signing
model, a verified artifact, an explicit track and rollout percentage, and a
documented halt/rollback decision.

Activate when:

- build types, flavors or variant dimensions need to be designed or untangled;
- signing, upload keys or Play App Signing is involved;
- `versionCode`/`versionName` must be chosen or automated;
- Play Console tracks (internal, closed, open, production), staged rollout or
  review status is the question;
- policy declarations (data safety, permissions, foreground services, target API)
  must match the build;
- a bad release must be halted or rolled back.

## When not to use

- Compile or test failures in app code: `android` and the owning child.
- UI, state architecture or platform APIs: `android-ui`, `android-architecture`,
  `android-platform`.
- Cross-platform release process above Android: `mobile`, `mobile-release`.
- Signing-key custody and secret handling policy: `security-secrets`.
- The user asks you to sign with production credentials, upload, or change a live
  rollout: prepare the artifact and instructions; the owner performs it.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Gradle | Wrapper version, AGP version, settings, convention plugins, `gradle.properties` |
| Variants | `buildTypes`, `productFlavors`, flavor dimensions, `variantFilter`, `matchingFallbacks`, applicationId suffixes |
| Versioning | `versionCode`, `versionName`, `versionCodeOverride`, CI-derived values, `abi`/density splits |
| Signing | `signingConfigs`, keystore location via environment/CI, upload key, Play App Signing enrollment, key rotation history |
| Artifact | AAB vs APK, output paths, `bundleRelease`, universal APK, `bundletool` availability |
| Tracks | Which track is live, rollout percentage, managed publishing, review status, country targeting |
| Policy | Target API level, data safety, permissions declarations, foreground-service types, ads/families declarations |
| Checks | Existing release tasks, CI workflow, lint baseline, `connectedAndroidTest` on a release-like build |
| Acceptance | The version must be installable, updatable and behave as the tested build |

If signing ownership or the live track is unknown, stop before advising a rollout.

## Workflow

1. **State the release.** What changes for users, which variant ships, which track,
   and what the rollout gate is.
2. **Baseline the build.** Read the variant matrix and confirm which variant is
   the real production one. `./gradlew :app:tasks --all` shows what exists.
3. **Fix versioning.** Decide the rule for `versionCode` (monotonic, unique per
   upload) and `versionName` (human). Automate from CI or a file, never by hand
   editing two places.
4. **Define variants.** Separate build type (debug/release) from flavor
   (environment, tier, white-label). Keep applicationId suffixes for
   non-production so builds can coexist and never overwrite production.
5. **Configure signing.** Upload key in CI secrets or a protected keystore;
   Play App Signing for distribution. Never commit a keystore or password.
6. **Build the AAB.** `./gradlew :app:bundleRelease` (or the flavor task). Record
   the output path and hash.
7. **Inspect the artifact.** Use `bundletool` to dump the manifest, permissions,
   versionCode, native libs and size. Confirm the package name and min/target SDK.
8. **Test a release-like build.** Install from the bundle (`bundletool
   build-apks --local-testing`) or an internal track. Debug builds are not
   evidence for R8, signing or resource shrinking.
9. **Stage the rollout.** Internal → closed → open → production, with a stated
   percentage and a halt threshold.
10. **Declare and submit.** Policy forms match the artifact; notes describe the
    change; review may take time.
11. **Monitor, decide and report.** Watch crash/ANR and key metrics; halt, fix
    forward or roll back. Report variant, version, signing model, artifact hash,
    track, rollout, declarations, evidence and rollback plan.

## Variant design

| Axis | Use | Example |
|---|---|---|
| Build type | Debuggability, minification, signing | `debug`, `release`, optional `benchmark` |
| Flavor (environment) | API hosts, feature flags | `dev`, `staging`, `prod` — but prefer one production flavor |
| Flavor (distribution) | Store, enterprise, free/paid | `play`, `enterprise` |

Rules:

- Each extra dimension multiplies test variants. Add one only for a real
  difference in code, resources, signing or identity.
- Do not bake secrets into flavors; use runtime configuration or a server.
- Ensure the production variant is unambiguous. A `debug` build that points at
  production APIs is a common accident, so assert the base URL and applicationId.

## Versioning

```kotlin
android {
    defaultConfig {
        versionCode = providers.gradleProperty("versionCode").get().toInt()
        versionName = providers.gradleProperty("versionName").get()
    }
}
```

- `versionCode` must increase for every upload to any track (Play rejects
  duplicates regardless of track), and must not be reused after a failed review
  or a halted rollout.
- `versionCode` is an integer; very large values are legal but use a documented
  scheme (for example `major * 10000 + minor * 100 + patch`).

## Signing model

- **Upload key**: you hold it, sign the AAB sent to Play.
- **App signing key**: Google holds it under Play App Signing, signs delivered
  APKs. Required for new apps using AAB.
- Never commit keystores or passwords. Inject via CI secrets or a secure file.
- Document key rotation and the upload-key reset path before you need it.
- Keep the mapping file and native symbols for crash deobfuscation; they are part
  of the release, not a debug extra.

## Correctness, security and operations

**Correctness.** The artifact you test must be the artifact you ship: same
variant, same signing, same minification. Check the package name and
`versionCode` inside the bundle, not only in Gradle.

**Security.** Protect the upload key; a leaked key means an attacker can upload as you (until reset). Never place API secrets in the APK. Check `networkSecurityConfig` in release. Review permissions in the merged manifest of the release variant.

**Operations.** Use managed publishing if you want to control when a reviewed release goes live. Keep previous artifacts and mappings. Record the track and percentage in the release notes. Have an on-call owner and a halt threshold before rollout.

**Policy.** Target API level, data safety, permissions and foreground-service declarations must match reality. Review may reject or delay; do not attempt to work around review by changing declarations without changing behavior.

Version-dependent advice: as of 2026-12-08, Play requires new apps and updates to target API 36+ (API 37 from 2027-08-31); AAB is required for new apps and Play App Signing is required for AAB. AGP 9.5 requires Gradle 9.6.0 and JDK 17. Verify live policy pages and the project's versions.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Duplicate `versionCode` | Increment; never reuse after a failed or halted release. |
| Wrong variant shipped | Re-check applicationId, base URL, signing and minify inside the artifact; rebuild from the named task. |
| Debug key used for release | Replace with the upload key via CI secret; rotate if exposed; verify the certificate fingerprint. |
| R8 crash only in release | Keep the mapping, reproduce with a release-like build, add the narrowest keep rule. |
| Missing declaration | Complete data safety/permissions/foreground-service forms to match the artifact, then resubmit. |
| Review rejected | Read the exact reason; fix behavior or declaration honestly; never disguise behavior. |
| Bad rollout | Halt immediately; fix forward with a new version or roll back per Play's capability and your plan. |
| Rollback assumed but unavailable | Users who installed the new version cannot be downgraded by the store; plan for fix-forward. |

## Verification and completion criteria

```bash
./gradlew :app:bundleRelease
bundletool build-apks --bundle=app/build/outputs/bundle/release/app-release.aab \
  --output=app.apks --mode=universal
bundletool dump manifest --bundle=app/build/outputs/bundle/release/app-release.aab
jarsigner -verify -strict app-release.aab   # AAB is JAR-signed; use apksigner only for a built APK
./gradlew :app:lintRelease
./gradlew :app:testReleaseUnitTest
```

Install the universal APK or use an internal track on a real device, then verify update-from-previous-version behavior (install the old version, then the new one, keeping data).

Complete when:

- the production variant is named and unambiguous;
- `versionCode` is unique and monotonic, `versionName` is set;
- the signing model (upload key + Play App Signing) is documented and no key is in source;
- the AAB is built, inspected and hash-recorded;
- the release-like artifact was installed and tested, not just debug;
- policy declarations match the artifact;
- the track, rollout percentage, halt threshold and rollback/fix-forward plan are stated;
- review and rollout are owner actions, not claimed as done.

## Related first-party skills

- `android` and the children `android-ui`, `android-architecture`, `android-platform` — baseline discovery and the code being shipped.
- `mobile`, `mobile-release` — cross-platform release process and store strategy.
- `security-secrets` and `software-engineering` — key custody, safe operations and review discipline.
- `testing`, `testing-end-to-end`, `testing-regression` — release verification strategy.

## External recommendations

none. `catalog/external-skills.yaml` has no verified Android release entry. Use
the official Android and Play documentation cited below. Never install or bundle
a third-party skill.

## Sources

- Android Developers, *Sign your app* (updated 2026-03-06):
  https://developer.android.com/studio/publish/app-signing. Accessed 2026-12-08.
- Android Developers, *About Android App Bundles* (updated 2026-06-24):
  https://developer.android.com/guide/app-bundle. Accessed 2026-12-08.
- Google Play Console Help, *Use Play App Signing*:
  https://support.google.com/googleplay/android-developer/answer/9842756.
  Accessed 2026-12-08.
- Android Developers, *Meet Google Play's target API level requirement*
  (updated 2026-10-28):
  https://developer.android.com/google/play/requirements/target-sdk. Accessed 2026-12-08.
- Android Developers, *Android Gradle plugin 9.5.0* (October 2026; Gradle 9.6.0,
  JDK 17): https://developer.android.com/build/releases/gradle-plugin. Accessed 2026-12-08.
- Android Developers, *Configure your build* (variants, flavors, signing):
  https://developer.android.com/build. Accessed 2026-12-08.
- Android Developers, *Android 17* (API 37):
  https://developer.android.com/about/versions/17. Accessed 2026-12-08.
- The project's Gradle files, CI configuration and Play Console state are authoritative.

## Reference map

| File | Load when |
|---|---|
| [Gradle variants](references/gradle-variants.md) | Designing build types, flavors, dimensions and variant-specific configuration |
| [Signing and artifacts](references/signing-and-artifacts.md) | Configuring upload keys, Play App Signing, AAB output and artifact inspection |
| [Play Console and rollout](references/play-console-rollout.md) | Choosing tracks, staged rollout, managed publishing, review and monitoring |
| [Policy and rollback](references/policy-and-rollback.md) | Matching declarations to the build and halting, fixing forward or rolling back |
| [Sources](references/sources.md) | Checking the exact version, URL and date behind a release claim |
