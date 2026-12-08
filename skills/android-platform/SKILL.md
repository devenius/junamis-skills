---
name: android-platform
description: "Use for Android platform integration: manifest and component configuration, permissions and runtime permission requests, background work with WorkManager, notifications and channels, intents and deep links, storage with DataStore and scoped files, services and content providers, and the Google Play policy constraints that shape them. Owns the Android system boundary; defers UI to android-ui and signing/rollout to android-release."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: android
  category: mobile-desktop
  kind: capability
---

# Android platform

## Purpose and activation

The Android platform is the part of the app the user and the operating system
can see from outside: declared components, permissions, background execution,
notifications, intents, storage and inter-process surfaces. Mistakes here are
rarely compile errors. They are runtime denials, background kills, ANRs,
security exposures or Play review rejections.

This skill produces a platform change with an explicit manifest diff, a
permission model (declared, requested, denied, permanently denied), a background
execution strategy, and evidence from a real device or emulator where the
behavior actually happens.

Activate when:

- a permission must be declared, requested at runtime, or explained after denial;
- a notification, channel or foreground service is involved;
- an activity, receiver or service must be exported, or a deep link added;
- data must be persisted (DataStore, files, database) or shared across apps;
- a service, content provider or broadcast receiver is part of the design;
- Play policy (permissions, background location, foreground-service types, data
  safety) constrains what can ship.

## When not to use

- Compose layout, state hoisting or accessibility: `android-ui`.
- ViewModel/state ownership, DI or repositories: `android-architecture`.
- Signing, variants, AAB or Play Console rollout: `android-release`.
- Generic cross-platform storage or security strategy: `mobile-data`,
  `mobile-security`.
- Server-side authorization or API contracts: `authentication`,
  `authentication-authorization`, `api-design`.
- A permission problem that is really a Play declaration problem: fix the
  platform behavior here, then the release declarations in `android-release`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Manifest | `AndroidManifest.xml`, merged manifest for the variant, `exported`, intent filters, `uses-permission`, `uses-feature`, providers, services, `android:scheme` |
| SDK levels | `minSdk`, `targetSdk`, `compileSdk`; permission and behavior changes depend on all three |
| Permissions | Declared vs actually requested; runtime request code; rationale and permanently-denied handling; `shouldShowRequestPermissionRationale` |
| Background | WorkManager version and workers, JobScheduler/AlarmManager, foreground services and their declared types, battery optimization |
| Notifications | Channels, importance, POST_NOTIFICATIONS request, foreground-service notification, deep link from notification |
| Intents/deep links | Explicit vs implicit intents, `<intent-filter>`, `autoVerify`, App Links asset links, exported components |
| Storage | DataStore/SharedPreferences, internal/external files, MediaStore, scoped storage, backup and data-extraction rules |
| IPC | Services (started/bound), AIDL, content providers, receivers, `exported` and permission guards |
| Policy | Data safety form, permission declarations, foreground-service justification, target API level |
| Acceptance | The behavior on a named API level, including denial and process-kill paths |

If no device or emulator exists, say so; a permission or background behavior
cannot be fully verified from a compile.

## Workflow

1. **State the outcome.** What must happen, in which app state (foreground,
   background, killed), on which API levels, and with which permission outcome?
2. **Baseline the manifest.** Capture the merged manifest and current runtime
   behavior; choose the minimum permission (narrow permission, system picker, or none).
3. **Design denial paths.** A request has four outcomes: granted, denied,
   denied-with-rationale, permanently denied. Each needs a defined UI and behavior.
4. **Choose the background mechanism.** Use the decision table. Do not use a
   foreground service for deferrable work.
5. **Secure every boundary.** Set `exported` deliberately, validate intent and
   deep-link input, guard providers with permissions, and keep secrets out of
   shared storage.
6. **Handle process death and reboot.** Workers and receivers must be
   idempotent and re-schedulable.
7. **Verify on device.** Exercise grant, deny, revoke, background kill, reboot and
   deep link with `adb`.
8. **Report.** Manifest diff, permission model, background strategy, policy
   implications, device evidence and untested API levels.

## Background execution selection

| Need | Use | Notes |
|---|---|---|
| Deferrable, guaranteed work (sync, upload, cleanup) | WorkManager | Survives process death and reboot; use constraints, unique work, backoff, expedited where justified |
| User-visible, long-running task (navigation, media, call) | Foreground service | Must declare a type and show a notification; Play requires justification for some types |
| Exact user-facing time (alarm, reminder) | `AlarmManager` (or exact alarms) | Requires care and sometimes a permission; avoid for routine sync |
| Work while the app is visible | Coroutines in a lifecycle scope | Do not start a service for this |
| Periodic sync | WorkManager periodic work | Minimum interval applies; exact timing is not guaranteed |
| Push-triggered work | Messaging SDK + WorkManager | Do not do heavy work in the messaging callback |

Doze and app standby will delay work. Test with `adb shell dumpsys deviceidle`
and do not promise exact timing.

## Correctness, security and operations

**Permissions.** Declare in the manifest and request at the moment of use. A
declared-but-never-requested permission is a Play data-safety and trust problem.
Request the smallest set, explain before asking, and never nag after permanent
denial. On API 33+, notification permission is a runtime permission.

**Exported components.** Every component with an intent filter must set
`android:exported` explicitly. Export only what must be external, and protect
the rest with signature permissions or by keeping them private. A provider that
is exported without a permission exposes its data to any app.

**Intents and deep links.** Treat extras, URIs and clips as untrusted. Validate
host, path and parameters; never pass attacker-controlled data into a query,
file path or privileged action. Prefer App Links (`autoVerify`) with a verified
asset-links file over custom schemes for user-facing links. Avoid implicit
intents for sensitive actions; use explicit intents or `PendingIntent` with the
right mutability flags.

**Storage.** Store private data in internal storage; use DataStore for small
typed state, Room for structured data, and `MediaStore` or the system picker for
shared media. Never put secrets in `SharedPreferences` or external storage.
Configure backup and data-extraction rules deliberately.

**Notifications.** Channel importance and behaviors cannot be changed after creation; the app may still update the name/description, but users control the settings. Create channels deliberately and route changes to system settings. Post
on the right channel, avoid notification spam, and make the tap target a
`PendingIntent` that validates its input. A foreground-service notification must
match its declared type.

**Policy.** Google Play requires accurate permission and data-safety
declarations, justification for sensitive permissions and foreground-service
types, and a supported target API level. Location, contacts, camera, microphone,
SMS and call-log access have specific rules. Check the current policy page; do
not guess.

Version-dependent advice: as of 2026-12-08, Android 17 is API 37 and Play
requires new apps and updates to target API 36+ (API 37 from 2027-08-31).
Behavior changes apply at `targetSdk`, so raising it is a migration. Verify
against the project's actual levels.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Permission declared but not requested | Request at first use; add rationale and denial UI; test the fourth outcome (permanent denial). |
| Request loop after denial | Stop asking; explain and link to settings; remember the decision. |
| Work lost when the app is killed | Use WorkManager with persisted work and idempotent workers; do not rely on an in-memory scope. |
| Worker runs twice | Make work idempotent and use unique work names with a stated policy. |
| Foreground service blocked | Declare the correct type, show the notification promptly, and check Play policy justification. |
| Exported component leak | Set `exported=false` or add a permission; validate every external input; audit providers and receivers. |
| Deep link opens an unauthenticated screen | Gate sensitive destinations through the same auth check as in-app navigation. |
| Storage permission denied on newer API | Use scoped storage, MediaStore or the system picker instead of broad file access. |
| Policy rejection | Read the exact reason, fix declarations and behavior, and resubmit; never hide behavior to pass review. |
| Unverified device claim | Report the API level and scenario you ran; list what you did not. |

## Verification and completion criteria

```bash
./gradlew :app:assembleDebug
./gradlew :app:lintDebug
./gradlew :app:testDebugUnitTest
adb shell pm list permissions -g -d
adb shell dumpsys package <your.package> | grep -A20 requested permissions
adb shell am start -a android.intent.action.VIEW -d "https://example.com/path"
adb shell dumpsys jobscheduler | grep <your.package>
```

Exercise on a device or emulator: grant, deny once, deny permanently, revoke in settings, kill the app, reboot, and open the deep link from outside. For WorkManager, inspect the work database or the `dumpsys` output after the scenario.

Complete when:

- the merged manifest diff is stated and every added permission is justified;
- the four permission outcomes have defined behavior;
- the background mechanism is chosen from the table and its guarantees are stated;
- every exported component is deliberate and guarded;
- external input is validated and deep links cannot bypass authentication;
- storage and backup choices are explicit;
- Play policy implications are named and unverified declarations are flagged;
- device evidence covers the scenarios run, and untested API levels are listed;
- no production credential, data or live environment was touched.

## Related first-party skills

- `android` — family entry point and baseline discovery.
- `android-ui`, `android-architecture` — permission/notification UI, and where platform data flows into repositories and ViewModels.
- `android-release` — Play declarations, signing and rollout of the resulting build.
- `testing`, `testing-integration`, `testing-end-to-end` — device and integration test strategy.
- `security`, `security-privacy`, `security-secrets`, `authentication`, `authentication-authorization` — threat modeling, privacy, secrets and session semantics.

## External recommendations

none. `catalog/external-skills.yaml` has no verified Android platform entry. Use
the official Android documentation cited below. Never install or bundle a
third-party skill.

## Sources

- Android Developers, *Permissions on Android*:
  https://developer.android.com/training/permissions/requesting. Accessed 2026-12-08.
- Android Developers, *WorkManager*:
  https://developer.android.com/topic/libraries/architecture/workmanager.
  Accessed 2026-12-08.
- Android Developers, *Notifications overview* and *Notification runtime permission*:
  https://developer.android.com/develop/ui/views/notifications. Accessed 2026-12-08.
- Android Developers, *App Links* and *Intents and intent filters*:
  https://developer.android.com/training/app-links. Accessed 2026-12-08.
- Android Developers, *Data and file storage overview* and *DataStore*:
  https://developer.android.com/training/data-storage. Accessed 2026-12-08.
- Android Developers, *Foreground services*:
  https://developer.android.com/develop/background-work/services/fgs. Accessed 2026-12-08.
- Android Developers, *Meet Google Play's target API level requirement*
  (2026-10-28 update):
  https://developer.android.com/google/play/requirements/target-sdk. Accessed 2026-12-08.
- Android Developers, *Android 17* (API 37):
  https://developer.android.com/about/versions/17. Accessed 2026-12-08.
- AndroidX stable versions (WorkManager 2.12.0, DataStore 1.3.0, Room 2.8.5):
  https://developer.android.com/jetpack/androidx/versions/stable-channel.
  Accessed 2026-12-08.
- The project's manifest, Gradle files and dependency versions are authoritative.

## Reference map

| File | Load when |
|---|---|
| [Manifest and permissions](references/manifest-and-permissions.md) | Declaring components, requesting runtime permissions and handling every denial outcome |
| [Background work and notifications](references/background-work-and-notifications.md) | Choosing WorkManager, foreground services, alarms, and posting notifications correctly |
| [Intents, deep links and storage](references/intents-deeplinks-storage.md) | Wiring intents, App Links, DataStore, files and backup rules |
| [Services, providers and security](references/services-providers-security.md) | Designing services, content providers and receivers, and securing inter-process surfaces |
| [Sources](references/sources.md) | Checking the exact version, URL and date behind a platform claim |
