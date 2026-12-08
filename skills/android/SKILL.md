---
name: android
description: "Use for broad or mixed native Android work: discovering the SDK levels, Kotlin, Gradle/AGP and Compose-versus-Views baseline, reading the project's app structure, and choosing the smallest right skill among android-ui, android-architecture, android-platform, android-release, mobile and frontend capabilities. Entry point to the Android family; it does not replace the child skill that owns the actual change."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: android
  category: mobile-desktop
  kind: framework
---

# Android

## Purpose and activation

Treat Android as a platform with a layered toolchain, not a single framework. The app is shaped by four things that must be discovered before advice is safe: the Android SDK levels (`minSdk`, `targetSdk`, `compileSdk`), the Kotlin and Compose versions, the Gradle and Android Gradle Plugin (AGP) versions, and whether UI is Jetpack Compose, XML Views, or a mix. A change that is correct for one combination can fail to compile or behave differently on another.

This family entry point has two jobs:

1. Establish the project baseline and decide whether the task is broad enough to need family-level framing.
2. Select the single smallest child or adjacent skill that owns the work, and hand off with the discovered facts.

Activate when:

- the request names Android but the concern is not yet clear ("our Android app is slow", "make this production-ready");
- SDK levels, Kotlin, Compose, Gradle/AGP or Play constraints interact;
- the same symptom could belong to UI, architecture, platform APIs or release configuration;
- a project is migrating between Views and Compose, or across AGP/SDK majors;
- you need to decide between Android-specific and cross-platform `mobile*` guidance.

Deactivate once the task resolves to one capability; load that child directly. Do not carry the whole family for a single screen or a single permission.

## When not to use

- A pure Kotlin language question (types, coroutines, DSL, compiler): use `kotlin`, `kotlin-language` or `kotlin-coroutines`.
- Cross-platform product decisions that are not Android-specific: use `mobile` and its children.
- A single Compose screen, layout or accessibility fix: use `android-ui`.
- ViewModel, state flow, module or dependency-injection design: use `android-architecture`.
- Manifest, permissions, background work, notifications, deep links or storage: use `android-platform`.
- Signing, build variants, AAB or Play Console rollout: use `android-release`.
- A Flutter, React Native or iOS app: use the matching platform family; Android SDK advice does not apply.
- The user asks you to sign with production credentials, submit to Play, or change a live rollout: prepare and hand off; never perform the irreversible step.

## Project discovery

Collect evidence before advising. Record values from files, not from memory of "latest Android".

| Area | Evidence to collect |
|---|---|
| SDK levels | `compileSdk`, `targetSdk`, `minSdk` in `app/build.gradle(.kts)` or the version catalog; any `uses-sdk` manifest override. |
| Kotlin | Kotlin plugin and stdlib version; whether Kotlin DSL (`build.gradle.kts`) or Groovy is used. |
| Compose | Compose BOM version, `buildFeatures.compose`, the Compose compiler plugin (bundled with Kotlin 2.x), Material 2 vs Material 3. |
| Views | `viewBinding`/`dataBinding`, XML layouts, Fragments, RecyclerView, custom Views, and any `ComposeView` interop. |
| Gradle/AGP | Gradle wrapper version, AGP version, JDK used by the build, Android Studio version if stated. |
| Modules | Settings file, module graph, `:app` plus feature/core/library modules, convention plugins. |
| Libraries | Lifecycle, Navigation (2 vs 3), Room, WorkManager, DataStore, Retrofit/OkHttp, Hilt/Koin, coroutines. |
| Manifest | Permissions, exported components, intent filters, deep-link schemes, services and providers. |
| Release | Signing config, flavors/dimensions, `versionCode`/`versionName`, AAB vs APK, Play track and rollout state. |
| Checks | Exact Gradle tasks available; current lint/test/assemble result on an unmodified tree. |
| Acceptance | The observable behavior and the API level or device class where it must hold. |

If SDK levels, UI toolkit or AGP cannot be established, stop before recommending APIs or Gradle changes. Report the missing evidence.

## Workflow

1. **Restate the outcome.** One or two sentences: what must be true for the user, on which API levels and devices, and how it will be observed.
2. **Discover the baseline.** Fill the table above. Capture a green or red baseline (`./gradlew :app:assembleDebug` or the project's task) before editing.
3. **Classify the task.** Decide whether it is UI, architecture, platform capability, release/build, or genuinely cross-cutting.
4. **Select minimally.** Use the child table. Record why the chosen skill is needed and why adjacent ones are not.
5. **Decide the version boundary.** State whether the change depends on SDK level, Compose BOM, AGP, Kotlin or Play policy. Version-dependent advice is marked as such.
6. **Bound the change.** Apply the smallest change that satisfies the outcome; keep unrelated refactors out.
7. **Verify on the project's terms.** Run the narrowest meaningful Gradle task plus a task-specific test. A compile is not a behavior check.
8. **Report.** State the artifact, evidence, remaining risk, untested API levels/devices, and whether the work is complete or blocked.

## Child selection

All four children are independently selectable. Never load all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `android-ui` | Compose or Views layout, state hoisting, recomposition, Material 3, navigation UI, adaptive layouts, accessibility or View interop is central. | The UI is fine and the issue is state ownership, data or build config. | `android-architecture`, `frontend-accessibility` |
| `android-architecture` | App modules, MVVM/MVI/UDF, ViewModel/lifecycle, Hilt/Koin, coroutines/Flow, repositories or testability shape the change. | The concern is a single widget's appearance. | `android-ui`, `kotlin-coroutines` |
| `android-platform` | Manifest, permissions, runtime requests, WorkManager, notifications, intents/deep links, storage/DataStore, services, providers or Play policy are central. | The work is purely presentation or Gradle signing. | `android-ui`, `android-release` |
| `android-release` | Variants/flavors, signing, Play App Signing, `versionCode`/`versionName`, AAB, Play tracks, staged rollout, declarations or rollback. | The app does not build yet because of source code. | `android`, then the owning child |

## Cross-domain composition

Add a cross-domain skill only for a concern the task actually has:

- `mobile` for cross-platform product scope, offline strategy, release process and store policy that is not Android-specific; `mobile-architecture`, `mobile-data`, `mobile-ux`, `mobile-testing`, `mobile-security`, `mobile-release` when that concern is the driver.
- `frontend` for general UI composition and design-system thinking; `frontend-accessibility` for a11y method, `frontend-navigation` for navigation information architecture, `frontend-state` for state-model concepts, `frontend-testing` for UI test strategy. Android-specific APIs stay in `android-ui`.
- `kotlin` and `kotlin-coroutines` for language and concurrency semantics that are not Android lifecycle issues.
- `testing` for test strategy and pyramid; `security` and `security-privacy` for threat modeling and data handling; `authentication` for session semantics the app consumes.

Do not load a cross-domain skill merely because it is related in the catalog.

## Correctness, security and operations

**Correctness.** Align `compileSdk` with the libraries you use: Compose 1.13 requires `compileSdk 37` minimum (37.1 for the November 2026 BOM) and Kotlin 2.2 or newer, while AGP 9.5 supports up to API 37. `targetSdk` changes runtime behavior; raising it is a behavior migration, not a cosmetic bump. Never set `targetSdk` above `compileSdk`.

**Build.** AGP 9.5 requires Gradle 9.6.0, JDK 17 and SDK Build Tools 36.0.0 by default. Do not mix AGP majors across modules or hand-edit generated files. Prefer the Gradle wrapper and the version catalog over ad-hoc versions.

**Security and privacy.** Declare only permissions the app uses, prefer narrow runtime permissions, keep secrets out of source and out of the APK, use the Android Keystore for key material, and set `android:exported` deliberately on every component with an intent filter. Treat deep links and intents from other apps as untrusted input.

**Performance.** Measure on a real device or emulator profile before optimizing. Compose recomposition, startup, baseline profiles and APK/AAB size are separate problems; do not claim an improvement without a measured artifact.

**Operations.** Keep debug, internal, beta and production variants isolated. Confirm which track is live. A build or store result is evidence only when the owner reports the build ID, track and observed behavior.

Version-dependent advice: API 37 is Android 17 (2026). As of 2026-12-08, Play requires new apps and updates to target API 36 or higher (extension to 2026-11-01), with API 37 required from 2027-08-31; existing apps must target 35 or higher to stay available to new users. Verify the current Play page and the project's actual values before relying on this.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Advice based on assumed "latest" versions | Read the version catalog and wrapper first; restate the actual SDK/Kotlin/AGP/Compose values. |
| `targetSdk` bump without behavior migration | Treat it as a migration: review behavior changes for each API level crossed, test on the new level, and plan a rollback. |
| Compose/AGP/Kotlin mismatch | Align the Compose BOM with Kotlin and `compileSdk`; upgrade AGP/Gradle together; read the compatibility tables. |
| Mixing Views and Compose carelessly | Decide ownership per screen; use `ComposeView` or `AndroidView` deliberately and do not duplicate state in both trees. |
| Wrong skill for the job | Name the owning child and hand off with discovered facts instead of stretching the family. |
| Unverified build or device claim | Report exactly what ran and what did not; never present a guess as evidence. |
| Secret or credential in the repo | Stop, remove it, rotate it, and move the privileged call server-side; see `security-secrets`. |

## Verification and completion criteria

Run the project's own tasks and record exact output:

```bash
./gradlew :app:assembleDebug
./gradlew :app:lintDebug
./gradlew :app:testDebugUnitTest
./gradlew :app:connectedDebugAndroidTest   # needs a device/emulator
```

Add the task-specific check for the selected child: a Compose screenshot or semantics assertion, a Robolectric or instrumentation test, a `bundletool`/AAB inspection, or a Play internal-track dry run.

Complete when:

- SDK levels, Kotlin, Compose, Gradle/AGP and UI toolkit are recorded with evidence;
- the selected child and deliberately rejected children are justified;
- version-dependent advice is marked and tied to the discovered versions;
- the change is the smallest that satisfies the outcome;
- security, permission and exported-component implications are addressed;
- the narrowest meaningful checks ran and their results are reported;
- untested API levels, devices and assumptions are listed;
- production signing, submission and rollout remain owner actions.

## Related first-party skills

Load on demand; none is mandatory. If a named skill is absent in the installed set, apply this family's method and record the gap.

- `android-ui`, `android-architecture`, `android-platform`, `android-release` — selectable children, chosen with the table above.
- `mobile` and its children (`mobile-architecture`, `mobile-data`, `mobile-ux`, `mobile-testing`, `mobile-security`, `mobile-release`) — cross-platform product method that Android implements.
- `frontend`, `frontend-accessibility`, `frontend-navigation`, `frontend-state`, `frontend-testing` — general UI and test concepts; Android APIs stay here.
- `kotlin`, `kotlin-language`, `kotlin-coroutines` — language and concurrency semantics.
- `testing` and its children — test strategy and levels.
- `security`, `security-privacy`, `security-secrets`, `authentication` — threat modeling, privacy, secret handling and session semantics.
- `software-architecture` and `software-engineering` for module boundaries and safe operations.

## External recommendations

none. `catalog/external-skills.yaml` has no verified Android-specific entry; use the official Android, Kotlin, Gradle and Google Play documentation cited below. Do not install, copy or bundle third-party skills.

## Sources

- Android Developers, *Android 17* (API level 37, stable 2026-06-16; QPR1 2026-09-15, QPR2 2026-11-10) and *Use the Android SDK*: https://developer.android.com/about/versions/17. Accessed 2026-12-08.
- Android Developers, *Meet Google Play's target API level requirement* (page updated 2026-10-28): API 36 required for new apps and updates from 2026-08-31, extension to 2026-11-01; API 35 minimum for existing-app availability: https://developer.android.com/google/play/requirements/target-sdk. Accessed 2026-12-08.
- Android Developers, *Android Gradle plugin 9.5.0* (October 2026; Gradle 9.6.0, JDK 17, Build Tools 36.0.0, max API 37): https://developer.android.com/build/releases/gradle-plugin. Accessed 2026-12-08.
- Android Developers, *About Android Gradle plugin* (AGP/Android Studio compatibility, updated 2026-12-03): https://developer.android.com/build/releases/about-agp. Accessed 2026-12-08.
- Kotlin, *Kotlin releases* (Kotlin 2.5.0 released 2026-12-02; 2.4.21 previous): https://kotlinlang.org/docs/releases.html. Accessed 2026-12-08.
- Android Developers, *Use a Bill of Materials* (Compose BOM 2026.11.01) and *BOM to library version mapping*: https://developer.android.com/develop/ui/compose/bom. Accessed 2026-12-08.
- The project's own Gradle files, version catalog and wrapper are authoritative for what applies.

## Reference map

| File | Load when |
|---|---|
| [Project discovery](references/project-discovery.md) | Establishing SDK levels, Kotlin, Compose/Views, AGP/Gradle and module structure from real files |
| [App structure](references/app-structure.md) | Reading module graphs, source sets, manifests and resource layout before planning a change |
| [Children and composition](references/children-and-composition.md) | Choosing among the four Android children and the adjacent mobile/frontend/testing skills |
| [Failure modes](references/failure-modes.md) | Diagnosing version skew, SDK migration failures, mixed UI toolkits and unverified claims |
| [Sources](references/sources.md) | Checking the exact version, URL and retrieval date behind an Android claim |
